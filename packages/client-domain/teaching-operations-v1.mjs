// Table controls describe local input. Never treat a highlighted button as a verdict.
export const instructions = Object.freeze({
  actions:'点「行动」，等本席可用行动出现。',
  refresh:'点「刷新行动」，等当前行动列表载入。',
  resolve:'先预览高亮的当前步骤，查看结果再决定是否确认。',
  choose:'先在「行动」中选一个要激活的单位。点选本身不消耗动作。',
  entry:'在「选择进场入口」点可用的桌边，或点地图上的金色边段。',
  deploy:'点「设置进场」查看入口。先选领队的进场边，再选落点。',
  landing:'在金色区域点领队中心，让整块底盘进桌。避开橙色留边与障碍，等预览结果。',
  formation:'逐个摆放其余模型，组成合法队形后提交预览。',
  path:'按顺序点路径与终点，摆好其余模型后预览。超距请缩短路径。',
  measure:'点「测距」，再点两个位置或模型。两个模型按底盘量。再次点「测距」退出。',
  los:'点「视线 LOS」，先点在场观察模型，再点另一个目标模型，读可见或受阻结果。再次点工具退出。',
  target:'在射击表单选合法武器，用「在战桌上选目标」点高亮的合法目标，再预览并确认。',
  reaction:'轮到你反应时，从结算时间线查看本次反应。在「行动」选可用效果，按表单选支付卡和目标再预览。放弃这次机会可预览跳过，再确认。',
  damage:'等守方分伤时，点金色模型。再点粉色描边可撤回。选够后点「预览伤亡」，核对后点「确认伤亡」。',
  preview:'预览不会落子。检查动作、落点和代价，确认无误再点「确认并应用」。',
  finish:'点「结束本单位激活」预览，再点「确认结束激活」。',
  pass:'如决定放弃本阶段其余行动，点「本阶段 Pass」预览，再点「确认本阶段 Pass」。',
  wait:'当前等对方。等行动权或反应窗口交到你这边再操作。',
  pending:'等待裁判返回，暂时不要重复点。',
  revalidate:'战桌只读。点「刷新权威并重新校验」，等回放验证通过，核对当前状态再操作。',
  control:'另一设备持有控制权。确认要从本设备继续时，打开「房间与规则」点「在本设备取得控制权」。原设备会失去操作权。成功后回「战桌」，重新打开「教操作」。',
  retry:'本次操作没通过。先看界面错误提示，改正后重新预览。',
  complete:'核对第一轮结算后的比分，回看计分记录。第一轮教学到此结束。',
});
// Only fixed control names may cross the chat boundary. Unit and edge names
// remain in the local highlight, never interpolated into model instructions.
const buttons = {
  revalidate:['刷新权威并重新校验'],
  actions:['行动','显示全部行动'], refresh:['刷新行动'],
  resolve:['预览','设置行动','编辑参数'], deploy:['展开进场方式','设置进场'],
  preview:['确认并应用','确认结束激活','确认本阶段 Pass'],
  pass:['本阶段 Pass'], finish:['结束本单位激活'], reaction:['预览跳过'],
  path:['提交权威 Preview'], damage:['预览伤亡','确认伤亡'],
};

export function currentControl(step,label) {
  if (!Object.hasOwn(buttons,step)) return null;
  return buttons[step].includes(label) ? label : null;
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
