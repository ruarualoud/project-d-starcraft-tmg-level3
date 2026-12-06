import fs from 'node:fs/promises';
import path from 'node:path';
import {syncBuiltinESMExports} from 'node:module';
import {gunzipSync,gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const R=import.meta.dirname,rt=path.join(R,'runtime'),base=path.resolve(R,'../..'),lab="/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-hosted-agent/stukov-taldarim-dual-authored/restarts/r0-official-zone-20261203/watch/decision-review-repair-20261203/opponent-impact/paired-planner/l-defence-followup-v1",W="/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3",J="/Users/rualoud/Downloads/codex_project/project-d",stage=path.resolve(lab,'../../../../..');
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
const orig=await unpack(path.resolve(R,'../branch-envelope.private.gz')),host=await load(path.join(R,'state/host.private.json')),bindings=await load(path.resolve(R,'../hit-log-bindings.public.json'));
const head=await unpack(path.join(R,'state/room-head.private.json.gz'));assert.equal(hash(head),bindings.sourceHead.roomHash);const codec=createStarcraftTmgPrivatePayloadCodec({key:host.storeKey,keyId:host.roomId+'-store'});const world=codec.decode(head.aggregate_cipher,'room:'+host.roomId+':aggregate');
console.log('verified r29 source and r15 state',orig.stateRevision,hash(orig.state)===bindings.stateHash,'loading release');
const release=await assemble({root:rt,directory:path.join(R,'release')});
assert.equal(release.manifest.manifestHash,orig.matchBinding.releaseBinding.manifestHash??orig.matchBinding.releaseBinding.releaseManifestHash);
const context=await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_battle'});
const bound=bind({context,runtime:context.resources.rulesRuntime.create({state:orig.state})});
const launch=await load(path.join(stage,'launch.public.json')),opening=await load(path.join(launch.roomDirectory,'opening.public.json'));
const recipes=Object.fromEntries(await Promise.all(['player1','player2'].map(async seat=>{let identity=opening.identity.seats[seat],s=await load(path.resolve(stage,'../../workspace/decision-product-journeys',identity.workflowId,'acceptance.json.published/snapshot.json'));assert.equal(s.plan.planHash,identity.planHash);return [seat,candidateRoomRecipe(s.candidateInput)]})));
const auth=context.resources.roomFactory.create({roomId:host.roomId,recipes,mapConfiguration:opening.identity.mapConfiguration,releaseContext:context,serverSeatPlan:['player1','player2'].map(seatKey=>({seatKey,label:seatKey,roleMode:'player',principalType:'human'}))});context.resources.roomFactory.verifyAuthority(auth);assert.equal(auth.receiptHash,host.authorityHash);
const engine=createStarcraftTmgAuthoritativeEngine({rulesRuntime:bound,cryptoOptions:{privateKey:host.privateKey,hmacSecret:host.hmacSecret,keyId:host.roomId+'-referee',trustLevel:'development_persistent'}});
const b=orig.matchBinding;const restored=engine.createMatchBinding({roomId:host.roomId,matchId:b.matchId,gameId:b.gameId,dataVersion:auth.dataVersion,dependencies:auth.dependencies,rulesDisplay:auth.rulesDisplay,rngSchemeId:b.rngSchemeId});assert.equal(restored.bindingHash,b.bindingHash);assert.equal(engine.verifyFrozenDependencies(b).ok,true);const env=engine.createEnvelope(orig);
assert.equal(env.stateHash,bindings.stateHash);assert.equal(env.journalHeadHash,orig.journalHeadHash);
const grant=s=>Object.values(world.grants).find(g=>g.grantId===host.credentials[s].grantId).authority;const legal=engine.legalSpace(env,{seatAuthority:grant('player2')});assert.equal(legal.legalSpaceHash,bindings.legalSpaceHash);
console.log('verified native legal space',env.stateRevision,legal.legalSpaceHash);
const check={};for(const name of ['visible','scoped_forecast']) {const a=await unpack(path.join(R,'verified-predecessor-tests',name+'.private.gz'));const again=engine.replay({initialEnvelope:env,journal:[a.receipt]});assert.ok(again.ok,again.reason);assert.equal(again.envelope.stateHash,a.envelope.stateHash);check[name]=again.envelope.stateHash;console.log('actual historical receipt replayed',name,check[name]);}
await fs.writeFile(path.join(R,'gate.public.json'),JSON.stringify({sourceHead:bindings.sourceHead.roomHash,r15:env.stateHash,menu:legal.legalSpaceHash,replays:check},null,2));
const ctx={R,rt,base,lab,host,env,engine,world,grant,legal,bound,bindings,local,hash,unpack,load,launch};
console.log('referee ready for one authorized retry');
for(let i=0;i<900&&!await fs.stat(path.join(R,'continue.mjs')).then(()=>true,()=>false);i++)await new Promise(res=>setTimeout(res,1000));
const {run}=await import('./continue.mjs');await run(ctx);release.close();
