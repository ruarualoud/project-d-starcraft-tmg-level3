// User-requested first engineering proof: saved real incomplete state, actual
// product Room/Rules, injected semantic decisions. No live Provider or battle.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {randomBytes,createHash} from 'node:crypto';
import path from 'node:path';
import {chromium} from 'playwright';
import {createTicket20HumanAgentDemoFixtureV1} from './support/ticket20-human-agent-demo-fixture-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createStarcraftTmgRoomRuntime} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {createSqliteStarcraftTmgRoomStore} from '../packages/room-store/sqlite-room-store-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createActiveSandboxExplorationV1} from '../packages/strategy-skills/active-sandbox-exploration-v1.mjs';
import {createActiveSandboxRoomPortV1} from '../packages/strategy-skills/active-sandbox-room-port-v1.mjs';
import {renderActiveSandboxBoardFrameV1} from '../packages/strategy-skills/active-sandbox-board-frame-v1.mjs';
const [source,stateFile,configFile,output]=process.argv.slice(2);
const continueRemaining=process.argv.includes('--continue-remaining');
const factsOnly=process.argv.includes('--facts-only');
const json=async p=>JSON.parse(await readFile(p,'utf8'));
await mkdir(output,{recursive:true});
const report={status:'running',modelCalls:0,sourceRoomMutationCalls:0,
  proofType:'engineering_injected_decisions_real_rules',checks:[],trainingTruth:false,
  strategyImprovementProven:false,fullVisualAgentIntegrated:false};
let fixture,roomStore,reviewStore,browser;
try {
  const prior=continueRemaining?await json(path.join(output,'result.json')):null;
  if(prior) {report.checks=[...prior.checks]; await writeFile(path.join(output,'first-attempt-result.json'),JSON.stringify(prior,null,2));}
  const owner=await json(path.join(source,'runner-private.json'));
  const cfg=await json(configFile),state=await json(stateFile);
  const snapshot=await json(path.join(source,'decision-pregame-snapshot.json'));
  const stateBefore=hash(state),encryption={key:randomBytes(32)};
  // Test-only Room encryption key; not a Provider credential. Keep it private
  // so subsequent remaining-gate recovery does not lose the saved Room.
  await writeFile(path.join(output,'isolated-room-key.private'),encryption.key,{mode:0o600});
  const roomFile=path.join(output,continueRemaining?'isolated-room-continuation.sqlite':'isolated-room.sqlite');
  roomStore=createSqliteStarcraftTmgRoomStore({filename:roomFile,encryption});
  fixture=await createTicket20HumanAgentDemoFixtureV1({root:cfg.fixtureRoot,
    roomId:'s249-source-factory',roomProfile:'standard_2000_live',
    standard2000Recipes:{...owner.referenceArmyRecipes,player1:snapshot.recipe},
    mapConfiguration:owner.mapConfiguration,currentProductRuntimeVariant:owner.currentProductRuntimeVariant,
    attachBot:false,autoDrive:false,issueHumanRecovery:false,roomStore,
    physicalCustodyBySide:{player1:'digital_only',player2:'digital_only',shared:'digital_only'}});
  let room=fixture.roomRuntime;
  const branches=['player1','player2'].map(learnerSeat=>({learnerSeat,branchId:`s249-${learnerSeat}`}));
  const bindings={};
  for(const branch of branches) {
    const created=await room.createRoom({roomId:branch.branchId,surfaceMode:'human_vs_human',
      initialStateAuthority:{...fixture.initialStateAuthority,state,receiptHash:hash({sourceRevision:270,state})},
      serverSeatPlan:['player1','player2'].map(seatKey=>({label:seatKey,seatKey,roleMode:'player',principalType:'human'}))});
    assert(created.ok,created.reason);
    bindings[branch.branchId]=Object.fromEntries(['player1','player2'].map(s=>[s,created.credentials[s].seatToken]));
  }
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1080,height:760}});
  const frames=[];
  const framePort={async capture(observation){
    const {scene,svg}=renderActiveSandboxBoardFrameV1(observation);
    const ref=`${observation.branchId}-r${observation.stateRevision}-${observation.seat}.png`;
    await page.setContent(`<html><body style="margin:0">${svg}</body></html>`);
    assert.equal(await page.locator('[data-kind=model]').count(),scene.models.filter(m=>m.geometryRenderable).length);
    assert.equal(await page.locator('[data-kind=terrain]').count(),scene.terrain.filter(m=>m.geometryRenderable).length);
    await page.screenshot({path:path.join(output,ref)});
    const bytes=await readFile(path.join(output,ref));
    const frame={ref,stateHash:observation.stateHash,seat:observation.seat,mimeType:'image/png',
      sha256:createHash('sha256').update(bytes).digest('hex'),models:scene.models.length,terrain:scene.terrain.length,
      renderer:'native_player_projection_debug_view'};
    frames.push(frame);return frame;
  },async read(frame){const bytes=await readFile(path.join(output,frame.ref));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),frame.sha256);return bytes;}};
  const reviewFile=path.join(output,'exploration.sqlite');
  reviewStore=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:reviewFile});
  let port=createActiveSandboxRoomPortV1({roomRuntime:room,bindings,sourceRoomIds:[owner.roomId]});
  let runtime=createActiveSandboxExplorationV1({store:reviewStore,roomPort:port,framePort});
  const bundlesBySeat=Object.fromEntries(['player1','player2'].map(seat=>[seat,{
    version:'existing-foundation-reference-canary-v1',skillRefs:fixture.strategySkillRefs,
    privateCanary:`ONLY_${seat}`,scope:seat,notes:[]} ]));
  if(!continueRemaining) await runtime.create({id:'s249-canary',source:{kind:'real_incomplete_prefix',ref:stateFile,
    roomId:owner.roomId,revision:270,stateHash:stateBefore},branches,bundlesBySeat,maxActionsPerTrial:2});
  if(!continueRemaining) report.checks.push('Real R1DS r270 prefix imported once; two isolated learners, actual map/units/dice unchanged.');
  if(continueRemaining) {
    // Only rebuild the isolated state from its exact recorded semantic action;
    // the already-passed lost-reply/reopen checks are NOT run again. The first
    // fixture omitted its encryption key persistence, so its old DB is retained
    // but cannot serve as a new-process recovery source.
    const saved=await reviewStore.load('s249-canary');
    assert.equal(saved.events.length,1);assert.equal(saved.status,'awaiting_reply');
    const observation=await port.observe(branches[0].branchId);
    const compiled=await port.prepare({branchId:branches[0].branchId,observation,
      choice:saved.events[0].decision.choice,operationId:'reconstruct-saved-step-only'});
    const restored=await port.apply(compiled);
    assert.equal(restored.stateHash,saved.events[0].result.stateHash);
    const next={...saved,revision:saved.revision+1,pending:null,status:'ready',updatedAt:new Date().toISOString()};
    assert((await reviewStore.commit(saved.reviewId,saved.revision,next)).ok);
    report.fixtureReconstruction='Original exact action reused once to reconstruct saved r1; no Provider, source-room write or passed gate rerun.';
  }
  if(factsOnly){
    const request=await runtime.observe('s249-canary');
    const payload=JSON.parse(request.content[0].text);
    const saved=await runtime.read('s249-canary');
    const originals=saved.pending.observation.facts.pieces;
    assert.equal(payload.facts.pieces.length,originals.length);
    for(const piece of originals){
      const summary=payload.facts.pieces.find(p=>p.id===piece.id);
      assert.deepEqual(summary.models,piece.models);
      assert.equal(summary.currentSupply,piece.currentSupply);
      assert(!Object.hasOwn(summary,'equipment'));
    }
    const unitId=originals.find(p=>p.equipment?.length).id;
    const detail=await runtime.readFacts('s249-canary',request.turnId,{kind:'read_unit',unitId});
    assert.deepEqual(detail.unit,originals.find(p=>p.id===unitId));
    await assert.rejects(runtime.readFacts('s249-canary','stale-turn',{kind:'read_unit',unitId}),/NOT_CURRENT/);
    await assert.rejects(runtime.readFacts('s249-canary',request.turnId,{kind:'read_unit',unitId,stateHash:'model-value'}),/SEMANTIC_FIELDS/);
    const missing=await runtime.readFacts('s249-canary',request.turnId,{kind:'read_unit',unitId:'not-visible'});
    assert.equal(missing.status,'not_in_current_player_view');
    const stored=await runtime.read('s249-canary');
    reviewStore.close();reviewStore=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:reviewFile});
    assert.deepEqual(await reviewStore.load('s249-canary'),stored);
    assert.equal(stored.events.length,0);
    await writeFile(path.join(output,'compact-request.json'),JSON.stringify({...request,
      content:[request.content[0],{...request.content[1],data:'[actual PNG bytes delivered]'}]},null,2));
    await writeFile(path.join(output,'unit-query.json'),JSON.stringify({request:{kind:'read_unit',unitId},result:detail},null,2));
    report.promptCharacters={priorFacts:JSON.stringify(saved.pending.observation.facts).length,
      compactFacts:JSON.stringify(payload.facts).length,fullRequest:request.content[0].text.length};
    report.checks.push('Same Native observation: all model geometry/Supply/activation summaries retained; exact full unit read via Host; stale/cross-field requests refused; missing stays missing; delivered result survives SQLite cold read.');
    report.status='passed';report.frames=frames;
  }
  for(let trial=0;!factsOnly&&trial<2;trial++) {
    for(let step=0;step<2;step++) {
      if(continueRemaining && trial===0 && step===0) continue;
      const request=await runtime.observe('s249-canary');
      const payload=JSON.parse(request.content[0].text);
      assert.equal(request.seat,step===0?'player2':'player1');
      assert.equal(payload.assets.privateCanary,`ONLY_${request.seat}`);
      assert(!request.content[0].text.includes(`ONLY_${request.seat==='player1'?'player2':'player1'}`));
      assert.equal(request.content[1].type,'image'); assert(request.content[1].data.length>100);
      const choice=payload.choices.find(x=>step===0
        ?x.action.actionType==='select_casualties' && x.action.casualtyModelIds.includes('player2-raptor-model-1')
        :x.action.actionType==='finish_activation');
      assert(choice,'Actual expected finite successor missing');
      const reply={choice:choice.choice,purpose:step===0?'选择原生允许的伤亡，检查激活交回':'结束当前激活，检查真实后继',
        expectedConsequence:step===0?'移除选定模型后由进攻方继续':'由规则器切换当前行动机会'};
      await writeFile(path.join(output,`trial${trial}-step${step}-request.json`),JSON.stringify({
        ...request,content:[request.content[0],{...request.content[1],data:'[bytes delivered; see paired PNG]'}]},null,2));
      await writeFile(path.join(output,`trial${trial}-step${step}-injected-reply.json`),JSON.stringify(reply,null,2));
      if(trial===0 && step===0) {
        await assert.rejects(runtime.act('s249-canary',request.turnId,{...reply,stateRef:'model-must-not-bind'}),/SEMANTIC_DECISION_ONLY/);
        const failAfterCommit={...port,async apply(c){await port.apply(c);throw new Error('INJECTED_LOST_APPLY_REPLY');}};
        runtime=createActiveSandboxExplorationV1({store:reviewStore,roomPort:failAfterCommit,framePort});
        await assert.rejects(runtime.act('s249-canary',request.turnId,reply),/INJECTED_LOST_APPLY_REPLY/);
        assert.equal((await reviewStore.load('s249-canary')).status,'applying');
        reviewStore.close();roomStore.close();
        reviewStore=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:reviewFile});
        roomStore=createSqliteStarcraftTmgRoomStore({filename:roomFile,encryption});
        room=createStarcraftTmgRoomRuntime({authorityEngine:fixture.authorityEngine,roomStore});
        port=createActiveSandboxRoomPortV1({roomRuntime:room,bindings,sourceRoomIds:[owner.roomId]});
        runtime=createActiveSandboxExplorationV1({store:reviewStore,roomPort:port,framePort});
        const resumed=await runtime.resume('s249-canary');assert.equal(resumed.event.result.idempotentReplay,true);
        assert.equal(resumed.event.result.stateRevision,1);
        report.checks.push('Unknown Apply reply → SQLite close/reopen → original idempotent Apply → successor, no repeated casualties.');
      } else await runtime.act('s249-canary',request.turnId,reply);
      const duplicate=await runtime.act('s249-canary',request.turnId,reply);assert(duplicate.idempotentReplay);
    }
    const after=await port.observe(branches[trial].branchId);await framePort.capture(after);
    const reflected=await runtime.reflect('s249-canary',{
      condition:'工程样例：R3 Combat，防守方已Pass但有未结算伤亡；原骰子保持。',
      lesson:'伤亡选择后交回进攻方结束激活。此记录只证明流程，不能证明选择最优。',
      limitations:'注入回复、两步、无新骰子/反事实收益/胜率结论。正式模型学习待后续。'});
    assert.equal(reflected.candidate.canAffectLiveStrategy,false);
    assert(reflected.candidate.evidence.filter(e=>e.seat!==branches[trial].learnerSeat).every(e=>!e.ownDecision));
  }
  if(!factsOnly){
  const final=await runtime.read('s249-canary');assert.equal(final.status,'complete');
  assert.deepEqual(final.bundlesBySeat,bundlesBySeat);assert.equal(final.events.length,4);
  assert.equal(hash(state),stateBefore);assert.equal(hash(await json(stateFile)),stateBefore);
  report.checks.push('Both learners get seat-private assets, real image bytes and Rules facts; frozen versions, public opponent outcomes only.');
  report.checks.push('Player1 trial → candidate memory → player2 trial → candidate memory; four accepted/replayed actions, no promotion.');
  report.frames=frames;report.candidates=final.candidateMemories;report.events=final.events;
  report.status='passed';
  }
} catch(error) { report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,5)}; }
finally {
  await browser?.close();reviewStore?.close();roomStore?.close();
  await writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify({status:report.status,checks:report.checks,error:report.error,
    output,modelCalls:0,frames:report.frames?.length}));
  process.exitCode=report.status==='passed'?0:1;
}
