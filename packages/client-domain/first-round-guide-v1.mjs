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
  const step = (id, text='', focus='', rule='') => ({
    id, text, focus,
    rule: rule || ruleLessons[lessonTopic('',phase)],
  });
  if (s.pending) {
    const id=({legal:'loading',preview:'previewing',apply:'submitting',replay:'verifying'})[s.pending] || 'pending';
    return step(id,instructions[id]);
  }
  if (s.uncertain && !s.needsControl) return s.canRecoverIntegrity
    ? step('revalidate','上次提交结果不确定。不要重复确认，先','revalidate')
    : step('uncertain',instructions.uncertain);
  if (s.integrityBlocked && s.canRecoverIntegrity) return step('revalidate',
    '战桌当前只读。','revalidate');
  if (s.needsControl) return step('control', instructions.control);
  if (s.integrityBlocked) return step('pending','回放尚未验证。等连接恢复，重新校验前不要提交。');
  if (!s.ready) return step('pending','战桌还未就绪，请等本席同步。');
  if (s.round > 1 || s.terminal) {
    const summary='第一轮已结算。'+(s.score || '');
    if (s.panel!=='status') return step('review',summary,'status',ruleLessons.scoring);
    if (s.detailsFailed) return step('retryDetails','本次未读到比分。','retryDetails',ruleLessons.scoring);
    if (!s.scoresReady) return step('readingScores',instructions.readingScores,'',ruleLessons.scoring);
    return step('complete',summary+instructions.complete,'',ruleLessons.scoring);
  }
  if (s.tool) return step(s.tool, s.points>=2?'读完结果后，':'',s.points>=2?s.tool:'map',ruleLessons.measure);
  if (s.waiting) return step('wait',instructions.wait);
  if (phase==='cleanup' && s.legal && rows.length===0 && !s.filtered && !s.casualties && !s.preview) {
    return step('wait','当前等对方或裁判完成本次结算。本席没有可执行的步骤，不用重复刷新。');
  }
  if (s.casualties) {
    if (s.preview) return step('damage','核对移除名单。','casualty-apply',ruleLessons.damage);
    return s.casualties.ready
      ? step('damage','数量已足够。','casualty-preview',ruleLessons.damage)
      : step('damage','已选 '+s.casualties.count+' 个，还需 '+s.casualties.remaining+' 个。','map',ruleLessons.damage);
  }
  if (s.panel!=='actions') return step('actions','','actions');
  if (s.preview) {
    const pass=s.preview==='pass', finish=s.preview==='finish_activation';
    return step('preview',pass?'这会放弃本阶段剩余行动。确定后再':finish?'只结束这一队的激活。核对后再':
      '现在只是预览。核对动作、位置与代价，符合你的选择再','apply',pass||finish?ruleLessons.pass:'');
  }
  if (s.error && !s.draft && !s.native) return step('refresh','操作未通过。先核对本席可用行动，','refresh');
  if (!s.legal) return step('refresh','等待行动列表。若没有自动加载，','refresh');
  if (s.filtered) return step('actions','先清除卡牌筛选。','unfilter');
  if (s.draft) {
    if (s.draft.mode==='entry') return step('entry','','entry');
    if (s.draft.mode==='landing') return step('landing',s.error?'落点未通过。换个位置，或换一个入口。':'','map');
    if (s.draft.ready) return step('path','检查路径和队形。','submit');
    return step(s.draft.mode==='placements' || typeof s.draft.mode==='object'?'formation':'path','','map');
  }
  if (s.native) return step('form','','form',s.native.includes('reaction')?ruleLessons.reaction:
    s.native==='ranged_attack'?ruleLessons.assault:'');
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
  if (!row) return step('refresh','暂未找到可操作项，检查行动权。','refresh');
  if (!row.visible && row.actor) return step('choose',row.deploy?'先从预备队选一个编队。':'练习激活一个单位。','actor:'+row.actor);
  if (!row.visible) return step('refresh','','refresh');
  if (row.deploy && !s.expanded) return step('deploy','','expand');
  if (row===decline) return step('reaction','本次练习如不出牌，',row.key,ruleLessons.reaction);
  if (row===pass) return step('pass','若还想行动，先选单位。若放弃本阶段其余行动，',row.key,ruleLessons.pass);
  if (row===finish) return step('finish','本单位行动收尾。',row.key,ruleLessons.pass);
  const why = row===chosen ? '先手标记持有者选哪边先动。练习时可让本席先动。'
    : row.deploy ? '选普通部署。' : row.type==='hold' ? '这次练习坚守，保留当前位置。'
    : phase==='start_of_round' ? '先处理回合开始的任务效果。'
    : phase==='cleanup' ? cleanupSteps[row.type] || '按顺序结算本轮任务。' : '只预览当前可用步骤。';
  return step(row.deploy?'deploy':'resolve', why,row.key);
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
