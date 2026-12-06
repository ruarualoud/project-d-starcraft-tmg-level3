# Ticket 24 / Slice 254-R8-16 — Daybreak v4 候选检查点

2026-09-29。只处理 Daybreak 东南坡道与冻结的 Standard 官方部署；未刷新来源、未调用 Provider、未登记新地图版本、未修改既有 Room。

## 候选与实际结果

- v3 的 `semantic:ramp_pse2_north` 在 36 个有界落脚尝试中 0 次 Rules Apply；通道局部宽约 1.25in，低于探针的 32mm 底盘直径，且斜向连接线穿过 `pad_center_east`。
- 未登记的 [v4 候选](../content/competitive-map-semantic-geometry/r8-maps/daybreak-semantic-geometry-candidate-v4.mjs) 局部收回中央高台崖线、重设东南坡道连接线，同时延长已绑定的坡道图层矩形。候选文件名不匹配自动最高版本选择，旧 v3 仍是正式登记版本。
- 定向 Rules 认证→待决→枚举→实例化→Apply 成功，落点 `(41.911in, 4.410in, high)`，实际使用 `semantic:ramp_pse2_north`；此前 5 个落点被东南高台崖缘拒绝，未掩盖。当时报告 hash `4f72938b…a556fb`，但旧探针同名输出随后被西南探针覆盖，原 JSON 不再在磁盘；证据留存缺口和当前房间阻塞见[差异检查点](ticket-24-slice-254r8-16-daybreak-v4-room-discrepancy-2026-09-29.md)。候选 binding `81e3cfd4…da20a`、overlay `d1c45aef…82842`。此探针证明一个底盘的一条合法通路，不证明任意单位速度可在一激活内完成全程。
- 同一候选对冻结官方 Standard 部署 GAUNTLET／PROVING GROUNDS／ACROPOLIS／BREACH／TYPHOON 全部 `semantic_geometry_certified`，5/5；双方可入场、每个目标至少一个现行底盘可达、双方存在连通底盘均为 true。证据 [candidate audit](../build/ticket-24-slice-254r8-14-semantic-task-coverage-v1/daybreak-candidate-retest.json)，报表 hash `5b2a1851…12e67`。

## 未收口边界

这不是 Daybreak 正式准出。仍需 v4 的持久 Room／Rules 回放、Web/App 美术与规则轮廓同版截图、人眼审查（特别是坡道与中央高台新崖线）、正式版本登记及对旧房冻结的证明。当前正式 15 张有冻结同规模官方任务的地图仍为 **53/75**，另 5 张 Grand 缺相同规模冻结官方任务卡；不能把候选 5/5 算进正式分子。0 训练真值。

`harnessLoopUsed: true`; `targetGames: [starcraft-tmg]`; `promptPackRoutes: []`; `harnessToolsCalled: [frozen official source, semantic compiler, Rules special-terrain certify/openPending/enumerate/instantiate/apply, five deployment freeze audits]`; `uiTraceEvidence: none for v4`; `agentDecisionEvidence: none`; `memoryTraceEvidence: none`; `trainingTraceCandidates: none`; `rollbackOrDemotionRules: any v4 art/rules misalignment or Room/Replay failure keeps v3 registered and v4 quarantined`; `userVisibleChecks: one southeast climb Apply and five frozen deployment geometry audits; persistent Room and visual acceptance pending`.
