import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createInterface} from 'node:readline';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {isDeepStrictEqual as equal} from 'node:util';
const [root,d,old]=process.argv.slice(2),load=rel=>import(pathToFileURL(path.join(root,rel)));
const {hashStarcraftTmgContract:hash}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const {OFFICIAL_SELECTED_ROSTER_SPATIAL_PLAN_SCHEMA:schema,OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_ID:executor}=await load('packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs');
const read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const fields=['elevationTransitions','gapMouths','coherencyGapMouths'];
function direct(s,rec) {
 if(s.proposal?.kind!=='parameterized'||!equal(s.proposal,s.candidateProposals[s.actionIndex])||s.stateRevision!==rec.preStateRevision||s.stateHash!==rec.preStateHash||s.legalSpaceHash!==rec.legalSpaceHash||s.toPlay!==rec.action.sideKey)return null;
 const kind=s.semantic.actionType;if(!['deploy','move','run'].includes(kind))return null;
 let a=rec.action;
 while(a.sourceAction){if(a.actionType!==kind||a.sideKey!==s.toPlay)return null;a=a.sourceAction;}
 const p=a.spatialPlan;
 if(a.executorId!==executor||a.executorVersion!=='1.6.1'||a.actionType!==kind||a.sideKey!==s.toPlay||p?.schemaVersion!==schema||p.actionType!==kind||p.sideKey!==s.toPlay||p.pieceId!==s.semantic.pieceId)return null;
 const v={...s.proposal.parameters};
 const keys=fields.filter(k=>!Object.hasOwn(v,k)&&Array.isArray(p.canonicalParameters[k])&&p.canonicalParameters[k].length===0);
 if(!keys.length)return null;
 for(const k of keys)v[k]=[];
 if(!equal(v,p.canonicalParameters))return null;
 const canonical={...s.proposal,parameters:v};return hash(canonical)===rec.proposalHash?canonical:null;
}
async function measure(restore){
 const x=await read(restore),db=new DatabaseSync(path.join(x.restoredRoom,'room.sqlite'),{readOnly:true});
 try{
  const records=db.prepare('select payload_json from sc_public_journal where room_id=? order by sequence').all(x.room).map(row=>JSON.parse(row.payload_json)).filter(row=>row.type==='accepted_transition').map(row=>row.payload);
  const checkpoints=db.prepare('select state_revision as r from sc_checkpoints where room_id=? order by state_revision').all(x.room).map(r=>r.r);
  let n=0,negatives=0;const all=[],remaining=[],links=[],directRows=[];
  for await(const line of createInterface({input:createReadStream(path.join(x.restoredRoom,'samples.ndjson')),crlfDelay:Infinity})){
   const s=JSON.parse(line),rec=records[n++];assert.equal(s.stateRevision,rec.preStateRevision);let canonical=s.proposal;
   if(hash(s.proposal)!==rec.proposalHash){
    all.push(s.stateRevision);canonical=direct(s,rec);
    if(canonical){
      directRows.push(s.stateRevision);
      // Change the chosen proposal AND its selected menu entry together.
      for(const alter of [
       p=>{p.parameters.path[0].xMilliInches++;},p=>{p.domainId+='x';},p=>{p.parameters.leadingModelId+='x';},
       p=>{p.parameters.gapMouths=[{}];},p=>{p.parameters.elevationTransitions=null;},
       p=>{p.parameters.coherencyGapMouths=[{}];},p=>{p.parameters.extra=true;},
       p=>{p.parameters.path[0].rotationDegrees=(p.parameters.path[0].rotationDegrees??0)+1;}
      ]){const bad=structuredClone(s.proposal);alter(bad);const menu=s.candidateProposals.slice();menu[s.actionIndex]=bad;
       assert.equal(direct({...s,proposal:bad,candidateProposals:menu},rec),null);negatives++;}
      for(const bad of [{...rec,preStateHash:'0'.repeat(64)},{...rec,legalSpaceHash:'0'.repeat(64)},{...rec,proposalHash:'0'.repeat(64)}]){assert.equal(direct(s,bad),null);negatives++;}
    } else remaining.push(s.stateRevision);
   }
   if(canonical)links.push([s.toPlay,s.stateHash,rec.postStateHash,rec.journalHash,canonical,s.actionIndex,s.rngAfter]);
  }
  function reexecute(revisions){let last=0,total=0;for(const end of checkpoints){const needs=revisions.filter(i=>i>=last&&i<end);if(needs.length)total+=needs.at(-1)-last;last=end;}return total+n-last;}
  assert.equal(n,x.revision);assert.equal(records.at(-1).journalHash,x.receiptHash);
  return {revision:n,room:x.room,finalReceipt:x.receiptHash,normalized:all.length,identicalAfterEmptyFields:directRows.length,remaining:remaining.length,oldNativeTransitions:reexecute(all),proposedNativeTransitions:reexecute(remaining),negativeChecks:negatives,completeLinkHash:links.length===n?hash(links):null,physicalSource:x.archiveSha256};
 }finally{db.close();}
}
const short=await measure(path.join(old,'restore.public.json')),current=await measure(path.join(d,'restored.public.json')),native=await read(path.join(old,'full-replay.public.json'));
if(short.completeLinkHash)assert.equal(short.completeLinkHash,native.linkedHash);
assert.equal(current.revision,303);assert.equal(current.identicalAfterEmptyFields,55);
const report={short,current,shortFullNativeLinkedHash:native.linkedHash,shortAllLinksEqualNative:short.completeLinkHash===native.linkedHash,scope:'offline comparison on restored originals; live processes unchanged',countsAsCampaignMatch:false,trainingTruth:false};
await fs.writeFile(path.join(d,'empty-field-comparison.public.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(report));