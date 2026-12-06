import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
const [w,d]=process.argv.slice(2),mod=p=>import(pathToFileURL(path.join(w,p))),src=JSON.parse(await fs.readFile(path.join(d,'restored.public.json')));
const {openWave3EngineeringStoreV1:open}=await mod('scripts/support/wave3-room-boundary-fixture-v1.mjs');
const {resolveStarcraftTmgEffectiveActingSideV1:turn}=await mod('packages/online-agent-session/effective-acting-side-v1.mjs');
const db=open({directory:src.restoredRoom,filename:'room.sqlite',readOnly:true});
try{
 const {envelope:e}=await db.loadOwnedRoom(src.room);assert.equal(e.stateHash,src.stateHash);assert.equal(e.journalHeadHash,src.receiptHash);
 const p=e.state.pendingOfficialBlastTemplateAttack;assert.equal(p.stage,'casualty');const target=e.state.pieces.find(t=>t.id===p.currentAction.targetId),cas=p.currentChance.casualtyDomain;
 const actor=turn(e.state).sideKey;
 const result={revision:e.stateRevision,stateHash:e.stateHash,nativeStage:p.stage,actingSeat:actor,nativeDefendingSeat:target.sideKey,attackingSeat:p.sideKey,mode:cas.selectionMode,casualtyCount:cas.casualtyCount??cas.selectionContract?.casualtyCount,legalSelections:cas.legalSelections?.length??cas.selections?.length,nativeContractFields:Object.keys(cas),trainingTruth:false};
 await fs.writeFile(path.join(d,'pending.public.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));
}finally{db.close();}
