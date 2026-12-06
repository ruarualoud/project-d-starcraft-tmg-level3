import fs from 'node:fs/promises';
import path from 'node:path';
import {createReadStream} from 'node:fs';
import {createInterface} from 'node:readline';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {isDeepStrictEqual as eq} from 'node:util';
const [w,d,...proofs]=process.argv.slice(2),load=p=>import(pathToFileURL(path.join(w,p)));
const target=pathToFileURL(path.join(w,'scripts/support/starcraft-ppo-signed-history.mjs')).href;
registerHooks({load(url,ct,next){const result=next(url,ct);return url===target?{...result,source:String(result.source)+'\nexport {matchesCheckpointSpatialProposal};\n'}:result;}});
const {matchesCheckpointSpatialProposal}=await import(target);
const {openWave3EngineeringStoreV1:open}=await load('scripts/support/wave3-room-boundary-fixture-v1.mjs');
const {hashStarcraftTmgContract:hash}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const reports=[];
for(const pf of proofs){
 const p=JSON.parse(await fs.readFile(pf)),db=open({directory:p.restoredRoom,filename:'room.sqlite',readOnly:true});
 try{
  const bundle=await db.loadOwnedReplayBundle(p.room);
  const records=bundle.privateJournal.filter(r=>r.payload?.type==='accepted_transition').map(r=>r.payload.payload.receipt);
  const end=bundle.latestCheckpoint.stateRevision;
  let i=0,orderOnly=0,exact=0;const missing=[],normalizations={};
  for await(const line of createInterface({input:createReadStream(path.join(p.restoredRoom,'samples.ndjson')),crlfDelay:Infinity})){
   const s=JSON.parse(line),r=records[i];assert.equal(s.stateRevision,i++);assert.equal(s.legalSpaceHash,r.legalSpaceHash);
   if(i>end)continue;
   if(hash(s.proposal)===hash(r.proposal)){exact++;continue;}
   if(matchesCheckpointSpatialProposal(s,r)){orderOnly++;continue;}
   const x=s.proposal.parameters??{},y=r.proposal.parameters??{},keys=[...new Set([...Object.keys(x),...Object.keys(y)])].filter(k=>!eq(x[k],y[k])).sort();
   let a=r.action;while(a.sourceAction)a=a.sourceAction;
   const label=JSON.stringify([s.semantic.actionType,a.executorId,a.executorVersion,keys]);
   normalizations[label]=(normalizations[label]??0)+1;
   const layout=Object.fromEntries(keys.map(k=>[k,{before:Array.isArray(x[k])?['array',x[k].length]:typeof x[k],after:Array.isArray(y[k])?['array',y[k].length]:typeof y[k]}]));
   missing.push({i:i-1,type:s.semantic.actionType,executor:a.executorId,version:a.executorVersion,keys,layout});
  }
  assert.equal(i,p.revision);
  reports.push({room:p.room,revision:i,checkpoint:end,exact,knownSpatial:orderOnly,requiringNativeReplay:missing.length,normalizations,missing});
 }finally{db.close();}
}
await fs.writeFile(path.join(d,'resume-normalizations.public.json'),JSON.stringify(reports,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(reports.map(({revision,checkpoint,requiringNativeReplay,normalizations})=>({revision,checkpoint,requiringNativeReplay,normalizations}))));
