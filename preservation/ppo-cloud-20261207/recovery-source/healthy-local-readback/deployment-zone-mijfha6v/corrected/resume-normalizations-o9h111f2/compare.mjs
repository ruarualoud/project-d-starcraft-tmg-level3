import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';
import {createReadStream} from 'node:fs';import {createInterface} from 'node:readline';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
const [w,d,...files]=process.argv.slice(2),load=f=>import(pathToFileURL(path.join(w,f))),read=f=>fs.readFile(f,'utf8').then(JSON.parse);
const target=pathToFileURL(path.join(w,'scripts/support/starcraft-ppo-signed-history.mjs')).href,src=await fs.readFile(path.join(d,'history-trial.mjs'),'utf8');
registerHooks({load(url,ct,next){const res=next(url,ct);return url===target?{...res,source:src+'\nexport {matchesCheckpointNativeProposal,matchesCheckpointSpatialProposal};\n'}:res;}});
const {matchesCheckpointNativeProposal:match,matchesCheckpointSpatialProposal:spatial}=await import(target);
const {openWave3EngineeringStoreV1:open}=await load('scripts/support/wave3-room-boundary-fixture-v1.mjs');
const {hashStarcraftTmgContract:hash}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const out=[];
for(const file of files){
 const s=await read(file),db=open({directory:s.restoredRoom,filename:'room.sqlite',readOnly:true});
 try{
  const bundle=await db.loadOwnedReplayBundle(s.room),journal=bundle.privateJournal.filter(x=>x.payload?.type==='accepted_transition').map(x=>x.payload.payload.receipt);
  const end=bundle.latestCheckpoint.stateRevision,revisions=await db.listCheckpointRevisions(s.room,end),oldMiss=[],newMiss=[],newlyBound=[];
  let i=0,rejected=0;
  for await(const line of createInterface({input:createReadStream(path.join(s.restoredRoom,'samples.ndjson')),crlfDelay:Infinity})){
   const step=JSON.parse(line),r=journal[i];assert.equal(i++,step.stateRevision);
   if(i>end||hash(step.proposal)===hash(r.proposal)||spatial(step,r))continue;
   oldMiss.push(step.stateRevision);
   if(!match(step,r)){newMiss.push(step.stateRevision);continue;}
   newlyBound.push(step.stateRevision);
   function bad(mutate){const x=structuredClone(step);mutate(x);assert.equal(match(x,r),false);rejected++;}
   bad(x=>x.toPlay=x.toPlay==='player1'?'player2':'player1');bad(x=>x.proposal.domainId='changed');
   bad(x=>x.stateRevision++);bad(x=>x.legalSpaceHash='changed');bad(x=>x.proposal.parameters.extraField=1);
   bad(x=>x.semantic.pieceId='changed');
   if(step.proposal.parameters.path){
    bad(x=>x.proposal.parameters.path[0].xMilliInches++);bad(x=>x.proposal.parameters.path[0].rotationDegrees++);
    bad(x=>x.proposal.parameters.leadingModelId='changed');bad(x=>x.proposal.parameters.elevationTransitions=[{}]);
   }else{
    bad(x=>x.proposal.parameters.targetUnitId='changed');bad(x=>x.proposal.parameters.pointDefenseRemovedDieIds=['x']);
    bad(x=>x.proposal.parameters.pointDefenseSourcePieceIds=['y']);
   }
  }
  function cost(misses){let anchor=0,count=0;for(const rev of revisions){const last=misses.filter(i=>i>=anchor&&i<rev).at(-1);if(last!==undefined)count+=last-anchor;anchor=rev;}return count+i-end;}
  out.push({revision:i,checkpoint:end,oldMiss,newMiss,newlyBound,tamperChecks:rejected,originalTransitions:cost(oldMiss),projectedTransitions:cost(newMiss)});
 }finally{db.close();}
}
await fs.writeFile(path.join(d,'comparison.public.json'),JSON.stringify(out,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(out));
