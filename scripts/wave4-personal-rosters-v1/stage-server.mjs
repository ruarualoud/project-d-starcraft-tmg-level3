import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const here=import.meta.dirname
const root=path.resolve(here,'../..')
const base=path.join(root,'build/showcase-launch-20261227-Cr9RPs/flow19')
const out=fs.mkdtempSync(path.join(root,'build/personal-server-'))
const target=name=>path.join(out,name)
function edit(name,subs,srcPath=name){
  const src=fs.readFileSync(path.join(base,srcPath),'utf8')
  let code=src
  for(const [before,after] of subs){
    assert.equal(code.split(before).length,2,name+' / '+before)
    code=code.replace(before,()=>after)
  }
  fs.writeFileSync(target(name),code)
}
for(const d of ['assets','media','unit-media','content'])fs.symlinkSync(fs.realpathSync(path.join(base,d)),target(d),'dir')
for(const d of ['packages','scripts'])fs.cpSync(path.join(base,d),target(d),{
  recursive:true,dereference:true,filter:p=>fs.statSync(p).isDirectory()||/\.(mjs|cjs|js|json)$/.test(p)})
const frozen='build/ticket-28-wave3-source-candidate-20261112-v1/compiled'
fs.mkdirSync(target(frozen),{recursive:true})
for(const f of ['snapshot.json','dataset.json','candidate-revision.json'])
  fs.copyFileSync(path.join(root,frozen,f),target(path.join(frozen,f)))
fs.cpSync(path.join(here,'server'),target('scripts/personal'),{recursive:true})
import {stageDeployments} from './stage-deployments.mjs'
await stageDeployments(root,out)
// Bundle the same Responses transport used by the accepted Wave4 Luna roster generator.
// Only follow static relative module imports, never copy a run, a vault or a test receipt.
const runtime=path.resolve(here,'../../../../../build/wave4-r3-distance-window-effort-20261204/luna-split-trial/runtime')
const seen=new Set()
function copyRuntime(file){
  if(seen.has(file))return
  assert(file.startsWith(runtime+'/packages/secure-provider-runtime/')&&file.endsWith('.mjs'),file)
  seen.add(file)
  const body=fs.readFileSync(file,'utf8')
  const dest=target('luna/'+path.relative(runtime,file))
  fs.mkdirSync(path.dirname(dest),{recursive:true})
  // Share the server's verified profile, credential guard and referee contracts.
  fs.writeFileSync(dest,body.replace(/(from\s*['"])\.\.\//g,'$1../../../packages/'))
  for(const m of body.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.[^"'\s]+\.mjs)['"]/g))
    if(m[1].startsWith('./'))copyRuntime(path.resolve(path.dirname(file),m[1]))
}
for(const entry of ['provider-egress-worker-port-v1','provider-egress-worker-child-v1','provider-profile-registry-v1'])
  copyRuntime(path.join(runtime,'packages/secure-provider-runtime',entry+'.mjs'))
for(const file of ['presets.json','coverage.json']){
  const src=path.join(here,'../wave4-luna-rosters-v1',file)
  if(fs.existsSync(src))fs.copyFileSync(src,target('scripts/personal/'+file))
}
for(const folder of ['data','bench','verifiedWeb'])fs.mkdirSync(target('build/wave4-web/'+folder),{recursive:true,mode:0o700})
const localEdge=[
  ["const origin='http://localhost:59642'", "import {createAccess,loginMarkup,loginScript} from './scripts/personal/access.mjs'\nconst access=createAccess('build/wave4-web/data/library.sqlite')\nconst origin=process.env.SC_ORIGIN||'http://localhost:59642'"],
  ["q.headers.host!=='localhost:59642'","q.headers.host!==new URL(origin).host"],
  ["readFileSync('../tutorial/gate.bin','utf8').trim()","(process.env.PD_INVITATION||'').trim()"],
  ["readFileSync('../tutorial/absent','utf8')","process.env.PD_INVITES_JSON||'[]'"],
]
const accountEdge=[
  ["<footer>","$"+"{loginMarkup}<footer>"],["<script>document.querySelector(","<script>$"+"{loginScript}document.querySelector("],
  ["if(!ok(sid))return","const identity=await access({q,p,sid,gate:ok(sid),ip,allow,send,invitation:cookies.get(sid)?.id})\n if(!identity)return\n if(!identity.owner)return"],
  ["!x.trim().startsWith('__Host-pdtest=')","!/^__Host-pd(test|account)=/.test(x.trim())"],
  ["delete headers['accept-encoding']","delete headers['accept-encoding'];headers['x-pd-library-owner']=identity.owner"],
  ["api+'product/v1/lineups',api+'product/v1/rooms'","api+'product/v1/lineups',api+'product/v1/rooms',api+'product/v1/preparation/launch'"]
]
edit('edgeFinal17.mjs',[...localEdge,...accountEdge],'../flow17/edgeFinal17.mjs')
for(const [name,file] of [['gate9','../flow9/door9.mjs'],['gate19','edge19.mjs']]){
  edit(name+'.mjs',[
    ['const origin=',"import {createAccess,loginMarkup,loginScript} from './scripts/personal/access.mjs'\nconst access=createAccess('/var/lib/pd-sc-rosters/library.sqlite')\nconst origin="],
    ...accountEdge
  ],file)
}
edit('scripts/pd-room-pool.mjs',[
  ["import {workerCount,routeFor}", "import {DatabaseSync} from 'node:sqlite'\nimport {join} from 'node:path'\nimport {workerCount,routeFor,owner}"],
  ["if(url.pathname.startsWith('/starcraft-tmg-level3/companion/api/v1/')","const launching=q.method==='POST'&&url.pathname==='/starcraft-tmg-level3/product/v1/preparation/launch'\n  if(launching||url.pathname.startsWith('/starcraft-tmg-level3/companion/api/v1/')"],
  ["const which=routeFor(q.method,url,body)",`let which=routeFor(q.method,url,body)
  if(launching){
    // Retry on the original writer. The first launch reserves capacity just like a new lobby.
    which='new'
    const db=new DatabaseSync(join(process.argv[2],'preparation.sqlite'),{readOnly:true})
    try{
      db.exec('PRAGMA busy_timeout=5000')
      const row=db.prepare('SELECT room FROM jobs WHERE id=? AND owner=?').get(String(body?.id),q.headers['x-pd-library-owner']||'')
      if(row?.room)which=owner(row.room)
    }finally{db.close()}
  }`]
])
// Only opt the engineering opener into additional native V2 profiles.
// The registered, historical and tournament room entry points keep their existing pools.
edit('packages/product-composition/official-standard-room-factory-v1.mjs',[
  ["const missionUsesCurrentGameplay = wave3Mission", "const extraMission=engineeringOpening && input.engineeringMissionKey===missionRecordKey && ['faction_cards:mission_divide_and_conquer','faction_cards:mission_frontlines','faction_cards:mission_gather_the_resources'].includes(missionRecordKey);\n  const missionUsesCurrentGameplay = wave3Mission || extraMission"]
])
edit('packages/product-composition/official-skirmish-500-room-factory-v1.mjs',[
  ["function buildOfficialSkirmish500Room(input,", "import {projectOfficialMissionRoundStartStateV13} from '../rule-atoms/official-mission-round-start-policy-v13.mjs';\nfunction buildOfficialSkirmish500Room(input,"],
  ["  if (wave3MissionSourceContext\n    ?", "  const extraMission=engineeringOpening && input.engineeringMissionKey===missionRecordKey && ['faction_cards:mission_frontlines__skirmish_','faction_cards:mission_divide_and_conquer__skirmish_','faction_cards:mission_supply_drop__skirmish_'].includes(missionRecordKey);\n  const dropPolicy=extraMission && missionRecordKey==='faction_cards:mission_supply_drop__skirmish_'?projectOfficialMissionRoundStartStateV13({}, input.missionRoundStartPolicy):{};\n  if (wave3MissionSourceContext\n    ?"],
  ["    : missionRecordKey !== MISSION_RECORD_KEY)","    : missionRecordKey !== MISSION_RECORD_KEY && !extraMission)"],
  ["    officialMissionSetupBinding: missionSetupBinding,", "    ...dropPolicy, officialMissionSetupBinding: missionSetupBinding,"]
])
// The opening binds Artefact Hunt to the reviewed Wave3 source. Its drop
// continuation must see that same source while actions stay on the Wave4 release.
edit('packages/product-composition/official-current-product-match-runtime-v1.mjs',[
  ["function createOfficialEngineeringScopedRoundRuntimeV1({ context, state, nativeActions, definitionIds })", "function createOfficialEngineeringScopedRoundRuntimeV1({ context, state, nativeActions, definitionIds, wave3MissionSourceContext = context })"],
  ["{ state, dataset: context.dataset, wave3MissionSourceContext: context,", "{ state, dataset: context.dataset, wave3MissionSourceContext,"]
])
edit('scripts/support/wave4-turret-room-v1.mjs',[
  ["function bindWave4TurretRoom({ inputs, state,", "function bindWave4TurretRoom({ inputs, wave3MissionSourceContext, state,"],
  ["createOfficialEngineeringScopedRoundRuntimeV1({ context: inputs.context, state:runtimeInitialState", "createOfficialEngineeringScopedRoundRuntimeV1({ context: inputs.context, wave3MissionSourceContext, state:runtimeInitialState"]
])
edit('scripts/support/human-dual-draft-v1.mjs',[
  ["const sides=", "import {agreement} from '../personal/tournament.mjs';\nconst sides="],
  ["d.approvals[side]=true;", "const walls=agreement(d);\n    if(walls.length)need(input.acceptLowWalls===true,'DRAFT_WALL_AGREEMENT_REQUIRED');\n    d.approvals[side]=walls.length?[...walls]:true;"],
  ["return {seedId:d.seedId,mapRoll:d.mapRoll,selected,", "const walls=agreement(d);\n  if(walls.length)need(sides.every(side=>JSON.stringify(d.approvals[side])===JSON.stringify(walls)),'DRAFT_WALL_AGREEMENT_REQUIRED');\n  return {...(walls.length?{agreedLowWalls:walls}:{}),seedId:d.seedId,mapRoll:d.mapRoll,selected,"]
])
edit('scripts/serve-wave4-pvp-engineering-v1.mjs',[
  ["// Only pair cards backed by the engineering deployment bundle. MEETING ENGAGMENT\n// is available in the human catalogue but has no engineering geometry in this release.", "import {tournamentCards,frozenCards,tournamentOpening} from './personal/tournament.mjs'\n// Frozen allowlist for existing two-list rooms."],
  ["?{draftCards}:{}", "?{draftCards:tournamentCards(draftCards,aiMissionCards,aiDeployments)}:{}"],
  ["return {...setup,sourceHash:manifest.manifestHash,", "const cards=lineup.draft?frozenCards(lineup.draft.cards,draftCards,setup.draftCards):setup.draftCards;\n  if(lineup.draft&&!cards)return null;\n  return {...setup,draftCards:cards,sourceHash:manifest.manifestHash,"],
  ["    if(choice&&!Object.hasOwn(draftCards.maps,seedId))throw Error('DRAFT_MAP_UNKNOWN');\n", ""],
  ["    if(choice&&(!Object.hasOwn(draftCards.missions,missionRecordKey)||!Object.hasOwn(draftCards.deployments,deploymentRecordKey)\n      ||setup.scale!=='Standard'||first.abilityScope!==WAVE4_ALARAK_SCOPE))throw Error('DRAFT_CARD_UNAVAILABLE');\n",""],
  ["const inputs=inputsForScope(newRoomAbilityScope);","import {freezeArmyBuilderReleaseValueV2} from '../packages/source-data/official-army-builder-release-bundle-v2.mjs'\nfor(const release of releases)freezeArmyBuilderReleaseValueV2(release.context.resources.armyBuilder);\nconst inputs=inputsForScope(newRoomAbilityScope);"],
  ["const server=await createRosterWorkspaceServerV1", "import {wirePreparation} from './personal/host.mjs'\nimport {assertPlan} from './personal/generator.mjs'\nconst pregame=wirePreparation({directory,setupFor,compileArmy,catalogueFor:s=>({...catalogueFor(s),builder:inputsForScope(s.releaseSelection.abilityScope).context.resources.armyBuilder}),withRoom,origin:()=>process.env.SC_ORIGIN||server.origin})\nconst server=await createRosterWorkspaceServerV1"],
  ["const setups=['Skirmish','Standard'].map(scale=>{","import {battleMap} from './personal/table.mjs'\nimport {createOfficialPremadeMapConfiguratorV1 as pveConfigurator} from '../packages/product-composition/official-premade-map-configurator-v1.mjs'\nimport {forBattle,MEETING,meetingCandidate} from './personal/deployments.mjs'\nconst extra=newRoomAbilityScope===WAVE4_ALARAK_SCOPE?meetingCandidate(inputs):null;\nconst setups=['Skirmish','Standard'].map(scale=>{\n  const aiDeployments=forBattle(inputs,scale);\n  if(extra&&scale==='Standard')aiDeployments[MEETING]=extra.card;"],
  ["const mapBinding={missionRecordKey,", "const aiMissionCards=missionCards(context,scale);\n  const mapBinding={missionRecordKey,"],
  ["missionRecordKey,mapBinding,","missionRecordKey,mapBinding,aiDeployments,aiMissionCards,aiMissions:Object.fromEntries(Object.entries(aiMissionCards).map(([id,c])=>[id,c.name])),"],
  ["let missionSource;", "import {missionCards,missionOptions,verifyOpening} from './personal/missions.mjs'\nlet missionSource;"],
  ["const missionRecordKey=choice?.selected.missions??setup.missionRecordKey;", "const missionRecordKey=choice?.selected.missions??plan?.context.mission??setup.missionRecordKey;"],
  ["...(choice&&missionRecordKey!==setup.missionRecordKey?", "...(plan||tournament.expanded?await missionOptions(setup,missionRecordKey,()=>missionSource??=loadHumanMissionSourceV1(root)):{}),\n      ...(choice&&!tournament.expanded&&missionRecordKey!==setup.missionRecordKey?"],
  ["const candidates=Object.entries(recipes)", "if(plan||tournament.expanded)verifyOpening(opening,setup,missionRecordKey);\n    const candidates=Object.entries(recipes)"],
  ["const memoAllowed=!standard && !choice &&", "const memoAllowed=!standard && !choice && !plan &&"],
  ["mapConfiguration:wave3HumanMapConfiguration({...setup,seedId})","mapConfiguration:plan||tournament.expanded?battleMap(pveConfigurator(),seedId,deploymentRecordKey):wave3HumanMapConfiguration({...setup,seedId})"],
  ["const bound=await bindWave4TurretRoom({inputs,directory:target,...scene,humanConfirmed:true,", "const artefact=scene.state.officialArtefactHuntCustody?.binding;\n    const wave3MissionSourceContext=artefact?await (missionSource??=loadHumanMissionSourceV1(root)):undefined;\n    if(artefact&&(artefact.missionRecordKey!==missionRecordKey||artefact.sourceBundleHash!==wave3MissionSourceContext.resources.missionSource.bundleHash))throw Error('ARTEFACT_SOURCE_CHANGED');\n    const bound=await bindWave4TurretRoom({inputs,wave3MissionSourceContext,directory:target,...scene,humanConfirmed:true,"],
  ["const inputs=inputsForScope(first.abilityScope);","const release=inputsForScope(first.abilityScope);\n    const supplemental=first.aiJob&&first.aiDeployment===MEETING;\n    if(supplemental&&(!extra||first.abilityScope!==WAVE4_ALARAK_SCOPE||first.draft||first.aiPlan?.context?.deploymentHash!==extra.card.releaseHash))throw Error('DEPLOYMENT_UNAVAILABLE');\n    const tournament=tournamentOpening(first,setupFor(first.setupId),draftCards,WAVE4_ALARAK_SCOPE,extra);\n    const inputs=supplemental?extra.candidate:tournament.inputs??release;"],
  ["first.sourceHash!==context.manifest.manifestHash","first.sourceHash!==release.context.manifest.manifestHash"],
  ["const deploymentRecordKey=choice?.selected.deployments??setup.deploymentRecordKey;", "const deploymentRecordKey=choice?.selected.deployments??plan?.context.deployment??setup.deploymentRecordKey;"],
  ["const seedId=choice?.seedId??setup.seedId;", "const seedId=choice?.seedId??first.aiSeed??setup.seedId;\n    const plan=first.aiJob?assertPlan(first.aiPlan,setup,first):null;"],
  ["openExtras({native,seats,roomId,root,target,ai:!!first.ai,", "openExtras({native,seats,roomId,root,target,plan,grantOwner:first.aiJob?pregame.ledger.grantOwner(first.aiJob):undefined,provider:first.aiProvider,jobId:first.aiJob,meter:plan?pregame.ledger.meter(first.aiJob):null,ai:!!first.ai,"],
  ["    if(pathname===PRODUCT_PREFIX+'/catalogue')","    const prepared=await pregame.route(request);if(prepared)return prepared;\n    if(pathname===PRODUCT_PREFIX+'/catalogue')"],
  ["try{return await newAi({request,setupFor,compileArmy,catalogueFor,withRoom,origin:process.env.SC_ORIGIN||server.origin,json})}","try{return json({ok:false,reason:'AI_PREPARATION_REQUIRED'},409)}"]
])
edit('scripts/support/pd-rooms.mjs',[
  ["export async function openExtras", "import {seatCompanion} from '../personal/seat-companion.mjs'\nexport async function openExtras"],
  ["let companion,persistence,loading,driving=false","const seatAI=seatCompanion({ai,keys,directory:path.dirname(path.dirname(target))})\n let companion,persistence,loading,driving=false"],
  ["try{return await keys.use(seat,'companion'", "try{return await seatAI.use(seat,'companion'"],
  ["return companion.handle({...request,query:q})","return seatAI.run(headers,pathname,()=>companion.handle({...request,query:q}))"],
  ["if(method==='GET')return json({ok:true,provider:status(s)})","if(method==='GET')return json({ok:true,provider:seatAI.status(s,headers,status(s))})"],
  ["return json({ok:true,provider:status(s)})","return json({ok:true,provider:seatAI.status(s,headers,status(s))})"],
  ["function example(setup,index,cat)","export function example(setup,index,cat)"],
  ["{native,seats,roomId,root,target,ai,readKey}","{native,seats,roomId,root,target,ai,readKey,plan,jobId,meter,grantOwner,provider='deepseek'}"],
  ["export async function openExtras","import {luna} from '../personal/models.mjs'\nexport async function openExtras"],
  ["acting:actor(r.state).sideKey,terminal:", "acting:actor(r.state).sideKey,round:r.state.round,stage:r.state.stage,phase:r.state.phase,terminal:"],
  ["if(pathname.startsWith(companionPrefix)){\n   await (loading","if(grantOwner&&headers['x-pd-library-owner']!==grantOwner)return json({ok:false,reason:'ACCOUNT_KEY_DENIED'},403)\n  if(pathname.startsWith(companionPrefix)){\n   await (loading"],
  ["const seed=await readKey()","const selected=provider==='luna'?{type:'luna',label:'Luna',profile:luna}:options[0]\n if(meter&&meter.summary().provider!==selected.type)throw Error('MODEL_LOCKED')\n const seed=await readKey()"],
  ["credentialStore:store(options[0])","credentialStore:store(selected)"],
  ["providerType:'deepseek',model:ds.model,providerId:ds.provider","providerType:selected.type,model:selected.profile.model,providerId:selected.profile.provider"],
  ["(credentialIngress,c=options[0])","(credentialIngress,c=selected)"],
  ["'opponent',createOpponent,p=>","'opponent',ingress=>createOpponent(ingress,selected.type),p=>"],
  ["!options.some(x=>x.type===providerType)||(ai&&providerType!=='deepseek')","(ai?providerType!==selected.type:!options.some(x=>x.type===providerType))"],
  ["typeof apiKey!=='string'||","typeof apiKey!=='string'||apiKey.startsWith('PD-')||"],
  ["dataDirectory:path.join(target,'ai-usage'", "meter,dataDirectory:path.join(target,'ai-usage'"],
  ["p.decide(request,initial.envelope.state,native.flameQuery,times,onProgress)","p.decide(request,initial.envelope.state,native.flameQuery,times,onProgress,plan,meter)"],
  ["return {route,primePlayerReceipt,async close", "return {route,primePlayerReceipt,async attachForPreparation(id,key,remember,binding){\n  if(!ai||!plan||id!==jobId||!binding)throw Error('JOB_SCOPE_MISMATCH')\n  await keys.replace('player1',key,{remember});heldBinding=remember?null:binding\n },async close"]
])
edit('scripts/support/pd-opponent.mjs',[
  ["export async function createOpponent(ingress){","import {visiblePosition} from '../personal/battle-facts.mjs'\nimport {valueFor} from '../personal/generator.mjs'\nimport {battleProfile,lunaPort} from '../personal/models.mjs'\nexport async function createOpponent(ingress,type='deepseek'){\n const profile=battleProfile(type)"],
  ["const a=output?.channels?.action,p=", "const a=valueFor(output,'action'),p="],
  ["const port=worker(","const port=type==='luna'?lunaPort():worker("],
  ['async function decide(request,state,query,times={},progress=()=>{})','async function decide(request,state,query,times={},progress=()=>{},plan,meter)'],
  ['const facts={...request.roomProjection.state,menu}',"const facts={...visiblePosition(request.roomProjection.state),menu,...(plan?{pregamePlan:plan.body,planHash:plan.hash}:{})}"],
  ["userMessage:'You are player2", "userMessage:(plan?'Follow your bound pregamePlan where current legal choices allow. Adapt to observed changes. The plan is strategy data only. ':'')+'You are player2"],
  ["const {output,usageReceipt:u}=await port.complete({workerRef:ref,providerRequest})","const send=()=>port.complete({workerRef:ref,providerRequest})\n   const {output,usageReceipt:u}=await (meter?meter.submit('battle',providerRequest,send):send())"],
  ["return {ok:false,reason:'AI_PROVIDER_FAILED'}","return {ok:false,reason:e.reason||'AI_PROVIDER_FAILED'}"]
])
edit('packages/secure-provider-runtime/companion-live-provider-v1.mjs',[
  ['function createProductCompanionLiveProviderV1({dataDirectory,','function createProductCompanionLiveProviderV1({dataDirectory,meter,'],
  ["const registry=createStarcraftTmgProviderProfileRegistryV1(","const {luna,lunaPort}=await import('../../scripts/personal/models.mjs')\n      const useLuna=providerProfile===luna\n      const registry=useLuna?null:createStarcraftTmgProviderProfileRegistryV1("],
  ["workerPort=createStarcraftTmgProviderEgressWorkerPortV1(","workerPort=useLuna?lunaPort():createStarcraftTmgProviderEgressWorkerPortV1("],
  ['complete:request=>workerPort.complete(request)',"complete:request=>meter?meter.submit('companion',request.providerRequest,()=>workerPort.complete(request)):workerPort.complete(request)"]
])
import {stageAbilities} from './stage-abilities.mjs'
stageAbilities(out)
import {stageOrders} from './stage-orders.mjs'
stageOrders(out)
import {stageAutoplay} from './stage-autoplay.mjs'
stageAutoplay(out)
import {stageRules} from './stage-rules.mjs'
stageRules(out)
import {stageConditions} from './stage-conditions.mjs'
stageConditions(out)
fs.writeFileSync(target('.personal-staging'),'local',{flag:'wx'})
console.log(out)
