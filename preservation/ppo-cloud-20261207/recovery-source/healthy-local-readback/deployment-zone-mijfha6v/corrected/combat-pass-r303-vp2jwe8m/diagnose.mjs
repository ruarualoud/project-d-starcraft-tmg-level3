import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {gzipSync} from 'node:zlib';
const [w,d]=process.argv.slice(2), imp=f=>import(pathToFileURL(path.join(w,f)));
const read=f=>fs.readFile(f,'utf8').then(JSON.parse);
const {loadPpoV31Inputs,openPpoV31Room,enumeratePpoCandidates}=await imp('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {resolveStarcraftTmgEffectiveActingSideV1:acting}=await imp('packages/online-agent-session/effective-acting-side-v1.mjs');
const restored=await read(path.join(d,'restored.public.json')),dir=restored.restoredRoom,id=restored.room,policy=await read(path.join(dir,'behavior-checkpoint.json'));
const loaded=await loadPpoV31Inputs(w),host=await openPpoV31Room({loaded,directory:dir,roomId:id,matchId:id+'-chance',readOnly:true,sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
try{
 const head=await host.native.store.loadOwnedRoom(id),env=head.envelope,st=env.state;assert.equal(env.stateHash,restored.stateHash);assert.equal(env.journalHeadHash,restored.receiptHash);
 await fs.writeFile(path.join(d,'r303-envelope.private.json.gz'),gzipSync(JSON.stringify(env)),{flag:'wx',mode:0o600});
 const rows={};for(const seat of ['player1','player2']){
  const legal=host.native.engine.legalSpace(env,{internalServerAuthority:true,sideKey:seat});
  const {candidates,coverage}=enumeratePpoCandidates(host.rulePort,env,legal,policy.freeze.candidateVersion);
  rows[seat]={legal:Object.keys(legal),publicCandidates:legal.actions?.map(a=>a.actionType),domains:legal.parameterDomains.map(x=>({type:x.actionType,id:x.domainId,actor:x.pieceId})),coverage,policyCandidates:candidates.map(c=>c.semantic.actionType)};
 }
 const report={actual:acting(st),revision:env.stateRevision,stateHash:env.stateHash,receipt:env.journalHeadHash,rows,selectedState:Object.fromEntries(Object.entries(st).filter(([k,v])=>v!=null&&(/^(round|phase|active|stage|acting|pass|turn|priority|pending|combat)/i.test(k))).map(([k,v])=>[k,JSON.stringify(v).length<2500?v:{fields:Object.keys(v)}])),units:st.pieces.map(p=>({id:p.id,side:p.sideKey,on:p.isOnField,dead:p.isDestroyed,fought:p.combatActivated,didFight:p.hasFought,activation:p.activationState})),trainingTruth:false};await fs.writeFile(path.join(d,'diagnosis.public.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({actual:report.actual,rows,selectedState:report.selectedState}).slice(0,4500));
}finally{host.native.store.close();}
