import {statusTitle,buttonId,controls,describeControl,publicControl} from './table-interactions-v1.mjs';

// General questions can cover a whole tool. Specific next steps always come
// from the live surface. Do not maintain a second set of button labels here.
const describe=(...keys)=>keys.map(k=>describeControl(controls[k])).join('');
const tool=id=>'点「'+controls[id].label+'」。'+describe(id+'Start',id+'End',id);
export const instructions = Object.freeze({
  actions:describe('actions'), refresh:describe('refresh'), resolve:describe('preview'),
  choose:describe('unit'),entry:describe('edge'),deploy:describe('deploy'),
  landing:describe('landing'), formation:describe('formation'), path:describe('path'),
  measure:tool('measure'),
  los:tool('los'),
  target:describe('pickTarget','target'), form:describe('field'),
  reaction:'轮到你反应时，选择可用效果，按表单选支付卡和目标。如放弃本次机会，'+describe('decline'),
  damage:describe('damage','casualty-preview','casualty-apply'),
  preview:'核对预览，确认无误再'+describe('apply'),
  finish:describe('finish','applyFinish'), pass:describe('pass','applyPass'),
  revalidate:describe('revalidate'),
  wait:'当前等对方。等行动权或反应窗口交到你这边再操作。',
  pending:'等待裁判返回，暂时不要重复点。',
  loading:'正在读取本席行动列表。等高亮出现后再操作。',
  previewing:'正在校验预览，尚未提交。等预览出现后再核对。',
  submitting:'正在提交本次行动。不要重复确认，等裁判返回结果。',
  verifying:'正在核对回放。等校验通过后再继续，不要重新提交。',
  uncertain:'上次提交结果还不确定。不要重复提交，等连接恢复后先校验战局。',
  readingScores:'正在读取双方得分，先等战局资料载入。',
  control:'另一设备持有控制权。确认要从本设备继续时，打开「房间与规则」点「在本设备取得控制权」。原设备会失去操作权。成功后回「战桌」，重新打开「教操作」。',
  retry:'本次操作没通过。先看界面错误提示，改正后重新预览。',
  review:describe('status'), retryDetails:describe('retryDetails'),
  complete:'对照'+statusTitle+'里双方的得分，确认第一轮的结果。到这里就完成了第一轮练习。',
});

// Legacy clients may send a label. Only exact matches to a public UI
// definition are allowed, and the step must match.
export function currentControl(step,screen) {
  return publicControl(screen.ui ?? buttonId(screen.label),step);
}

export function immediateQuestion(text) {
  return /第[一1]步|下一步|接下来|然后呢|(?:现在|眼前).{0,9}点|当前画面|点哪|点什么|点这里|卡在这/.test(text);
}

export function operationNotes(question) {
  const topics=[];
  if (/部署|进场/.test(question)) topics.push('deploy','entry','landing','preview');
  if (/测距|量距|底盘/.test(question)) topics.push('measure');
  if (/LOS|视线|遮挡/i.test(question)) topics.push('los');
  if (/射击|开火|选目标|武器/.test(question)) topics.push('target');
  if (/反应|出牌|打卡/.test(question)) topics.push('reaction');
  if (/分伤|伤亡|伤害/.test(question)) topics.push('damage');
  return topics.map(key=>instructions[key]);
}

export function isTableQuestion(question) {
  // An explicit rules selection wins even if the example mentions UI gestures.
  if (/^(?:【教游戏】|教游戏)/u.test(question)) return false;
  return /^(?:【教操作】|教操作)|教我.{0,8}(怎么点|操作战桌)|战桌.{0,12}(点哪里|怎么操作)/u.test(question);
}
