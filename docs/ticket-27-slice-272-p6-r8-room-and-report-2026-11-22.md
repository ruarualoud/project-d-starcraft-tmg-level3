# Ticket 27 / Slice 272 P6 开局接线与逐步报告

## 开局接线

沿用已准出并冷读的 R1-DS 隔离快照 r8。产品的正式开局入口实际交付 10 支自方单位、5 张战术卡和当前设备，逐行匹配准出军表。敌方配置为 Kerrigan’s Swarm 8 支单位，由 Room Host 接收。玩家盲写输入没有这些选择。Standard D6-1、Hold Position 和部署绑定保持同源。旧 r7 请求以及把该产物交给 Daybreak 工厂的请求均在创建 Room 前拒绝。

正确请求到达 Room Host 适配器的开局参数边界。该适配器定点停止，因此这里证明的是开局参数、版本和地图的工程准入。真实 Room 初始化、原生开局动作及后续策略仍需运行验收。接受文件、工作流、追踪账及旅程原字节一致。

- [开局参数与拒绝结果](../build/slice272-p6-r8-room-handoff-vpPvP6/verification.json) · [脱敏开局输入](../build/slice272-p6-r8-room-handoff-vpPvP6/launch-arguments.public.json)

## 实际事件报告

报告从正式接受副本只读生成。修复前，报告把有完整原件却缺少发送轨迹的回合放进了归档，页面没有读取入口。现在在“全部模型请求”页单独展开这些保存回合，展示工作单、角色输入、回复和收据。它们没有发送时间，因此不进入传输时间带，也不算成额外调用账。已在隔离浏览器打开 78 条回合，抽验库存工作单，页面原样显示实际 Prompt 及12条断言。另有1条已保存的发送前请求轨迹和16项工具工作记录。所有内容仍按原导出器脱敏，报告不联网。

- [可展开的完整中文 HTML 报告](../build/slice272-p6-r8-workflow-report-D5MqrD/report/index.html) · [报告完整性与四组现状](../build/slice272-p6-r8-workflow-report-D5MqrD/verification.json) · [r8 准出军表和 Plan](../build/slice272-p6-r8-cold-accepted-Z3fxoJ/acceptance.public.json)

## 四组真实状态

| 组 | 地图 | 对手条件 | 正式流程 |
| --- | --- | --- | --- |
| R1-DS | Standard D6-1 | 只知 Kerrigan’s Swarm 势力 | r0 发送前暂停。另有已准出的隔离 r8 工程证据。 |
| R1-known-enemy | Standard D6-1 | Kerrigan’s Swarm，公开军表 | r0 发送前暂停。 |
| R1-other-opponent | Standard D6-1 | 只知 Daelaam 势力 | r0 发送前暂停。 |
| R1-other-map | Daybreak | 只知 Kerrigan’s Swarm 势力 | r0 发送前暂停。 |

四组都使用同一 Hold Position 计分规则和部署配置。总体3/7。新鲜模型正式产物和约定对局仍待，本次模型调用和房间创建均为零。
