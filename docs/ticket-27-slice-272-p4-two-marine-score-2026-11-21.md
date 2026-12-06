# Ticket 27 / Slice 272 / P4 两支 Marine 的入场到计分

在 r8 原站位，第一、第四支可以控制标记 3。此次从同一冻结军表、D6-1 地图、Hold Position 任务及首轮准备状态出发，保留这两支原路线和队形，走原生入场、移动、控点、发分。第 2 回合沿用原观察中已声明的人族先手骰〔1、2、1、1〕。对手只做合法 pass 和阶段先手选择。

| 阶段 | 原生结果 |
| --- | --- |
| 第 1 回合 Movement | 第一、第四支分别从预备队入场，完成激活。固定位移经当前域重新实例化，参数与旧分支完全一致。 |
| 第 1 回合 Cleanup | 0:0。 |
| 第 2 回合 Movement | 同两支按旧路线移动并完成激活，其他部队均未入场。 |
| 第 2 回合 Cleanup | 标记 1 无控制。第四支在标记 3 提供 1 有效 Supply，人族实际获 1 任务分，0 击杀分，比分 1:0。 |

在这个条件下，首轮投入两支即可兑现标记 3 的 1 分。相对于四支方案的首轮投入，少花 2 Supply。旧四支的原生存档到第二回合控点即止，此次未为四支补发分。对手争点、攻击、先手变化或将剩余 Supply 用于何处，均需另验。原 Plan 保留。

在隔离原生实验室固定动作，逐步写出检查点。共执行并核对 36 条连续回执、4 条精确空间动作。墙钟 275 秒。保留上一轮完整动作重放的超时记录，此次没有重复旧四支搜索。原军表、地图原件、回执字节一致。零模型调用、零真实房间。P0–P6 整体验收 3/7。

- [发分与回执核对](../build/slice272-p4-two-marine-native-b8iXVY/verification.json)
- [实验输入和逐步记录](../build/slice272-p4-two-marine-native-b8iXVY/progress.json)
- [36 条原生原件](../build/slice272-p4-two-marine-native-b8iXVY/transitions.jsonl)
- [第二回合原生控点查询](../build/slice272-p4-two-marine-native-b8iXVY/control.json.gz)
