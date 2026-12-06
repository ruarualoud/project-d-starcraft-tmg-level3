import fs from 'node:fs/promises';
import path from 'node:path';
import {syncBuiltinESMExports} from 'node:module';
import {gunzipSync,gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const R="/Users/rualoud/Downloads/codex_project/project-d/build/wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend",rt=path.join(R,'runtime'),base=path.resolve(R,'../..'),lab="/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-hosted-agent/stukov-taldarim-dual-authored/restarts/r0-official-zone-20261203/watch/decision-review-repair-20261203/opponent-impact/paired-planner/l-defence-followup-v1",W="/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3",J="/Users/rualoud/Downloads/codex_project/project-d",stage=path.resolve(lab,'../../../../..');
const originalRead=fs.readFile.bind(fs);
fs.readFile=async function(file,...opts){try{return await originalRead(file,...opts)}catch(e){
 const f=typeof file==='string'?path.resolve(file):null;if(!f?.startsWith(rt+'/')||e.code!=='ENOENT')throw e;
 const rel=path.relative(rt,f);let error=e;
 for(const dir of [W,path.join(J,'starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration'),path.join(J,'starcraft-tmg-level3')]){
  try{const data=await originalRead(path.join(dir,rel));if(rel.endsWith('.json'))JSON.parse(data);await fs.mkdir(path.dirname(f),{recursive:true});await fs.writeFile(f,data,{mode:0o600,flag:'wx'}).catch(err=>{if(err.code!=='EEXIST')throw err});return originalRead(f,...opts)}
  catch(err){error=err;}
 }throw Object.assign(new Error('missing valid source data '+rel+' '+error.message.slice(0,150)),{cause:error});
}};
syncBuiltinESMExports();
const local=f=>import(path.join(rt,f)),load=async f=>JSON.parse(await fs.readFile(f)),unpack=async f=>JSON.parse(gunzipSync(await fs.readFile(f)));
const {publishWave4DualAuthoredSimulation:assemble}=await local('scripts/support/wave4-dual-authored-simulation-release.mjs');
const {hashStarcraftTmgContract:hash,createStarcraftTmgAuthoritativeEngine}=await local('packages/authoritative-engine/transition-v1.mjs');
const {bindOfficialReleaseRulesRuntimeV2:bind}=await local('packages/source-data/official-release-context-v2.mjs');
const {createStarcraftTmgPrivatePayloadCodec}=await local('packages/room-store/room-store-v1.mjs');
const {candidateRoomRecipe}=await local('packages/product-composition/roster-planning-product-module-v1.mjs');
const host=await load(path.join(R,'state/host.private.json')),bindings=await load(path.resolve(R,'../hit-log-bindings.public.json'));
const head=await unpack(path.join(R,'state/room-head.private.json.gz'));assert.equal(hash(head),bindings.sourceHead.roomHash);const codec=createStarcraftTmgPrivatePayloadCodec({key:host.storeKey,keyId:host.roomId+'-store'});const world=codec.decode(head.aggregate_cipher,'room:'+host.roomId+':aggregate');
const orig=world.envelope;console.log('verified r29 source; assembling frozen rules',orig.stateRevision);
const release=await assemble({root:rt,directory:path.join(import.meta.dirname,'release')});
assert.equal(release.manifest.manifestHash,orig.matchBinding.releaseBinding.manifestHash??orig.matchBinding.releaseBinding.releaseManifestHash);
const context=await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_battle'});
const initial=codec.decode(await unpack(path.join('/Users/rualoud/Downloads/codex_project/project-d/build/wave4-r23-deployment-comparison-20261204','state/initial.private.gz')),'room:'+host.roomId+':initial-envelope');assert.equal(initial.stateRevision,0);const bound=bind({context,runtime:context.resources.rulesRuntime.create({state:initial.state})});
const launch=await load(path.join(stage,'launch.public.json')),opening=await load(path.join(launch.roomDirectory,'opening.public.json'));
const recipes=Object.fromEntries(await Promise.all(['player1','player2'].map(async seat=>{let identity=opening.identity.seats[seat],s=await load(path.resolve(stage,'../../workspace/decision-product-journeys',identity.workflowId,'acceptance.json.published/snapshot.json'));assert.equal(s.plan.planHash,identity.planHash);return [seat,candidateRoomRecipe(s.candidateInput)]})));
const auth=context.resources.roomFactory.create({roomId:host.roomId,recipes,mapConfiguration:opening.identity.mapConfiguration,releaseContext:context,serverSeatPlan:['player1','player2'].map(seatKey=>({seatKey,label:seatKey,roleMode:'player',principalType:'human'}))});context.resources.roomFactory.verifyAuthority(auth);assert.equal(auth.receiptHash,host.authorityHash);
const engine=createStarcraftTmgAuthoritativeEngine({rulesRuntime:bound,cryptoOptions:{privateKey:host.privateKey,hmacSecret:host.hmacSecret,keyId:host.roomId+'-referee',trustLevel:'development_persistent'}});

const b=orig.matchBinding;const restored=engine.createMatchBinding({roomId:host.roomId,matchId:b.matchId,gameId:b.gameId,dataVersion:auth.dataVersion,dependencies:auth.dependencies,rulesDisplay:auth.rulesDisplay,rngSchemeId:b.rngSchemeId});assert.equal(restored.bindingHash,b.bindingHash);assert.ok(engine.verifyFrozenDependencies(b).ok);
const D=import.meta.dirname;const data=await unpack(path.join('/Users/rualoud/Downloads/codex_project/project-d/build/wave4-r23-deployment-comparison-20261204','state/checkpoint.private.gz'));const cp=codec.decode(data.cipher,'room:'+host.roomId+':checkpoint:'+data.revision);assert.ok(engine.verifyCheckpoint(cp,b).ok);
const raw=data.journal.map(([i,c])=>codec.decode(c,'room:'+host.roomId+':private:'+i));const receipts=raw.map(x=>x.payload?.payload?.receipt??x.payload?.receipt??x.receipt??x);console.log('verified signed checkpoint',cp.stateRevision);
const completed=await unpack(path.resolve(lab,'../../../completed-r23-source.private.json.gz'));const src=completed.input;const replay=engine.replay({initialEnvelope:initial,checkpoint:cp,journal:receipts.filter(r=>r.postStateRevision<=23)});assert.ok(replay.ok,replay.reason);
const env=replay.envelope;assert.equal(env.stateRevision,23);assert.equal(env.stateHash,src.roomProjection.room.stateHash);console.log('verified r23',env.stateHash);
const grant=s=>Object.values(world.grants).find(g=>g.grantId===host.credentials[s].grantId).authority;const legal=engine.legalSpace(env,{seatAuthority:grant('player2')});assert.equal(legal.legalSpaceHash,src.legalSpace.legalSpaceHash);
const isolated={...world,envelope:env,stateRevision:23,roomRevision:23,privateJournalSequence:env.privateJournalSequence,acceptedReceiptCount:23};
const {createStarcraftTmgSceneQueryServiceV1:createScene}=await local('packages/online-agent-session/scene-query-service-v1.mjs');
const scene=createScene({seatKey:'player2',rulesRuntime:bound,roomStore:{loadRoom:async id=>id===host.roomId?isolated:null}});
const ctx={receipts,initial,world,isolated,createScene,cp,D,R,rt,lab,engine,bound,env,legal,host,grant,hash,local,completed,src,scene,unpack,load};

try {
 for(let step=1;step<=12;step++){
   const file=path.join(D,'job-'+step+'.mjs');
   for(let tick=0;!await fs.stat(file).then(()=>true,()=>false);tick++){
     if(tick>2000)throw Error('offline stage timed out');
     await new Promise(r=>setTimeout(r,1000));
   }
   try{if(await (await import(file)).run(ctx)==='done')break;}
   catch(error){console.error('OFFLINE_STAGE_FAILED',step,error.stack?.slice(0,1000));}
 }
} finally { release.close(); }
