import {isDeepStrictEqual as equal} from 'node:util';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [root,d,old]=process.argv.slice(2),imp=f=>import(pathToFileURL(path.join(root,f))),read=f=>fs.readFile(f,'utf8').then(JSON.parse);
const {hashStarcraftTmgContract:hash}=await imp('packages/authoritative-engine/referee-crypto-v1.mjs');
const {OFFICIAL_SELECTED_ROSTER_SPATIAL_PLAN_SCHEMA:schema,OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_ID:executor}=await imp('packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs');
const {loadPpoV31Inputs,openPpoV31Room,verifyPpoSignedProposal}=await imp('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {seatSamplingStreams,replaySampledDecision}=await imp('packages/ppo/actor-critic-v1.mjs');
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
const restored=await read(path.join(old,'restore.public.json')),directory=restored.restoredRoom,roomId=restored.room,policy=await read(path.join(directory,'behavior-checkpoint.json'));
const host=await openPpoV31Room({loaded:await loadPpoV31Inputs(root),directory,roomId,readOnly:true,matchId:roomId+'-chance',candidateVersion:policy.freeze.candidateVersion,sceneKind:policy.freeze.scenario});
try{
 const b=await host.native.store.loadOwnedReplayBundle(roomId),engine=host.native.engine,journal=b.privateJournal.filter(x=>x.payload.type==='accepted_transition').map(x=>x.payload.payload.receipt);
 const cp=b.latestCheckpoint,end=cp.stateRevision,prefix=journal.slice(0,end);
 const chain=records=>engine.verifyCheckpointHistory({initialEnvelope:b.initialEnvelope,checkpoint:cp,journal:records});
 assert.equal(end,32);assert.ok(chain(prefix).ok);assert.ok(!chain(prefix.slice(1)).ok);
 const changed=prefix.slice();changed[2]={...changed[2],proposalHash:'0'.repeat(64)};assert.ok(!chain(changed).ok);
 let tail=engine.replay({initialEnvelope:b.initialEnvelope,checkpoint:cp,journal:[],reuseVerifiedPrefix:false});assert.ok(tail.ok,tail.reason);
 const samples=(await fs.readFile(path.join(directory,'samples.ndjson'),'utf8')).trim().split('\n').map(JSON.parse),streams=seatSamplingStreams(2102),links=[];let directPrefix=0;
 for(const [i,s] of samples.entries()){
  const rec=journal[i];assert.equal(rec.preStateRevision,i);assert.equal(s.stateHash,rec.preStateHash);assert.equal(s.toPlay,rec.applyingSeatKey);assert.equal(s.legalSpaceHash,rec.legalSpaceHash);assert.deepEqual(s.proposal,s.candidateProposals[s.actionIndex]);replaySampledDecision(policy,s.observation,streams[s.toPlay],s);
  let resolved=s.proposal;
  if(hash(s.proposal)!==rec.proposalHash){
   if(i<end){resolved=direct(s,rec);assert.ok(resolved);directPrefix++;}
   else resolved=verifyPpoSignedProposal(host,tail.envelope,s,rec);
  }
  if(i>=end){tail=engine.replay({initialEnvelope:tail.envelope,journal:[rec],reuseVerifiedPrefix:false});assert.ok(tail.ok,tail.reason);}
  assert.deepEqual(resolved,rec.proposal);links.push([s.toPlay,s.stateHash,rec.postStateHash,rec.journalHash,resolved,s.actionIndex,s.rngAfter]);
 }
 assert.equal(tail.envelope.stateHash,restored.stateHash);assert.equal(tail.envelope.journalHeadHash,restored.receiptHash);
 const full=await read(path.join(old,'full-replay.public.json'));assert.equal(hash(links),full.linkedHash);
 const proof={revision:34,checkpoint:32,directPrefix,reexecutedTail:journal.length-end,fullNativeSteps:full.steps,fullLinkHash:full.linkedHash,finalStateHash:tail.envelope.stateHash,finalJournalHash:tail.envelope.journalHeadHash,matchedOriginalDraws:links.length,changesToLiveRooms:0,trainingTruth:false};await fs.writeFile(path.join(d,'native-empty-fields.public.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(proof));
}finally{host.native.store.close();}
