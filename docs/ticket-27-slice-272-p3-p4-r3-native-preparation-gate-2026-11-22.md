# Ticket 27 / Slice 272 / P3–P4 — r3 共用初始化的产品检查

正式隔离工作流继续使用同一旧冻结军表、Standard D6-1 和 Hold Position。r3 保持 2000 矿、200 气、11 支单位，Plan 仍为 v3。此运行不覆盖 Wave3。

| 请求 | 实际执行与结论 |
| --- | --- |
| 28–29 | 合批读取当前 Inspect、原生动作与双边时序接口。方法角色选择已保存的共同候选，由产品执行 Inspect。 |
| 30 | 事实摘要正式保存。收到的原生第 285 号证据显示第 1 回合 Setup，先手 player1，具备第一回合初始化资格。两台 Goliath 和两模型 Hydralisk 均在预备。 |
| 31–32 | 方法角色提交准备和读取后继菜单，产品自动送达原生初始化合同并保留同一提案。确认后 Native 准备返回 ok，保存新状态引用，0 条自动回合转换。下一菜单未派发。 |

原始准备结果随后被产品标为待模型选择。检查器把共用前置当成某一臂的射击场景，拒绝原因为 ROSTER_COMPARISON_SCENE_SHARED_CONDITIONS_DIFFER。房间规则器已成功准备；当前阻塞在工具结果资格与后继调度之间。未进入随机掷骰、正式对局或原生概率测量。

已在工作流工具的场景资格入口修复。只有 shared/prerequisite 的 start_of_round 调用，且 Native 回执确认成功并保留位置，才跳过单臂几何门。实际单臂、其他阶段和未知结果仍进入原检查。修前取本次真实回执复现门的进入，修后取同一回执确认原状态可传且没有生成比较见证；三个反例检查均进入原门。本次验证覆盖检查器的分支，原产品断点对旧回执的重新消费和后继/冷读尚未验证。原结果未改写，写入进程已退出。

下一步按同产品恢复路径重新消费保存的真实准备结果，确认实际后继菜单可读取。再验证第二回合有限时序的终态能否作为同候选概率工具源。仅在两臂合法且保持相同几何、目标和采样合同后再测 Autocannon。原阈值仍为 0.25 模型。P0–P6 当前 3/7，余下完整条件测量、独立复审、作者取舍、正式终审及分组对局待完成。

- [原生初始化工单 Prompt](../build/slice272-p6-offline-empty-g8jkQo/role-31.request.public.json) · [代答](../build/slice272-p6-offline-empty-g8jkQo/role-31.reply.public.json)
- [产品补读后的确认 Prompt](../build/slice272-p6-offline-empty-g8jkQo/role-32.request.public.json) · [代答](../build/slice272-p6-offline-empty-g8jkQo/role-32.reply.public.json)
- [原始回执及停点](../build/slice272-p6-offline-empty-g8jkQo/workspace/decision-workflows/decision-3b16685f-c485-4530-af08-0b79b2b7f0e7/artifacts/8541123efef8134f02d79edac1fb5a76ff8fe720b420ac0893d4d6b8a674a60a.json) · [定点正反验证](../build/slice272-p6-offline-empty-g8jkQo/round-one-preparation-gate-v1.public.json)
