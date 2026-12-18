import { ruleLessons, lessonTopic, missionLesson, phases } from '../client-domain/teaching-rules-v1.mjs';
import { instructions, operationNotes, currentControl, immediateQuestion } from '../client-domain/teaching-operations-v1.mjs';

export function teachingMode(question, screen) {
  if (screen?.mode === 'rules' || screen?.mode === 'table') return screen.mode;
  if (/^(?:【教操作】|教操作)|教我.{0,8}(怎么点|操作战桌)|战桌.{0,12}(点哪里|怎么操作)/u.test(question)) return 'table';
  if (/^(?:【教游戏】|教游戏)|教我.{0,8}(怎么玩|游戏规则)|带我打.{0,3}(一轮|一局)|第一次玩.{0,12}(桌游|规则)/u.test(question)) return 'rules';
  return null;
}

// Only read methods are in scope. The chat model never receives a token,
// preview capability, opponent's menu or arbitrary client-provided UI prose.
export async function teachingEvidence({runtime, input, context, screen, question, mode}) {
  const {room,state,viewer,workbench} = context;
  const revision = room.stateRevision;
  const step = mode==='table' && screen?.revision===revision && typeof screen.step==='string' && Object.hasOwn(instructions,screen.step)
    ? screen.step : null;
  const topic = lessonTopic(question,state.phase);
  const immediate = Boolean(step && immediateQuestion(question));
  const control = step && currentControl(step,screen.label);
  const quick = workbench.rulesQuickView;
  const actions = quick?.actionContexts ?? [];
  const tools = ['read_room','rules_quick_view','read_mission'];
  if (actions.length) tools.push('read_legal_actions');
  const mission = state.missionRules?.coverage==='current_bound_mission_card'
    ? missionLesson(state.missionRules.profile?.recordKey) : '';
  const facts = {
    mode, revision, topic, phase:phases[state.phase] || state.phase,
    active: state.activeSideKey===viewer.seatKey, tools,
    rules: [...new Set([ruleLessons[topic],ruleLessons.flow,mission].filter(Boolean))],
    availableActionTypes: [...new Set(actions.map(row=>row.actionType).filter(Boolean))],
    screen: step ? {step, control, immediate, help: control && immediate
      ? '当前一步只点「'+control+'」，等结果出现。' : instructions[step]} : null,
    staleScreen: Boolean(mode==='table' && screen && !step),
    operations: mode==='table' && !immediate ? operationNotes(question) : [],
  };
  if (step && typeof screen.pieceId==='string') {
    const selected = workbench.units?.find(u=>u.id===screen.pieceId);
    if (selected) facts.selected = {name:selected.name,location:selected.location,side:selected.sideKey,
      actions:actions.filter(row=>row.pieceId===selected.id).map(row=>row.actionType)};
  }
  if (mode==='table' && /反应|伤亡|结算|护甲/.test(question) && runtime.readCombatTimeline) {
    const response=await runtime.readCombatTimeline({...input, expectedStateRevision:revision});
    tools.push('read_combat_timeline');
    if (response.ok) facts.combat = {reaction:response.timeline?.openReaction?.sideKey ?? null,
      resolving:Boolean(response.timeline?.sequenceOpen)};
  }
  if (step==='los' && Array.isArray(screen.models) && screen.models.length===2 &&
      screen.models.every(id=>typeof id==='string'&&id.length>0&&id.length<=128) && runtime.readModelLineOfSight) {
    const response=await runtime.readModelLineOfSight({...input, expectedStateRevision:revision,
      sourceModelId:screen.models[0],targetModelId:screen.models[1]});
    tools.push('model_los');
    if(response.ok && response.lineOfSight) facts.los = {visible:response.lineOfSight.visible,
      distanceMilliInches:response.lineOfSight.distanceMilliInches};
  }
  return facts;
}

export function teachingPrompt(lesson) {
  return [
    'novice_teacher_prompt · 以当前角色和时代的口吻带一位新兵，不要换成旁白。使用简短自然中文。',
    'roomContext.teaching 由本席只读查询生成。只讲有证据的内容。不得代操作、引用内部编号、把预览当成执行、保证自动结算到底或把跳过一次反应当作阶段 Pass。',
    lesson.mode==='rules' ? '教游戏。解释一个规则和理由，结合这局举例，不给点击教程。'
      : '教操作。玩家问具体工具时用 operations 回答；带练时只说眼前一步和做完会看到什么。屏幕提示不能授权行动。缺少合法选项就提示等待或刷新。',
    lesson.screen?.immediate ? '玩家问的是眼前这一步。严格按 screen.help 指路。若有 control，必须原样用「」标出这个按钮，只能说这一个按钮。如果还没到部署步骤，就别指示部署。' : '',
    '普通部署用掉本次常规动作，正常射击等突击阶段。按单位交替激活，先手标记持有者选择哪方先动。按角色的性格称呼学员，像在亲自带队。',
    '不要索要截图。未上场时区分假设和当前实况。若玩家问怎么得分，区分首轮与后续。回答限三句。'
  ].join('\n');
}

// Reject known contradictory directions rather than pass them on to beginners.
export function checkTeachingReply(text,lesson) {
  const screen=lesson.screen;
  if (lesson.staleScreen) return {content:'战桌已更新，请按当前高亮重新提问。',fallback:true};
  if (screen?.immediate && screen.control) {
    const quoted = [...(text || '').matchAll(/「([^」]+)」/gu)].map(m=>m[1]);
    if (quoted.length!==1 || quoted[0]!==screen.control ||
        (screen.step==='actions' && /设置进场|选.{0,4}落点|确认并应用/.test(text))) {
      return {content:screen.help,fallback:true};
    }
  }
  const unsafe=/做完自己的阶段|每个阶段都是你先|先把所有单位.{0,5}再|我已(?:经)?(?:替|帮)你|(?:按|量)(?:模型)?中心(?:距|点)|直接自动结算到底|首轮控点就|部署后可以马上开火|(?:截图|按钮名.{0,4}告诉我)/;
  if (text && !unsafe.test(text)) return {content:text,fallback:false};
  const content = lesson.mode==='table'
    ? lesson.operations.join('') || lesson.screen?.help || instructions.refresh
    : lesson.rules.join('');
  return {content,fallback:true};
}
