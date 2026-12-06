import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash,randomBytes,generateKeyPairSync} from 'node:crypto';
import {chromium} from 'playwright';
import {createTicket20HumanAgentDemoFixtureV1} from './support/ticket20-human-agent-demo-fixture-v1.mjs';
import {createSandboxInjectedProviderV1} from './support/slice249-injected-provider-v1.mjs';
import {hashStarcraftTmgContract as hash,createStarcraftTmgRefereeCrypto} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createSqliteStarcraftTmgRoomStore} from '../packages/room-store/sqlite-room-store-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createActiveSandboxRoomPortV1} from '../packages/strategy-skills/active-sandbox-room-port-v1.mjs';
import {createActiveSandboxExplorationV1} from '../packages/strategy-skills/active-sandbox-exploration-v1.mjs';
import {createActiveSandboxAgentDriverV1} from '../packages/strategy-skills/active-sandbox-agent-driver-v1.mjs';
import {createActiveSandboxProviderSessionV1} from '../packages/strategy-skills/active-sandbox-provider-session-v1.mjs';
import {renderActiveSandboxBoardFrameV1} from '../packages/strategy-skills/active-sandbox-board-frame-v1.mjs';
import {routedStrategySnapshot} from '../packages/online-agent-session/live-opponent-provider-stack-v1.mjs';
import {routeOfficialCurrentProductStrategySkillsV1} from '../packages/strategy-skills/current-product-strategy-routing-v1.mjs';
import {STARCRAFT_TMG_TICKET_18_PORTABLE_STRATEGY_PACK_V2 as strategyManifest} from '../content/skill-generation/ticket-18-portable-strategy-pack-v2.mjs';
import {readStarcraftTmgDeepSeekCredentialFromKeychainV1} from '../packages/secure-provider-runtime/keychain-credential-ingress-v1.mjs';

const [source,stateFile,configFile,output,mode]=process.argv.slice(2);
assert(['--engineering','--live'].includes(mode),'Explicit engineering/live mode required');
const engineering=mode==='--engineering',json=async p=>JSON.parse(await fs.readFile(p,'utf8'));
await fs.mkdir(output,{recursive:true,mode:0o700});
const report={status:'running',mode,originalRoomWrites:0,realModelCalls:0,checks:[],steps:[],
  trainingTruth:false,strategyImprovementProven:false,fullSpatialToolsAvailable:false};
let roomStore,store,browser,fixture;const sessions=new Map();let wireCalls=0,injectCrash=engineering;
const id='sandbox-agent-pilot',reviewFile=path.join(output,'exploration.sqlite');
try{
  const owner=await json(path.join(source,'runner-private.json')),snapshot=await json(path.join(source,'decision-pregame-snapshot.json'));
  const cfg=await json(configFile),state=await json(stateFile),sourceHash=hash(state);
  const keyFile=path.join(output,'room-key.private');
  let key=await fs.readFile(keyFile).catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
  if(!key){key=randomBytes(32);await fs.writeFile(keyFile,key,{mode:0o600});}
  const refereeFile=path.join(output,'referee.private.json');
  let referee=await json(refereeFile).catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
  if(!referee){const pair=generateKeyPairSync('ed25519');referee={
    privateKey:pair.privateKey.export({type:'pkcs8',format:'pem'}),
    publicKey:pair.publicKey.export({type:'spki',format:'pem'}),hmacSecret:randomBytes(32).toString('base64')};
    await fs.writeFile(refereeFile,JSON.stringify(referee),{mode:0o600});}
  const factoryCredentialsFile=path.join(output,'factory-credentials.private.json');
  const factoryCredentials=await json(factoryCredentialsFile).catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
  roomStore=createSqliteStarcraftTmgRoomStore({filename:path.join(output,'room.sqlite'),encryption:{key}});
  fixture=await createTicket20HumanAgentDemoFixtureV1({root:cfg.fixtureRoot,roomId:'s249-factory',
    roomProfile:'standard_2000_live',standard2000Recipes:{...owner.referenceArmyRecipes,player1:snapshot.recipe},
    mapConfiguration:owner.mapConfiguration,currentProductRuntimeVariant:owner.currentProductRuntimeVariant,
    attachBot:false,autoDrive:false,issueHumanRecovery:false,roomStore,
    refereeCrypto:createStarcraftTmgRefereeCrypto(referee),
    ...(factoryCredentials?{resumeRoom:true,resumeCredentials:factoryCredentials}:{}),
    physicalCustodyBySide:{player1:'digital_only',player2:'digital_only',shared:'digital_only'}});
  if(!factoryCredentials)await fs.writeFile(factoryCredentialsFile,JSON.stringify(fixture.createdRoom.credentials),{mode:0o600});
  const room=fixture.roomRuntime,branches=['player1','player2'].map(learnerSeat=>({learnerSeat,branchId:`s249-agent-${learnerSeat}`}));
  const bindingsFile=path.join(output,'bindings.private.json');
  let bindings=await json(bindingsFile).catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
  if(!bindings){
    bindings={};
    for(const b of branches){const created=await room.createRoom({roomId:b.branchId,surfaceMode:'human_vs_human',
      initialStateAuthority:{...fixture.initialStateAuthority,state,receiptHash:hash({sourceRevision:270,state})},
      serverSeatPlan:['player1','player2'].map(seatKey=>({label:seatKey,seatKey,roleMode:'player',principalType:'human'}))});
      assert(created.ok,created.reason);bindings[b.branchId]=Object.fromEntries(['player1','player2'].map(s=>[s,created.credentials[s].seatToken]));}
    await fs.writeFile(bindingsFile,JSON.stringify(bindings),{mode:0o600});
  }
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1080,height:760}});
  const framePort={async capture(o){const {svg}=renderActiveSandboxBoardFrameV1(o);
    const ref=`${o.branchId}-r${o.stateRevision}-${o.seat}.png`;
    await page.setContent(`<body style="margin:0">${svg}</body>`);await page.screenshot({path:path.join(output,ref)});
    const bytes=await fs.readFile(path.join(output,ref));return {ref,mimeType:'image/png',seat:o.seat,stateHash:o.stateHash,
      sha256:createHash('sha256').update(bytes).digest('hex')};},async read(f){const bytes=await fs.readFile(path.join(output,f.ref));
      assert.equal(createHash('sha256').update(bytes).digest('hex'),f.sha256);return bytes;}};
  const port=createActiveSandboxRoomPortV1({roomRuntime:room,rulesRuntime:fixture.rulesRuntime,bindings,sourceRoomIds:[owner.roomId]});
  store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:reviewFile});
  let sandbox=createActiveSandboxExplorationV1({store,roomPort:port,framePort});
  if(!await store.load(id)){
    const bundlesBySeat=Object.fromEntries(['player1','player2'].map(seat=>{
      const route=routeOfficialCurrentProductStrategySkillsV1({state,seatKey:seat,manifest:strategyManifest,loadedEntries:fixture.strategySkillEntries});
      const assets=routedStrategySnapshot(fixture.strategySkillEntries,route.ownFactionRecordKey,route.opponentFactionRecordKey);
      return [seat,{version:assets.skillSetHash,...assets}];}));
    await sandbox.create({id,source:{kind:'real_incomplete_prefix',ref:stateFile,roomId:owner.roomId,revision:270,stateHash:sourceHash},branches,bundlesBySeat,maxActionsPerTrial:2});
  }
  async function injectedAnswer(request){
    const payload=JSON.parse(request.userMessage);
    const role=request.promptPack;
    const reflectionRole=/_reflection_v\d+$/.test(role);
    const assets=request.promptNodes.find(n=>n.nodeType===(reflectionRole?'frozen-strategy-asset-manifest':'frozen-strategy-assets'))?.content;
    assert.equal((reflectionRole?assets.skillRefs:assets.skills).length,3);assert.equal(assets.frozenForMatch,true);
    if(/_design_v\d+$/.test(role))return {channels:{sandbox:{hypothesis:{goal:'检验当前伤亡选择后的激活交接',hypothesis:'合法伤亡选择将交回攻击方结束激活',expectedObservation:'出现当前进攻方的结束激活菜单',disconfirmingObservation:'真实后继仍要求其它结算',limits:'两次动作不验证整局胜率和伤亡概率'}}}};
    if(reflectionRole){
      const ledger=request.promptNodes.find(n=>n.nodeType==='native-observation-ledger')?.content;
      assert(ledger);assert(!JSON.stringify(ledger).includes('opponentPrivatePurpose'));
      return {channels:{sandbox:{reflection:{condition:'真实r270未完成近战伤亡窗口的隔离副本',lesson:'伤亡选择后可由进攻方结束激活；仅记录本次有限观察',limitations:'工程注入，不是模型策略提升或普遍最优结论'}}}};
    }
    const reads=request.promptNodes.find(n=>n.nodeType==='native-query-results')?.content||[];
    const casualty=payload.choices.find(c=>c.action.actionType==='select_casualties');
    if(casualty&&!reads.length)return {channels:{sandbox:{query:{kind:'read_unit',unitId:payload.facts.pieces.find(p=>p.sideKey===payload.facts.activeSideKey).id}}}};
    if(casualty){assert.equal(reads[0].result.source,'native_player_projection');assert(reads[0].result.unit);}
    const choice=casualty||payload.choices.find(c=>c.action.actionType==='finish_activation');assert(choice);
    return {channels:{sandbox:{decision:{choice:choice.choice,purpose:'产品链路交接验收',expectedConsequence:'由同一规则器给出后继'}}}};
  }
  const spawnProcess=engineering?createSandboxInjectedProviderV1({answer:injectedAnswer,onWire:body=>{
    wireCalls++;assert.equal(body.messages[1].content[1].type,'image_url');
    assert(body.messages[1].content[1].image_url.url.startsWith('data:image/png;base64,'));}}):undefined;
  async function sessionForSeat(seat,trial){
    const k=trial+':'+seat;if(sessions.has(k))return sessions.get(k);
    const branch=branches[trial];const aggregate=await roomStore.loadRoom(branch.branchId);
    const binding=aggregate.envelope.matchBinding;
    const session=await createActiveSandboxProviderSessionV1({roomId:branch.branchId,seatKey:seat,
      matchBinding:binding,dataDirectory:path.join(output,'providers',k.replace(':','-')),
      credentialIngress:engineering?async()=>({credentialBytes:Buffer.from('injected-credential-only')}):readStarcraftTmgDeepSeekCredentialFromKeychainV1,
      experimentQuotaStopFile:engineering?undefined:path.resolve('build/r1-battle-matrix-e242-AcuVPu/ds-quota-stop.json'),spawnProcess});
    sessions.set(k,session);return session;
  }
  function driver(){return createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat,onSavedReply:async op=>{
    if(injectCrash&&op.role==='action'&&op.providerResult.output.channels.sandbox.decision){injectCrash=false;
      report.crashOperation=op.reviewId;throw new Error('INJECTED_AFTER_PAID_REPLY_SAVED');}
  }});}
  let d=driver();
  // This pilot has two actual actions per learner. The request loop itself has
  // no strategy-shortening fixed round count; repeated delivered queries stop.
  while((await sandbox.read(id)).status!=='complete'){
    try{
      const step=await d.step(id);report.steps.push({role:step.role,seat:step.seat,trial:step.trialIndex,status:step.status,operationId:step.operationId});
      await fs.writeFile(path.join(output,'progress.json'),JSON.stringify(report,null,2));
      console.log(JSON.stringify(report.steps.at(-1)));
    }catch(error){
      if(error.message!=='INJECTED_AFTER_PAID_REPLY_SAVED')throw error;
      const count=wireCalls;store.close();store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:reviewFile});
      sandbox=createActiveSandboxExplorationV1({store,roomPort:port,framePort});d=driver();
      const recovered=await d.step(id);assert.equal(wireCalls,count);assert.equal(recovered.status,'ready');
      report.checks.push('Saved paid reply consumed after SQLite cold reopen, actual Native successor, no repeated Provider call.');
      report.steps.push({role:recovered.role,seat:recovered.seat,trial:recovered.trialIndex,status:recovered.status,operationId:recovered.operationId,recovered:true});
    }
  }
  const stateEnd=await sandbox.read(id),cursor=await d.read(id);
  assert.equal(stateEnd.events.length,4);assert.equal(stateEnd.trialIndex,2);
  assert.equal(stateEnd.candidateMemories.player1.length,1);assert.equal(stateEnd.candidateMemories.player2.length,1);
  const requests=[];
  for(const ref of cursor.completed){const op=await store.load(ref);requests.push({ref,role:op.role,seat:op.seat,
    promptArtifactHash:op.artifact.promptArtifactHash,model:op.providerProfile.model,status:op.status,
    usage:op.providerResult.usageReceipt,providerEvidence:op.providerResult.providerEvidence});}
  report.requests=requests;report.realModelCalls=engineering?0:requests.length;
  report.injectedProviderRequests=wireCalls;report.status='passed';
  report.checks.push('Both learner trials: design -> current-seat query/action -> actual Native outcomes -> seat-scoped reflection.');
  report.checks.push('Actual three frozen strategy Skills per seat; images reach worker-message and HTTPS body; candidate memories never promoted.');
  assert.equal(hash(await json(stateFile)),sourceHash);
  await fs.writeFile(path.join(output,'candidate-memories.json'),JSON.stringify(stateEnd.candidateMemories,null,2));
  await fs.writeFile(path.join(output,'native-events.json'),JSON.stringify(stateEnd.events,null,2));
  store.close();store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:reviewFile});
  assert.deepEqual(await store.load(id),stateEnd);report.checks.push('Completed flow cold-readable; original source prefix unchanged.');
}catch(error){report.status='failed';report.error=error.stack;console.error(error.stack);}
finally{
  // Failure summaries must include paid replies too, not only successful runs.
  // Sending without a saved response remains an unknown outcome/fee.
  if(store){
    const cursor=await store.load(id+':driver');
    const refs=[...new Set([...(cursor?.completed||[]),cursor?.pending].filter(Boolean))];
    const operations=await Promise.all(refs.map(ref=>store.load(ref)));
    report.providerOperations=operations.map(op=>({ref:op.reviewId,status:op.status,role:op.role,
      seat:op.seat,model:op.providerProfile?.model||null,usage:op.providerResult?.usageReceipt||null,
      outcomeUnknown:op.status==='sending'||op.outcomeMayBeUnknown===true}));
    report.realModelCalls=engineering?0:operations.filter(op=>op.status!=='prepared').length;
    report.knownTokenUsage=operations.reduce((sum,op)=>{
      const u=op.providerResult?.usageReceipt;
      for(const k of ['inputUnits','outputUnits','totalUnits'])sum[k]+=Number(u?.[k]||0);
      return sum;},{inputUnits:0,outputUnits:0,totalUnits:0});
  }
  for(const session of sessions.values())await session.close();
  await browser?.close();store?.close();roomStore?.close();
  await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify({status:report.status,realModelCalls:report.realModelCalls,steps:report.steps.length,error:report.error}));
  process.exitCode=report.status==='passed'?0:1;
}
