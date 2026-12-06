# Ticket 27 / Slice 272 / P3–P4 同阵容中央到达的先手对照

使用 R1-DS r8 的 2000 矿、200 气军表，Standard D6-1、Hold Position、Gauntlet。两臂共用同一原生首轮前缀，先手判定前的状态哈希一致，部署、奔跑、移动、奔跑四步的各模型空间命令也逐项完全一致。复用旧人族先手见证，只补虫族先手分支，原生首次判定用对应的代表骰，未抽样。

| 通往第 2 回合的先手判定 | 第 2 回合实际阶段选择 | 首支 Marine 结果 |
| --- | --- | --- |
| 人族胜，3 比 2 | 移动和突击均选人族先动 | 第 2 回合突击到达中央，隔离场景下具备控制资格 |
| 虫族胜，3 比 2 | 虫族两次均选人族先动 | 第 2 回合突击到达中央，隔离场景下具备控制资格 |

两条见证均无对手干预、未用 Tech Lab。新臂检查29个状态并在约218秒保存原生回执，冷读仍为 evidence_ready。首次夹具将资料目录传给了错误的参数，编译即拒绝，原生调用次数为零。随后使用原编译器的证据目录参数，沿用同一工作单完成一次有效执行。

对 Plan 的直接含义是，单独改变先手判定赢家，在实际移动／突击仍由人族先动时，没有让已知路径失效。敌方选择自己先动、进军堵路、交火或任务结算仍无新证据，因此保持实战时查合法行动、控制与结算的原触发。该结果未证明到达概率、最早到达、双点得分或策略改进。历史两队对四队的任务分算例使用另一份军表，仅作方法证据。当前准出 Plan 和四组正式暂停点均未改，零模型调用、零建房。

- [两臂同源数据及差异](../build/slice272-p3-r8-alternate-initiative-native-vKI2qW/matched-initiative.public.json) · [合法工单](../build/slice272-p3-r8-alternate-initiative-native-vKI2qW/bounded-work-order.public.json) · [新增原生回执](../build/slice272-p3-r8-alternate-initiative-native-vKI2qW/native-arrival.public.json)
- [执行和冷恢复](../build/slice272-p3-r8-alternate-initiative-native-vKI2qW/verification.json) · [第一次的编译拒绝](../build/slice272-p3-r8-alternate-initiative-pL6UWn/verification.json) · [原有人族先手见证](../build/slice272-p3-central-arrival-L24ZdY/native-arrival.public.json)

P0–P6 整体仍为3/7，后续需让正式作者消费条件变化，并验证不同策略在同条件下的实际收益。独立模型正式生成和分组对局维持暂停。
