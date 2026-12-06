import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {join} from 'node:path';import {pathToFileURL} from 'node:url';
const [root,d]=process.argv.slice(2), imp=name=>import(pathToFileURL(join(root,name))), read=p=>fs.readFile(p,'utf8').then(JSON.parse),save=(f,x)=>fs.writeFile(join(d,f),JSON.stringify(x,null,2)+'\n',{flag:'wx',mode:0o600});
const {loadPpoV31Inputs,openPpoV31Room,enumeratePpoCandidates}=await imp('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {projectStarcraftTmgStateForViewerV3:project}=await imp('packages/room-runtime/in-memory-room-v1.mjs');
const source=await read(join(d,'restored.public.json')),gap=await read(join(d,'candidate-gap-r317.public.json')),dir=source.restoredRoom,id=source.room,policy=await read(join(dir,'behavior-checkpoint.json')),loaded=await loadPpoV31Inputs(root);
console.log('loaded inputs');const host=await openPpoV31Room({loaded,directory:dir,roomId:id,matchId:id+'-chance',readOnly:true,sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
try{
 const {envelope}=await host.native.store.loadOwnedRoom(id);assert.equal(envelope.stateHash,gap.stateHash);assert.equal(envelope.journalHeadHash,source.receiptHash);
 const legal=host.native.engine.legalSpace(envelope,{internalServerAuthority:true,sideKey:gap.seat});const ds=legal.parameterDomains.filter(x=>gap.missing.some(y=>y.domainId===x.domainId));assert.equal(ds.length,1);
 await save('domains.private.json',ds);const view=project(envelope.state,gap.seat), inner=ds[0].constraints?.delegateDomain??ds[0];
 const actor=view.pieces.find(p=>p.id===inner.pieceId);
 assert.ok(actor && actor.sideKey===gap.seat);
 await save('geometry.private.json',{actor,board:[view.board.widthInches,view.board.heightInches],units:view.pieces.filter(p=>p.isOnField&&!p.isDestroyed).map(p=>({id:p.id,sideKey:p.sideKey,models:p.models.filter(m=>m.isOnField!==false&&!m.isDestroyed).map(m=>({id:m.id,x:m.xInches,y:m.yInches,width:m.baseWidthInches,depth:m.baseDepthInches}))}))});
 console.log('native domains read');
 const traced=[],port={...host.rulePort,bindParameterQuery(st,seat){const query=host.rulePort.bindParameterQuery(st,seat);return (dom,p)=>{try{const v=query(dom,p);traced.push({domain:dom.domainId,ok:true,p});return v;}catch(e){traced.push({domain:dom.domainId,ok:false,reason:e.message,p});throw e;}};}};
 const menu=enumeratePpoCandidates(port,envelope,{...legal,finiteActions:[],parameterDomains:ds},policy.freeze.candidateVersion);
 await save('candidates-before.private.json',traced);
 const fields=r=>({id:r.domainId,generated:r.generated,accepted:r.accepted,rejects:r.rejects});
 assert.deepEqual(menu.coverage.map(fields),gap.missing.map(fields));assert.equal(menu.candidates.length,0);
 await save('reproduced.public.json',{room:id,revision:envelope.stateRevision,stateHash:envelope.stateHash,receipt:envelope.journalHeadHash,seat:gap.seat,legalSpaceHash:legal.legalSpaceHash,actualNativeSubset:menu.coverage.map(fields),nativeQueryCount:traced.length,countsAsCampaignMatch:false,trainingTruth:false});console.log('original placement gap reproduced',traced.length);
}finally{host.native.store.close();}