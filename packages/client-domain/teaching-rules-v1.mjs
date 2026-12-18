// Shared by the room tutor and the table. Only the room can establish legality.
// Sources are pinned in official-round-phase-activation-data-bundle-v1,
// official-phase-initiative-executor-v1 and the current room's mission profile.
export const phases = Object.freeze({
  start_of_round: '回合开始', movement: '移动', assault: '突击',
  combat: '战斗', cleanup: '计分与清理', scoring: '计分与清理', end_of_round: '回合结束',
});
export const ruleLessons = Object.freeze({
  flow: '先处理回合开始，再依次进行移动、突击、战斗、计分与清理。前三个行动阶段由先手标记持有者选择哪方先动，双方通常每次激活一个单位，交替进行。',
  start_of_round: '先处理任务的回合开始效果。进入移动阶段、确定谁先动后，才能从预备队部署。',
  movement: '一次普通激活只做一个常规动作。预备队可以部署，部署已用掉这次动作，不能再走一次或马上开火。在场单位可按条件移动、脱离或坚守。',
  assault: '突击阶段才可正常射击，也可按条件冲锋、奔跑或坚守。每次激活选一个常规动作。测距和检查视线都不会开火。',
  combat: '战斗阶段处理可用的近战攻击。按当前合法目标分配攻击，不能把这个阶段当作另一次普通射击。',
  scoring: '先判控制，再按本局任务计分、检查胜负并清理。进入计分阶段不代表已经记分，以裁判结算后的比分为准。',
  reaction: '先看反应时机、轮到哪一方、要求的支付与合法目标。跳过只放弃本次反应，和本阶段 Pass 不同。',
  damage: '普通射击按武器批处理命中、护甲、规避和伤害。裁判计算结果，出现反应、调整骰子或分伤选择时由对应玩家决定。需要指定伤亡时由守方选择合法模型。',
  measure: '两个模型按底盘间距测量。射程和视线是不同条件，还要由规则预览检查武器、目标和其他限制。',
  pass: '结束本单位激活只收尾这个单位。本阶段 Pass 会放弃本阶段的行动机会，先核对还有没有想动的单位。',
});
export function missionLesson(key) {
  return key === 'faction_cards:mission_fire_in_the_sky'
    ? 'Fire in the Sky 最多五轮。每轮摧毁敌方多少补给就得多少分。首轮控点不得分，从第二轮起，控制的中立或对方颜色目标按破坏等级得分。领先至少 10 分立即结束。'
    : '';
}
export function lessonTopic(text, phase) {
  if (/伤亡|伤害|命中|护甲|结算到底/.test(text)) return 'damage';
  if (/反应|出牌|打卡/.test(text)) return 'reaction';
  if (/测距|视线|LOS/i.test(text)) return 'measure';
  if (/部署|再走|预备/.test(text)) return 'movement';
  if (/结束激活|pass/i.test(text)) return 'pass';
  if (/一轮|轮流|交替|先手|阶段顺序|怎么[玩赢]|全动/.test(text)) return 'flow';
  if (/射击|开火|冲锋/.test(text)) return 'assault';
  if (/计分|得分|胜利/.test(text)||phase==='cleanup') return 'scoring';
  return Object.hasOwn(ruleLessons,phase) ? phase : 'flow';
}
