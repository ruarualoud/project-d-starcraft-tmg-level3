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
const x=await read(path.join(d,'restored.public.json'));
const db=new DatabaseSync(path.join(x.restoredRoom,'room.sqlite'),{readOnly:true});
const output=[];
try{
 const records=db.prepare('select payload_json from sc_public_journal where room_id=? order by sequence').all(x.room).map(row=>JSON.parse(row.payload_json)).filter(r=>r.type==='accepted_transition').map(r=>r.payload);
 const lines=createInterface({input:createReadStream(path.join(x.restoredRoom,'samples.ndjson')),crlfDelay:Infinity});
 for await(const line of lines){
  const s=JSON.parse(line),rec=records[s.stateRevision];assert.equal(rec.preStateHash,s.stateHash);
  if(hash(s.proposal)===rec.proposalHash || direct(s,rec))continue;
  let a=rec.action;while(a.sourceAction)a=a.sourceAction;
  output.push({revision:s.stateRevision+1,type:a.actionType,executor:a.executorId,version:a.executorVersion,
   actionKeys:Object.keys(a),submittedKeys:Object.keys(s.proposal?.parameters??{}),eventTypes:rec.events.map(e=>e.type),
   receipt:rec.journalHash,expectedProposal:rec.proposalHash});
 }
 assert.equal(output.length,14);
 await fs.writeFile(path.join(d,'remaining-normalizations.public.json'),JSON.stringify({room:x.room,sourceArchive:x.archiveSha256,rows:output,trainingTruth:false},null,2)+'\n',{flag:'wx'});
 const byType={};for(const r of output){const row=byType[r.type]??={revisions:[],keys:r.actionKeys,submitted:r.submittedKeys};row.revisions.push(r.revision);}
 console.log(JSON.stringify(byType));
}finally{db.close();}
