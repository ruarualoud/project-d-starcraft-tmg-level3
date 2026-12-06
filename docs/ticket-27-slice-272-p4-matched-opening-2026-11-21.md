# Ticket 27 / Slice 272 P4 首轮军表与 Plan 对照

两份已验收军表在当前 Builder 下仍合法。r8 计划首波多投入 2 支 Marine、12 个模型，代价是第 1 回合剩余人口从 4 降为 2。该差异能支持具体的开局取舍，策略效果仍待相同条件实测。

| 条件 | r19 | r8 |
|---|---|---|
| 军表 | Marine 3、Marauder 3、Medic 3 | Marine 4、Marauder 1、Medic 1、Jim Raynor 1、Goliath 1 |
| 资源与规模 | 2000 矿、115 气、33 模型、军表基础人口 9 | 2000 矿、65 气、31 模型、军表基础人口 9 |
| 作者写明的首波 | 2 支 Marine，12 模型 | 4 支 Marine，24 模型 |
| 首波普通入场人口 | 2／6，余 4 | 4／6，余 2 |
| 作者写明的后续 | 第 2 回合按已有控点和对手 ZoI 分配 Marauder、Medic | 第 2 回合优先 Medic，随后按争点和反装甲压力投入 Marauder、Raynor、Goliath |
| 原 Plan 的累计分目标（第 2／3／4／5 回合） | 2／5／9／14 | 2／5／8／12 |

两组采用同一 Standard D6-1、Hold Position、部署卡和 player1。为控制比较条件，两组测试都使用同一个公开的 8 单位凯瑞甘参考表。两份历史 Plan 形成时是未知敌表，原 Plan 和原记录保持只读。两批新隔离工作流用产品固定表入口创建，分别留下 Builder、任务、地图、军表路线、参考敌表五份回执。Native 人口计算确认第 1／2 回合人口池为 6／8，每支完整六模型 Marine 的普通入场需 1 人口。基础人口在剩 4、5、6 个模型时均为 1，剩 3 个时降为 0。任务从第 2 回合开始发站点分。

## 路线的共同基准

军表各自的路线回执都给出同一 Marine 圆形 32 mm 底盘到标记 1、3、5 的可达见证。标记 1 的两条见证到同一坐标，但估算路径长分别为 10 和 24.5 英寸。两份原生缓存的地图编译、任务部署、地形和目标位置签名相同，路线审计签名不同。两份审计的底盘目录也相同，且没有发生标记支撑面的合并。现有证据还无法确定分歧的具体计算根因。

复查直接调用产品地图查询端口，使用在本对照之前保存的 R1-known-enemy 原生地图权威。原始快照、归一化数据、地图配置、正式地形、任务部署绑定、8 单位参考敌表和 Marine 底盘身份均经核对。共同审计对目标 1／3／5 给出的路径见证分别是 10／8.25／13.75 英寸。两组都采用这份共同的底盘可达基准，保留各自回执中的分歧供追踪。该见证只覆盖单一底盘净空。整队摆放、同时到点、实际得分、暴露损失和对手反应尚未执行。

## 结论与后续证据

r8 的首轮投入更大，r19 则为增援保留 2 额外人口。要判断哪种安排更好，还需在同一权威场景验证实际入场与第 2 回合争点，记录对方反制及损失后的有效人口。两份原 Plan 的分数是目标值。此次没有调用模型、创建房间或产生比赛结果，也没有完成新军表与 Plan 的正式验收。

- [测量范围与对照声明](../build/slice272-p4-paired-opening-hEylgN/declared-comparison.json)
- [r19 原产品回执](../build/slice272-p4-paired-opening-hEylgN/r19/raw-receipts.json) · [r8 原产品回执](../build/slice272-p4-paired-opening-hEylgN/r8/raw-receipts.json)
- [军表、基础人口与路线分歧复核](../build/slice272-p4-paired-opening-hEylgN/matched-opening.json) · [共同地图查询回执](../build/slice272-p4-paired-opening-hEylgN/common-map-control.json)
- [已有 D 替换候选及火力对照](ticket-27-slice-272-p4-comparison-candidate-audit-2026-11-21.md)
