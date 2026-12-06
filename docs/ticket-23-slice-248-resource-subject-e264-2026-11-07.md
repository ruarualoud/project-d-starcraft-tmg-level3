# T23/S248 E264：费用断言的后置主语误拦

当前状态：源修复、真实错误输入与实际HTTP产品恢复均已通过；三场原房同版续行，真实落地结果待观察。

## 原因与范围

固定敌军组r77，作者三次明确写Roachling Infestation花2 BM，同时保留Hydralisk的0-BM Wild Mutation。选中动作审核器仅向前寻找主语，把另一个技能的0 BM错归当前技能，生成High并导致三轮空转。问题来自审核器归属，不是原生支付计算，也不是模型拒绝改正当前技能费用。

## 修改与消费端

`packages/online-agent-session/live-flash-decision-port-v1.mjs`的`resourceClaimTargetsSelected`在数值成本紧邻后置技能名时优先绑定该名称；当前菜单之外的明确英文名称不再冒作所选动作。它只确定断言归属，不认证其他技能费用或可用性。不能可靠归属的命名句不构造所选动作费用反证。当前动作的明确免费陈述仍拒绝。

该函数由`inspectStarcraftTmgSelectedActionResourceClaimsV1`共享，Planner、Action初次及纠错使用同源；来源卡横置检查未改。Planner/Action本地规范化版本各递增，已有保存答经既有本地重验机制重新消费；不改原文、候选、旧纠错和费用。不增加模型纠错轮数，不改策略prompt。

## 本次最小证据

- `build/slice248-resource-subject-e264-Mp4Qwu/red-result.json`：当前付费原答在旧检查器真实复现误拒绝。
- 同目录`green-claims.json`：真实原答与14个同类正反例一次通过，0模型、0Native；原本正确的后置主语通过，所选技能明确免费仍拒绝。未重跑历史已过费用套件。
- `product-gate.mjs`：只在同名末级隔离目录复制原r77，实际HTTP drive；要求保存答消费、原生r78、后继发送暂停门、费用/原答保留和源文件不变。保存答已完成并产生隔离Native r78。随后本地HTTP ECONNRESET，冷读保存成功前缀；仅续未过后继门一次通过，未重做r78。完整分段见`result-qualified.json`；14个正反例不重跑。0模型，原选择/三次失败/原文/费用保留。

2026-11-07 01:33Z 三原房DS195、K3 38、known77同版续行，wrapper50934/50935/50936；实际driver读matrix各battle-run。网络/PDF/Daybreak监控50937/50938/50939。K3 r38另为303秒原生Action超时，保留原Planner和未知费用，只预留同revision一次恢复，不反复重试；matrix/network-recoveries.json。E252剩余许可仍待；Daybreak仅用新r13。T27/S2725/6、P0–P6 3/7、T23/S24833/36、终局0/5，剩余272/248/249/250。


## 原房真实结果

`live-saved-output-result.json`：原房r77→78已经真实执行Roachling Infestation，回执及replay一致；原4条请求和3次纠错不变，0次新增模型请求。原选择未变，未手改模型原文。截图0535-r078已目视；后续已进r79。三场最新DS第3回合Assault r197、K3第1回合Assault r39、known第2回合Movement r79。
