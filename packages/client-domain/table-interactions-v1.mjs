// Shared UI copy. Both the control and the read-only projection use this source.
// Only these public keys can be resolved at the model boundary. Never send JSX,
// arbitrary accessibility strings, dynamic unit names or event handlers.
const button = (label, step, effect) => ({label,step,effect,gesture:'press'});
const map = (step, effect, gesture='tap') => ({step,effect,gesture,label:''});
/** @type {Readonly<Record<string, string>>} */
export const formLabels = Object.freeze({
  activeUnitId: '行动单位', targetUnitId: '目标单位', targetPieceId: '目标单位',
  primaryTargetUnitId: '主目标单位', primaryTargetModelId: '主目标模型', spotterModelId: '观察员模型',
  templateCenter: '盖板中心', batchOrderUnitIds: '结算顺序',
  xInches: '横向位置（英寸）', yInches: '纵向位置（英寸）',
  friendlyUnitId: '友方单位（可跳过）',
  leadingModelId: '领队模型', leadingOutcome: '领队结果', modelId: '模型', unitId: '单位',
  paymentCardInstanceIds: '支付卡牌', choice: '能力选项', edgeSide: '进入边',
  broodmotherEffect: '虫母增益效果',
  friendlyDamagePayment: '承受 2 点伤害的友军及移除模型', biomassToSpend: '本次花费的 BM', sacrificePieceId: 'Consume 移除的友方单位', sacrificeModelId: 'Consume 移除的模型',
  entrySegmentId: '进场区段', anchorPieceId: '锚点单位', anchorModelId: '锚点模型',
  parentContactModelId: '接触的父单位模型',
  placements: '模型最终站位', path: '领队路径', targets: '冲锋目标',
  outcome: '冲锋结果', failureProof: '失败依据', kind: '规则依据', tokenDisplacements: '标记落点',
  tokenId: '战场标记', rotationDegrees: '朝向（度）', elevation: '高度层', supportTerrainIds: '支撑地形',
  allocations: '攻击骰分配', dice: '骰子数量', closeRanksMode: '整队',
  decision: '纠错决定', reason: '纠错原因', damageMarker: '更正后的伤害标记',
  casualtyModelIds: '移除模型（按顺序）', casualtySelectionHash: '伤亡方案',
  coordinate: '位置', xMilliInches: '横向位置（英寸）', yMilliInches: '纵向位置（英寸）',
  attackerModelIds: "本批参战模型",
  pointDefenseSourcePieceIds: '点防御来源', pointDefenseRemovedDieIds: '点防御移除骰',
  surgeTargetUnitId: 'Surge 目标', criticalTargetUnitId: 'Critical 目标',
  convertedFailedArmourDieIndices: '用 TOUGH 转为成功的护甲骰',
  convertedFailedHitDieIndices: '用 PRECISION 转为命中的骰',
});
export const statusTitle='战局状态';
export const controls = Object.freeze({
  status:button('战局','review','在'+statusTitle+'核对双方得分。'),
  retryDetails:button('重试读取资料','retryDetails','等双方得分显示后再核对。'),
  actions:button('行动','actions','查看本席的行动列表。'),
  unfilter:button('显示全部行动','actions','清除卡牌筛选。'),
  refresh:button('刷新行动','refresh','等待当前行动列表载入。'),
  revalidate:button('刷新权威并重新校验','revalidate','等回放校验通过后核对当前状态。'),
  expand:button('展开进场方式','deploy','查看可用的进场方式。'),
  deploy:button('设置进场','deploy','选择领队的进场边。'),
  configure:button('设置行动','resolve','展开本次行动的表单。'),
  edit:button('编辑参数','resolve','填写本次行动的参数。'),
  preview:button('预览','resolve','先看预览，尚未执行。'),
  finish:button('结束本单位激活','finish','只预览结束这个单位的激活。'),
  pass:button('本阶段 Pass','pass','预览放弃本阶段其余行动。'),
  decline:button('预览跳过','reaction','只跳过本次反应机会。'),
  submit:button('提交权威 Preview','path','等待裁判校验。'),
  apply:button('确认并应用','preview','等待裁判返回执行结果。'),
  applyFinish:button('确认结束激活','preview','等待本单位激活结束。'),
  applyPass:button('确认本阶段 Pass','preview','等待裁判确认本阶段放弃。'),
  'casualty-preview':button('预览伤亡','damage','核对待移除名单。'),
  'casualty-apply':button('确认伤亡','damage','等待移除结果。'),
  measure:button('测距','measure','退出测距。'),
  los:button('视线 LOS','los','退出视线工具。'),
  pickTarget:button('在战桌上选目标','form','等战桌标出合法目标。'),
  pickPoint:button('在战桌上选位置','form','转到战桌选点。'),
  addDie:button('点棋盘目标加 1 骰','form','为选中的目标加一颗骰。'),
  formPreview:button('预览此行动','form','等待裁判校验，预览不会执行行动。'),
  unit:button('','choose','选择高亮的单位，查看可用行动。'),
  edge:button('','entry','选择高亮的进场边，查看可用区域。'),
  ...Object.fromEntries(Object.entries(formLabels).map(([key,label])=>['field:'+key,{step:'form',label,gesture:'field',effect:''}])),
  field:map('form','先填好高亮的表单项。','field'),
  target:map('form','点战桌上高亮的合法目标，核对表单里的选择。'),
  point:map('form','点战桌上的位置，核对回填的坐标。'),
  landing:map('landing','在金色区域点领队中心，让整个底盘进桌，避开留边和障碍。'),
  drag:map('landing','点金色区域内的落点，或从入口把领队拖到落点。','tap-or-drag'),
  ring:map('landing','点青色圆环中心试放领队，圆环只是建议，合法性看预览。'),
  formation:map('formation','摆好其余模型，检查队形。'),
  path:map('path','按顺序点路径与终点，超距时缩短路径。'),
  damage:map('damage','点金色模型。再点粉色描边可撤回。'),
  measureStart:map('measure','点第一个位置或模型。'),
  measureEnd:map('measure','点第二个位置或模型。两个模型按底盘量。'),
  losStart:map('los','点在场观察模型。'),
  losEnd:map('los','点另一个在场模型，查看可见或受阻结果。'),
});
export const blockers = Object.freeze({
  disabled:'此项暂不可用，请检查行动权和当前提示。',
  missing:'还有必填项，先补齐高亮的内容。',
  invalid:'选项未通过校验，先检查表单。',
  dice:'请先按要求分配攻击骰。',
  unmounted:'当前看不到对应操作，请核对战桌上的面板和提示。',
  unverified:'当前控件名称无法核实，请查看本机操作提示。',
  ambiguous:'同一操作有多个入口，暂时无法定位。',
});
export function publicControl(id, step) {
  if (typeof id !== 'string' || !Object.hasOwn(controls,id)) return null;
  const control=controls[id];
  return control.step===step ? control : null;
}
export function buttonId(label) {
  if(!label)return undefined;
  const matches=Object.keys(controls).filter(id=>controls[id].gesture==='press' && controls[id].label===label);
  return matches.length===1?matches[0]:undefined;
}
export function describeControl({label,gesture,effect}, prefix='') {
  if (gesture==='field') return prefix+(label?'先填写「'+label+'」。':effect);
  return prefix+(label?'点「'+label+'」。':'')+effect;
}
