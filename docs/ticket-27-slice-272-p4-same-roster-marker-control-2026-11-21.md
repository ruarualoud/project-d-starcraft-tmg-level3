# Ticket 27 / Slice 272 / P4 同军表的 Marine 控点条件

用 r8 军表和已保存的 D6-1／Hold Position 第二回合控点分支检查一个具体取舍。在原搜索的三个标记 3 阳性分支，都是第四支 Marine 获得控制资格。选其中首个用于本次原生对照，固定保留单位的精确底盘位置、朝向、地形及全血配置。两个目标从未被控制状态重新计算，场上没有对手介入。

| 保留部队 | 标记 1 | 标记 3 | 人族在标记 3 的有效 Supply |
| --- | --- | --- | ---: |
| 原四支 | 无 | 人族控制 | 1 |
| 按原顺序留前三支 | 无 | 无 | 0 |
| 按原顺序留前两支 | 无 | 无 | 0 |
| 保留第一、第四支 | 无 | 人族控制 | 1 |

四支组的原生资格名单、控制方和 Supply 与原第二回合观察一致。前三支或前两支停在既有位置时拿不到标记 3；把第四支的路线保留下来，两支也能维持同一控点结果。由此前同源审计，每支完整 Marine 的普通入场耗 1 Supply。如果第一、第四支能够在同样的两轮时序内走到这些位置，这个备选可把首轮投入从 4 降到 2，留出 2 Supply。省下的人口有价值须结合后续单位与敌方反应验证。标记 1 在四个条件下均未取得控制。

完整动作重放在观察端 300 秒超时，未写出首组完成回执。静态探针随后有两次夹具停止，分别是未传真实 Builder、未等待异步控点调用。纠正后，四份原生摆放与控点回执全部完成，原件哈希一致。全程零模型、零真实房间。

本轮只有固定站位的资格与控制核对。较少入场的动作时序、敌方反应和实际任务发分仍待验证。没有修改 Plan，尚未证明策略提升，P0–P6 仍为 3/7。

- [原生对照与冻结条件](../build/slice272-p4-fixed-control-FMosvx/verification.json)
- [精确底盘核对](../build/slice272-p4-fixed-control-FMosvx/footprint-verification.json)
- [初次动作重放停点](../build/slice272-p4-same-roster-marine-TaAUCX/verification.json)
- [Builder 夹具停点](../build/slice272-p4-fixed-control-71vyBw/verification.json)
- [异步读取夹具停点](../build/slice272-p4-fixed-control-ejf8iW/verification.json)
