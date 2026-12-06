import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
const root=process.cwd(), out=import.meta.dirname;
const local=f=>import(pathToFileURL(path.join(root,f)).href);
const {createStarcraftTmgPrivatePayloadCodec}=await local('packages/room-store/room-store-v1.mjs');
const {loadWave4AgentMatchInputsV1}=await local('scripts/support/wave4-agent-match-host-v1.mjs');
const {createWave4ScopedNativeRuntime}=await local('scripts/support/wave4-turret-room-v1.mjs');
const {createOfficialHumanConfirmedRuntimeV2}=await local('packages/product-composition/official-human-confirmed-runtime-v1.mjs');
const {applyOfficialPhaseInitiativeV1}=await local('packages/rule-atoms/official-phase-initiative-executor-v1.mjs');
const {hashStarcraftTmgContract:hash}=await local('packages/authoritative-engine/referee-crypto-v1.mjs');
const restart=path.resolve(out,'../../..');
const launch=JSON.parse(await fs.readFile(path.join(restart,'launch.public.json'),'utf8'));
const host=JSON.parse(await fs.readFile(path.join(launch.roomDirectory,'host.private.json'),'utf8'));
const codec=createStarcraftTmgPrivatePayloadCodec({key:host.storeKey,keyId:host.roomId+'-store'});
const db=new DatabaseSync(path.join(launch.roomDirectory,'room.sqlite'),{readOnly:true});
const row=db.prepare('SELECT state_revision,aggregate_cipher,initial_envelope_cipher FROM sc_rooms WHERE room_id=?').get(host.roomId);db.close();assert.equal(row.state_revision,29);
const env=codec.decode(row.aggregate_cipher,'room:'+host.roomId+':aggregate').envelope;
assert.equal(env.stateHash,'1d40e4afe0d046cf3389c349c384a53c5f7125a5ef95cbf994143463cb668ab8');assert.equal(hash(env.state),env.stateHash);
const initial=codec.decode(row.initial_envelope_cipher,'room:'+host.roomId+':initial-envelope');assert.equal(initial.stateRevision,0);
const inputs=await loadWave4AgentMatchInputsV1(root);
const runtime=createOfficialHumanConfirmedRuntimeV2(createWave4ScopedNativeRuntime({inputs,runtimeInitialState:initial.state,...initial.state.simulationRuntimeInputs.native}));
assert.equal(runtime.descriptor.runtimeHash,env.matchBinding.rulesRuntimeBinding.runtimeHash);
const deployment=JSON.parse(await fs.readFile(path.join(out,'kerrigan-deployment.public.json'),'utf8'));
const conn=new DatabaseSync(path.join(launch.roomDirectory,'room.sqlite'),{readOnly:true});
const c=conn.prepare('SELECT checkpoint_cipher FROM sc_checkpoints WHERE room_id=? AND state_revision=25').get(host.roomId);conn.close();
const pre=codec.decode(c.checkpoint_cipher,'room:'+host.roomId+':checkpoint:25');assert.equal(hash(pre.state),deployment.startHash);
const domain=runtime.enumerate(pre.state,{sideKey:'player1'}).parameterDomains.find(d=>d.domainId===deployment.domainId);assert.ok(domain);
const actor='player1-exact-repair-2',slayer='slayer';
const cases=[],attempts=[];
for(const x of [29000,46000,44000,42000,40000,38000,36000,34000]){
 const params=structuredClone(deployment.parameters);params.path[0].xMilliInches=x;params.entryAlongEdgeMilliInches=x;
 let verified;try{verified=runtime.instantiate(pre.state,domain,params);}catch(error){attempts.push({x,legal:false,reason:error.message.split(':')[0]});continue;}
 assert.equal(verified.action.pieceId,actor);assert.equal(verified.canonicalParameters.path.at(-1).xMilliInches,x);attempts.push({x,legal:true});
 const geometry=structuredClone(env.state);const unit=geometry.pieces.find(p=>p.id===actor);assert.equal(unit.models.length,1);assert.equal(unit.xInches,29);assert.equal(unit.models[0].xInches,29);
 unit.xInches=x/1000;unit.models[0].xInches=x/1000;assert.equal(unit.yInches,params.path[0].yMilliInches/1000);if(x===29000)assert.equal(hash(geometry),env.stateHash);
 const branches=[];const initiative=runtime.enumerate(geometry,{sideKey:'player2'}).candidates.filter(a=>a.isEnabled);assert.equal(initiative.length,2);
 for(const side of ['player1','player2']){
   const choice=initiative.find(a=>(a.chosenFirstActorSideKey||a.sourceAction?.chosenFirstActorSideKey)===side);assert.ok(choice);
   const next=applyOfficialPhaseInitiativeV1(geometry,choice.sourceAction||choice).state;
   const menu=runtime.enumerate(next,{sideKey:side});const shooter=side==='player1'?actor:slayer, target=side==='player1'?slayer:actor;
   const shots=menu.parameterDomains.filter(d=>d.actionType==='ranged_attack'&&d.pieceId===shooter).map(d=>({weapon:d.weaponName,targets:d.parameterSchema.targetUnitId.enum,eligibleAttackers:d.constraints.targetPlans?.find(t=>t.targetUnitId===target)?.eligibleAttackerModelIds?.length??null,hitDice:d.constraints.targetPlans?.find(t=>t.targetUnitId===target)?.chance?.layout?.hit??null}));
   branches.push({side,shooter,target,hasShot:shots.some(s=>s.targets.includes(target)),shots});
 }
 cases.push({x,y:unit.yInches*1000,deploymentParametersHash:hash(verified.canonicalParameters),branches});
 if(cases.length>=2&&!branches[0].hasShot)break;
}
assert.ok(cases.some(c=>c.x===29000&&c.branches[0].hasShot&&c.branches[1].hasShot));
const result={roomId:host.roomId,originalRevision:29,stateHash:env.stateHash,rulesRuntimeHash:runtime.descriptor.runtimeHash,method:'Original signed r25 checkpoint validates each candidate deployment on its actual entry. Condition r29 on that single model location, holding all other state fixed. For each initiative choice enumerate the full frozen runtime ranged target menus. Only the actual placement is a historical r29 state. Alternate r25-r29 sequences not signed or replayed.',cases,attempts,roomWrites:0,modelRequests:0,diceReveals:0,trainingTruth:false};
await fs.writeFile(path.join(out,'r29-branches.public.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({cases:cases.map(c=>[c.x,...c.branches.map(b=>b.hasShot)]),attempts}));