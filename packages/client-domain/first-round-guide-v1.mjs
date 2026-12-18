import { instructions } from './teaching-operations-v1.mjs';
import { ruleLessons, lessonTopic } from './teaching-rules-v1.mjs';

const cleanupSteps = {
  determine_current_product_mission_marker_control:'先判定各任务标记的控制方，暂时还没计分。',
  score_mission:'按本局任务计分，核对双方分数的变化。',
  check_mission_end_game:'计分后检查是否达成胜利条件。',
  resolve_current_product_end_of_round_effects:'处理回合结束时的效果。',
  resolve_current_product_cleanup_refresh:'清理本轮状态，刷新下一轮资源。',
  resolve_current_product_next_round_initiative:'确定下一轮先手。确认后看轮数和比分。',
};

// Recompute from the same render as the controls. There is deliberately no
// "advance" button and no second record of what a player has done.
export function guideStep(s) {
  const { phase, rows = [], seat } = s;
  const step = (id, text, focus = '', label = '', rule = '') => ({
    id, text: label ? text + '「' + label + '」。' : text, focus, label,
    rule: rule || ruleLessons[lessonTopic('',phase)],
  });
  if (s.round > 1 || s.terminal) return step('complete',
    '第一轮已结算。' + (s.score || '') + (s.panel==='status'?'在「战局状态」核对双方得分。':'打开「战局」核对得分。'), '', '',ruleLessons.scoring);
  if (s.pending) return step('pending', instructions.pending);
  if (s.integrityBlocked && s.canRecoverIntegrity) return step('revalidate',
    '战桌当前只读，先点','revalidate','刷新权威并重新校验');
  if (s.needsControl) return step('control', instructions.control);
  if (s.integrityBlocked) return step('pending','回放尚未验证。等连接恢复，重新校验前不要提交。');
  if (!s.ready) return step('pending','战桌还未就绪，请等本席同步。');
  if (s.waiting) return step('wait',instructions.wait);
  if (phase==='cleanup' && s.legal && rows.length===0 && !s.filtered && !s.casualties && !s.preview) {
    return step('wait','当前等对方或裁判完成本次结算。本席没有可执行的步骤，不用重复刷新。');
  }
  if (s.casualties) {
    if (s.preview) return step('damage','核对移除名单后点','casualty-apply','确认伤亡',ruleLessons.damage);
    return s.casualties.ready
      ? step('damage','选够了，先点','casualty-preview','预览伤亡',ruleLessons.damage)
      : step('damage','已选 '+s.casualties.count+' 个，还需 '+s.casualties.remaining+' 个。'+instructions.damage,'','',ruleLessons.damage);
  }
  if (s.tool) {
    const help=s.tool==='measure'
      ? ['点第一个位置或模型。','点第二个位置或模型。','读底盘间距或两点距离，再点「测距」退出。']
      : ['点在场观察模型。','点另一个在场模型。','读取视线结果，再点「视线 LOS」退出。'];
    return step(s.tool,help[Math.min(2,s.points)],s.points>=2?s.tool:'','',ruleLessons.measure);
  }
  if (s.panel!=='actions') return step('actions','打开右侧的','actions','行动');
  if (s.preview) {
    const pass=s.preview==='pass', finish=s.preview==='finish_activation';
    return step('preview',pass?'这会放弃本阶段剩余行动。确定后点':finish?'只结束这一队的激活。核对后点':
      '现在只是预览。核对动作、位置与代价，符合你的选择再点','apply',
      pass?'确认本阶段 Pass':finish?'确认结束激活':'确认并应用',pass||finish?ruleLessons.pass:'');
  }
  if (!s.legal) return step('refresh','等待行动列表。若没有自动加载，点','refresh','刷新行动');
  if (s.filtered) return step('actions','先清除卡牌筛选，点','unfilter','显示全部行动');
  if (s.draft) {
    if (s.draft.mode==='entry' && s.entry) return step('entry','在进场入口中选择','entry',s.entry);
    if (s.draft.mode==='landing') return step('landing',(s.error?'落点未通过。换个位置，或换一个入口。':'')+
      (s.dot?'试点地图上的青色圆环中心，等待预览。圆环只是建议，合法性看预览。':instructions.landing));
    if(s.draft.ready) return step('path','检查路径和队形，点','submit','提交权威 Preview');
    return step(s.draft.mode==='placements'?'formation':'path',
      s.draft.mode==='placements'?instructions.formation:instructions.path);
  }
  if (s.native) {
    if(s.native==='ranged_attack') return step('target',instructions.target,'','',ruleLessons.assault);
    if(s.native.includes('reaction')) return step('reaction',instructions.reaction,'','',ruleLessons.reaction);
    return step('resolve','按已展开的行动表单选择高亮选项，填齐后点「预览此行动」。');
  }
  const by = type=>rows.find(r=>r.type===type);
  const chosen = rows.find(r=>r.type==='choose_first_actor' && r.first===seat) || by('choose_first_actor');
  const deploy = rows.filter(r=>r.deploy && r.actor && r.standard)
    .sort((a,b)=>a.models-b.models)[0];
  const pass = by('pass');
  const finish = by('finish_activation');
  const hold = by('hold');
  const finishAfterAction = rows.find(r=>r.type==='finish_activation' && r.after);
  const decline = by('pass_reaction_family_window');
  let row;
  if (s.continuing) {
    row = decline || by('finish_ranged_attack_sequence') || rows.find(r=>r.visible);
  } else if (chosen) row=chosen;
  else if (finishAfterAction) row=finishAfterAction;
  else if (s.actor) {
    const own=rows.filter(r=>r.actor===s.actor);
    row=own.find(r=>r.deploy && r.standard) || own.find(r=>r.type==='hold') ||
      own.find(r=>r.type==='finish_activation') || own.find(r=>r.visible);
  } else if (phase==='movement' && deploy && (!s.onField || !pass)) row=deploy;
  else if (phase==='assault' && hold) row=hold;
  row ??= rows.find(r=>r.visible && /^(resolve_mission|score_|resolve_scoring|end_round|advance_|start_round|cleanup)/.test(r.type))
    || pass || finish || hold || rows.find(r=>r.visible) || rows.find(r=>r.actor);
  if (!row) return step('refresh','暂未找到可操作项，检查行动权或点','refresh','刷新行动');
  if (!row.visible && row.actor) return step('choose',row.deploy?'先从预备队选一个编队，点':'练习激活一个单位，点',
    'actor:'+row.actor,'选择 '+row.actorLabel);
  if (!row.visible) return step('refresh',instructions.refresh,'refresh');
  if (row.deploy && !s.expanded) return step('deploy','点','expand','展开进场方式');
  if (row===decline) return step('reaction',instructions.reaction+' 本次练习如不出牌，点',row.key,row.button,ruleLessons.reaction);
  if (row===pass) return step('pass','练习路线可以到此收手。若还想行动，先选单位。若要放弃本阶段其余行动，点',row.key,row.button,ruleLessons.pass);
  if (row===finish) return step('finish','本单位行动收尾，点',row.key,row.button,ruleLessons.pass);
  const why = row===chosen ? '先手标记持有者选哪边先动。练习时可让本席先动。'
    : row.deploy ? '选普通部署。' : row.type==='hold' ? '这次练习坚守，保留当前位置。'
    : phase==='start_of_round' ? '先处理回合开始的任务效果。'
    : phase==='cleanup' ? cleanupSteps[row.type] || '按顺序结算本轮任务。' : '只预览当前可用步骤。';
  return step(row.deploy?'deploy':'resolve', why+'在高亮项点',row.key,row.button);
}

// A visible practice marker, never used as action input by the coach.
export function practicePoint(origin,bounds,limit,side) {
  if (!origin || !bounds || !(limit>0)) return null;
  const {minX,maxX,minY,maxY}=bounds;
  const x=origin.xMilliInches,y=origin.yMilliInches;
  const inset=Math.round(limit*0.72);
  const cx=Math.max(minX,Math.min(maxX,x+(side==='left'?inset:side==='right'?-inset:0)));
  const cy=Math.max(minY,Math.min(maxY,y+(side==='bottom'?inset:side==='top'?-inset:0)));
  return Math.hypot(cx-x,cy-y)<=limit ? {cx,cy} : null;
}
