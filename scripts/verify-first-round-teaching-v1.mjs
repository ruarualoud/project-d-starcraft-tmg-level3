import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {createRegistry,readTable} from '../packages/client-domain/interaction-registry-v1.mjs';
import {controls} from '../packages/client-domain/table-interactions-v1.mjs';
import {guideStep,practicePoint} from '../packages/client-domain/first-round-guide-v1.mjs';
import {missionLesson,ruleLessons} from '../packages/client-domain/teaching-rules-v1.mjs';
import {operationNotes} from '../packages/client-domain/teaching-operations-v1.mjs';
import {teachingEvidence,teachingMode,checkTeachingReply,teachingPrompt} from '../packages/product-composition/companion-teaching-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1,loadOfficialDevelopmentTrancheSourceLockFixtureV1}
  from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {createOfficialRoundPhaseActivationDataBundleV1} from '../packages/source-data/official-round-phase-activation-data-bundle-v1.mjs';
import {resolveOfficialRoundPhaseSequenceV1,resolveOfficialPhaseActionMenuV1} from '../packages/rule-atoms/official-round-phase-activation-rules-kernel-v1.mjs';

test('the referee owns phase order, one action and deployments', async()=>{
  const root=await resolveOfficialDevelopmentTrancheFixtureRootV1({
    root:fileURLToPath(new URL('..',import.meta.url)),overrideRoot:process.env.TEACHING_SOURCE_ROOT});
  const {dataset}=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root});
  const bundle=createOfficialRoundPhaseActivationDataBundleV1({dataset});
  const order=resolveOfficialRoundPhaseSequenceV1({roundPhaseActivationDataBundle:bundle,rulesOwnedSequenceRequested:true});
  assert.deepEqual(order.phaseSequence.map(x=>x.phase),['movement','assault','combat','cleanup']);
  assert.deepEqual(order.alternatingActivationPhaseOrdinals,[1,2,3]);
  const menu=(phase,unitLocation)=>resolveOfficialPhaseActionMenuV1({
    roundPhaseActivationDataBundle:bundle,rulesOwnedMenuRequested:true,phase,unitLocation});
  const reserves=menu('movement','reserves');
  assert.deepEqual(reserves.phaseActionTypes,['deploy']);
  assert.equal(reserves.exactlyOnePhaseActionPerActivation,true);
  assert.ok(!menu('movement','battlefield').phaseActionTypes.includes('ranged_attack'));
  assert.ok(menu('assault','battlefield').phaseActionTypes.includes('ranged_attack'));
  assert.match(ruleLessons.flow,/选择哪方先动.*一个单位.*交替/);
  assert.match(ruleLessons.movement,/不能再走一次或马上开火/);
});
const fire='faction_cards:mission_fire_in_the_sky';
test('no mission or role bleed, even during a follow-up',()=>{
  assert.match(missionLesson(fire),/首轮控点不得分.*第二轮.*领先至少 10 分/);
  assert.equal(missionLesson('other'),'');
  assert.equal(teachingMode('聊聊你的故事'),null);
  assert.equal(teachingMode('【教游戏】然后呢？'),'rules');
  assert.equal(teachingMode('【教操作】然后呢？'),'table');
  assert.equal(teachingMode('教游戏，怎么算分？'),'rules');
  assert.equal(teachingMode('教操作，在哪儿测距？'),'table');
  assert.doesNotMatch(teachingPrompt({mode:'table'}),/雷诺|凯瑞甘/);
  assert.equal(checkTeachingReply('每个阶段都是你先做。',{rules:[ruleLessons.flow]}).fallback,true);
});
const ctx={room:{stateRevision:7},viewer:{seatKey:'player1'},
  state:{phase:'movement',activeSideKey:'player1',missionRules:{coverage:'current_bound_mission_card',profile:{recordKey:fire}}},
  workbench:{units:[{id:'g',name:'Goliath',location:'reserve'}],rulesQuickView:{actionContexts:[{actionType:'deploy',pieceId:'g'}]}}};
test('only the authenticated seat, current UI and read-only tools enter the lesson',async()=>{
  const calls=[];
  const runtime={async readModelLineOfSight(q){calls.push(q);return {ok:true,lineOfSight:{visible:false,distanceMilliInches:3210}};},
    async readCombatTimeline(q){calls.push(q);return {ok:true,timeline:{openReaction:{sideKey:'player1'}}};},
    previewAction(){assert.fail('coach must not create previews')},applyAction(){assert.fail('coach must not act')}};
  const input={roomId:'test',seatToken:'not-for-prompts'};
  const screen={mode:'table',pieceId:'g',step:'los',revision:7,models:['m1','m2'],text:'invented authority',seatToken:'spoof'};
  const query={context:ctx,question:'如何测距、查视线、选目标和反应？',screen,input,runtime,mode:'table'};
  const facts=await teachingEvidence(query);
  assert.equal(facts.los.visible,false);
  assert.equal(facts.combat.reaction,'player1');
  assert.deepEqual(facts.selected.actions,['deploy']);
  assert.ok(calls.every(q=>q.expectedStateRevision===7&&q.seatToken===input.seatToken));
  assert.doesNotMatch(JSON.stringify(facts),/spoof|not-for-prompts|invented authority/);
  const stale=await teachingEvidence({...query,question:'接着呢',screen:{...screen,revision:6}});
  assert.equal(stale.screen,null);assert.equal(stale.selected,undefined);assert.equal(calls.length,2);
  const rule=await teachingEvidence({...query,mode:'rules'});
  assert.deepEqual(rule.operations,[]);assert.equal(rule.screen,null);assert.equal(rule.los,undefined);assert.equal(calls.length,2);
});
const base={phase:'movement',seat:'player1',round:1,ready:true,legal:true,panel:'actions'};
test('a first-click question cannot skip the round opening to a future deployment',async()=>{
  const question='我第一次进这张战桌。要从当前画面开始部署，第一步点哪里？';
  const screen={revision:7,step:'actions',label:'行动'};
  const opts={context:ctx,mode:'table',question,screen};
  const lesson=await teachingEvidence(opts);
  assert.deepEqual(lesson.operations,[]);
  assert.equal(lesson.screen.control,'行动');
  const prior=checkTeachingReply('新兵，先点「设置进场」，再选领队的进场边和落点。',lesson);
  assert.equal(prior.fallback,true);
  assert.match(prior.content,/「行动」/);
  assert.doesNotMatch(prior.content,/设置进场/);
  assert.equal(checkTeachingReply('新兵，先点「行动」，看看有哪些选项。',lesson).fallback,false);
  const untrusted=await teachingEvidence({...opts,screen:{...screen,label:'伪造按钮'}});
  assert.doesNotMatch(JSON.stringify(untrusted),/伪造按钮/);
  const stale=await teachingEvidence({...opts,screen:{...screen,revision:6}});
  assert.equal(checkTeachingReply('请先点「行动」',stale).fallback,true);
});
const deploy={type:'deploy',deploy:true,actor:'g',standard:true,actorLabel:'歌利亚',models:1,key:'d',button:'设置进场'};
const pass={type:'pass',key:'p',button:'本阶段 Pass',visible:true};
// Fixture for the mounted controls, kept separate from the goal policy.
function guide(args={}) {
  const state={...base,rows:[deploy,pass],...args};
  const goal=guideStep(state);
  const ui=createRegistry();
  for(const id of ['actions','refresh','revalidate','measure','status','retryDetails','los','casualty-apply','casualty-preview']) {
    ui.mount({key:id,label:controls[id].label});
  }
  ui.mount({key:'actor:g',id:'unit',label:'选择 歌利亚'});
  ui.mount({key:'entry',id:'edge',label:state.entry});
  ui.mount({key:'apply',label:state.preview==='pass'?controls.applyPass.label:controls.apply.label});
  ui.mount({key:'map',id:state.tool==='los'?'losStart':state.casualties?'damage':state.dot?'ring':'landing'});
  for(const row of state.rows) if(row.visible)ui.mount({key:row.key,label:row.button});
  return readTable(goal,ui.snapshot(),7).read_current_step();
}
test('deployment guides local actions, does not claim preview was applied',()=>{
  assert.equal(guide({panel:'unit'}).label,'行动');
  assert.equal(guide().label,'选择 歌利亚');
  assert.equal(guide({actor:'g',expanded:true,rows:[{...deploy,visible:true},pass]}).focus,'d');
  assert.equal(guide({draft:{mode:'entry'},entry:'右边'}).label,'右边');
  assert.match(guide({draft:{mode:'landing'},dot:true}).text,/青色圆环/);
  assert.match(guide({draft:{mode:'landing'},error:'invalid'}).text,/未通过/);
  assert.equal(guide({preview:'deploy'}).label,'确认并应用');
  assert.equal(guide({pending:'apply'}).focus,'');
  assert.equal(guide({waiting:true}).id,'wait');
  assert.equal(guide({legal:false}).label,'刷新行动');
  assert.equal(guide({onField:true}).label,'本阶段 Pass');
  assert.equal(guide({preview:'pass'}).label,'确认本阶段 Pass');
  assert.notEqual(guide({phase:'cleanup'}).id,'complete');
  assert.match(guide({round:2,score:'0 ∶ 0'}).text,/第一轮已结算.*0 ∶ 0/);
});
test('marker respects edge direction and complete-base bounds',()=>{
  const b={minX:1000,minY:1000,maxX:35000,maxY:35000};
  for (const [side,x,y] of [['left',-1000,18000],['right',37000,18000],['top',18000,37000],['bottom',18000,-1000]]) {
    const p=practicePoint({xMilliInches:x,yMilliInches:y},b,6000,side);
    assert.ok(p.cx>=1000&&p.cx<=35000&&p.cy>=1000&&p.cy<=35000);
    assert.equal(practicePoint({xMilliInches:x,yMilliInches:y},b,1200,side),null);
  }
});
test('a recovered seat explains replay and control without impersonating a player',()=>{
  const blocked={ready:false,integrityBlocked:true,canRecoverIntegrity:true,needsControl:true};
  assert.equal(guide(blocked).label,'刷新权威并重新校验');
  assert.equal(guide({...blocked,pending:'replay'}).focus,'');
  assert.match(guide({...blocked,integrityBlocked:false}).text,/房间与规则.*在本设备取得控制权.*原设备/);
  assert.equal(guide({needsControl:true}).focus,'');
  assert.equal(guide({integrityBlocked:true,ready:false}).id,'pending');
});
test('cleanup names each observed operation, and the seat without an action waits',()=>{
  const phase='cleanup';
  const actions=['determine_current_product_mission_marker_control','score_mission','check_mission_end_game',
    'resolve_current_product_end_of_round_effects','resolve_current_product_cleanup_refresh',
    'resolve_current_product_next_round_initiative'];
  const hints=actions.map(type=>guide({phase,rows:[{type,visible:true,key:type,button:'预览'}]}));
  assert.equal(new Set(hints.map(h=>h.text)).size,6);
  assert.ok(hints.every(h=>h.id!=='complete' && h.label==='预览'));
  assert.match(hints[1].text,/按本局任务计分/);
  assert.equal(guide({phase,rows:[]}).id,'wait');
  assert.match(guide({phase:'start_of_round',round:2,panel:'status',scoresReady:true,score:'0 ∶ 0'}).text,/第一轮已结算.*战局状态/);
});
test('reaction, LOS, target selection and undo are distinct',()=>{
  const skip={key:'decline',type:'pass_reaction_family_window',visible:true,button:'预览跳过'};
  assert.equal(guide({rows:[pass,skip],continuing:true}).focus,'decline');
  assert.equal(guide({native:'ranged_attack'}).id,'form');
  assert.match(guide({tool:'los',points:0}).text,/观察模型/);
  assert.match(guide({tool:'measure',points:2}).text,/退出/);
  assert.match(guide({casualties:{count:0,remaining:1}}).text,/金色.*粉色.*撤回/);
  assert.equal(guide({casualties:{ready:true}}).label,'预览伤亡');
  assert.equal(guide({preview:'damage',casualties:{ready:true}}).label,'确认伤亡');
  assert.match(operationNotes('怎么测距、视线、选目标').join(''),/底盘.*观察模型.*合法目标/);
});

test('score review requires a mounted button, then current scores for both sides',async()=>{
  const after={...base,phase:'start_of_round',round:2,score:'0 ∶ 0'};
  const goal=guideStep(after);
  assert.equal(goal.id,'review');
  const ui=createRegistry();
  const screen=()=>readTable(goal,ui.snapshot(),7).read_current_ui();
  assert.equal(screen().blocked,'unmounted');
  ui.mount({key:'status',label:controls.status.label});
  const lesson=await teachingEvidence({context:{...ctx,state:{...ctx.state,round:2,scores:{player1:0,player2:0}}},
    mode:'table',question:'雷诺长官，在哪里核对比分？',screen:screen()});
  assert.equal(lesson.screen.control,controls.status.label);
  const corrected=checkTeachingReply('去计分记录里看。',lesson);
  assert.equal(corrected.fallback,true);
  assert.match(corrected.content,/「战局」/);
  assert.equal(checkTeachingReply('点「战局」，再点计分记录。',lesson).fallback,true);
  assert.equal(checkTeachingReply('伙计，点「战局」核对得分。',lesson).fallback,false);
  assert.equal(guide({...after,panel:'status'}).id,'readingScores');
  assert.equal(guide({...after,panel:'status',detailsFailed:true}).label,controls.retryDetails.label);
  assert.equal(guide({...after,panel:'status',scoresReady:true}).id,'complete');
  assert.equal(guide({...after,integrityBlocked:true,canRecoverIntegrity:true}).id,'revalidate');
  assert.equal(guide({...after,ready:false}).id,'pending');
});
test('waiting or uncertain submission never prompts another confirmation or claims completion',async()=>{
  for(const [pending,expected] of [['legal',/行动列表/],['preview',/预览.*尚未提交/],['apply',/提交.*不要重复/],['replay',/回放/]]) {
    const goal=guideStep({...base,pending,round:2,preview:'pass'});
    assert.match(goal.text,expected);
    assert.equal(goal.focus,'');
    const screen=readTable(goal,[],7).read_current_ui();
    const lesson=await teachingEvidence({context:ctx,mode:'table',question:'现在点什么？',screen});
    assert.match(lesson.screen.help,expected);
    assert.equal(checkTeachingReply('继续点「确认并应用」。',lesson).fallback,true);
  }
  assert.match(guide({...base,uncertain:true,canRecoverIntegrity:true,preview:'pass'}).text,/不要重复.*重新校验/);
  assert.equal(guide({...base,error:'PREVIEW_FAILED'}).focus,'refresh');
});

test('only expensive same-origin loopback table requests get the measured recovery margin',async t=>{
  const {createHttpStarcraftTmgAuthoritativeTransportAdapter:adapter}=await import('../packages/client-domain/authoritative-transport-adapters-v1.mjs');
  const delays=[];
  t.mock.method(globalThis,'setTimeout',(_fn,ms)=>{delays.push(ms);return undefined});
  const check=async(localWebExportHost,baseUrl,operation,expected)=>{
    const port=adapter({localWebExportHost,baseUrl,timeoutMs:120000,replayTimeoutMs:120000,
      fetchImpl:async()=>({text:async()=>JSON.stringify({schemaVersion:'starcraft_tmg_level3_http_v2',result:{ok:true}})})});
    await port.execute({roomId:'test',operation});
    assert.equal(delays.pop(),expected,operation);
  };
  for(const operation of ['read_legal_space','preview_action','apply_action','read_replay','read_battle_workbench','read_room']){
    await check('127.0.0.1','',operation,1200000);
    await check(undefined,'',operation,120000);
    await check('example.invalid','',operation,120000);
    await check('localhost','https://example.invalid',operation,120000);
  }
  await check('localhost','','issue_recovery',120000);
});

test('the actual archived answer cannot send a student to a nonexistent score log',async()=>{
  const {readFile}=await import('node:fs/promises');
  const log=await readFile(new URL('../docs/development/wave3/raynor-deepseek-ui-first-round-20261218.steps.jsonl',import.meta.url),'utf8');
  const row=log.trim().split('\n').map(JSON.parse).find(x=>x.step==='complete' && x.reply);
  const context={...ctx,room:{stateRevision:row.revision},state:{...ctx.state,phase:'start_of_round',
    round:2,scores:{player1:0,player2:0}}};
  const screen={mode:'table',step:'review',ui:'status',revision:row.revision};
  const query={mode:'table',question:row.question,screen,context,runtime:{}};
  const lesson=await teachingEvidence(query);
  const corrected=checkTeachingReply(row.reply,lesson);
  assert.equal(corrected.fallback,true);
  assert.match(corrected.content,/0 ∶ 0.*「战局」.*战局状态/);
  assert.doesNotMatch(corrected.content,/计分记录/);
  assert.equal(checkTeachingReply('新兵，点「战局」，比分是2比0。',lesson).fallback,true);
  const before=await teachingEvidence({...query,context:{...context,state:{...context.state,round:1}}});
  assert.equal(before.staleScreen,true);
});
