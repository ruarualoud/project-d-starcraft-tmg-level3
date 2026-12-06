import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [w,d]=process.argv.slice(2),imp=rel=>import(pathToFileURL(path.join(w,rel)));
const read=async p=>JSON.parse(await fs.readFile(p,'utf8')),save=(name,val)=>fs.writeFile(path.join(d,name),JSON.stringify(val,null,2)+'\n',{flag:'wx',mode:0o600});
const src=await read(path.join(d,'restored.public.json'));
const policy=await read(path.join(src.restoredRoom,'behavior-checkpoint.json'));
const {loadPpoV31Inputs,openPpoV31Room,knowledgeAtEnvelope,discreteParameters}=await imp('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {projectStarcraftTmgStateForViewerV3:project}=await imp('packages/room-runtime/in-memory-room-v1.mjs');
const {hashStarcraftTmgContract:hash}=await imp('packages/authoritative-engine/referee-crypto-v1.mjs');
const {verifyPpoSeatKnowledge}=await imp('scripts/support/starcraft-ppo-seat-visibility-audit.mjs');
const {encodeVisibleDecision}=await imp('packages/ppo/decision-port-v1.mjs');
const loaded=await loadPpoV31Inputs(w),host=await openPpoV31Room({loaded,directory:src.restoredRoom,roomId:src.room,matchId:src.room+'-chance',readOnly:true,sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
try{
 const {envelope}=await host.native.store.loadOwnedRoom(src.room);assert.equal(envelope.stateHash,src.stateHash);assert.equal(envelope.journalHeadHash,src.receiptHash);
 const seat=envelope.state.activeSideKey;console.log('reading native target domain',src.revision);
 const legal=await read(path.join(d,'legal.private.json'));
 const ds=legal.parameterDomains.filter(x=>x.actionType==='blast_template_attack');

 console.log('actual native domains',legal.parameterDomains.map(x=>x.actionType),'finite',legal.finiteActions.length);
 assert.equal(ds.length,1);const outer=ds[0],domain=outer.constraints?.delegateDomain??outer,targets=domain.constraints.targets;
 assert.ok(targets.length);
 const enumeration=discreteParameters(outer),target=targets.find(x=>x.spotterModelId===undefined)??targets[0];
 const choice={primaryTargetUnitId:target.unitId,primaryTargetModelId:target.modelId,...(target.spotterModelId?{spotterModelId:target.spotterModelId}:{})};
 const roomProjection={viewer:{seatKey:seat},room:{roomId:src.room,stateHash:envelope.stateHash,stateRevision:envelope.stateRevision},matchBinding:{bindingHash:envelope.matchBindingHash},state:project(envelope.state,seat)};
 const knowledge=knowledgeAtEnvelope(envelope,roomProjection,loaded.inputs.dataset,policy.freeze.candidateVersion,policy.encoderVersion);
 verifyPpoSeatKnowledge(envelope,knowledge,loaded.inputs.dataset,'open');
 const describe={revision:src.revision,stateHash:src.stateHash,legalSpaceHash:legal.legalSpaceHash,kind:domain.parameterKind,nativeTargetRows:targets.length,cartesianCount:enumeration.rows.length,discreteScope:enumeration.reason,offeredDefaultTargets:targets.filter(t=>!t.spotterModelId).length,paidSpotterTargets:targets.filter(t=>t.spotterModelId).length,trainingTruth:false};

 console.log('querying one native target',JSON.stringify(describe));
 const checked=host.rulePort.bindParameterQuery?.(envelope.state,seat);
 const value=checked?checked(outer,choice):host.rulePort.instantiate(envelope.state,outer,choice,{matchBinding:envelope.matchBinding});
 const proposal={kind:'parameterized',domainId:outer.domainId,parameters:value.canonicalParameters};
 const summary={actionType:value.action.actionType,pieceId:value.action.pieceId??null,targetId:value.action.targetId??null,weaponName:value.action.weaponName??null,definitionId:value.action.definitionId??null,chosenFirstActorSideKey:value.action.chosenFirstActorSideKey??null};
 const candidate={key:hash(proposal),proposal,semantic:summary};
 await save('witness.private.json',{candidate,seat});
 let encoded=false,error=null;
 try{encodeVisibleDecision({roomProjection,knowledge,legalSpace:legal,candidates:[candidate],freeze:policy.freeze});encoded=true;}catch(e){error=e.message;}
 await save('native-encoding.public.json',{...describe,acceptedNativeTarget:true,canonicalFields:Object.keys(value.canonicalParameters),encoded,error});
 console.log('native candidate encoding',encoded,error);
}finally{host.native.store.close();}
