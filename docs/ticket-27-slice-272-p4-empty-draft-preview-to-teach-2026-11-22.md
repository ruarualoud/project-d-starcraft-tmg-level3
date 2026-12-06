# Ticket 27 / Slice 272 / P4–P6 新空表到 Teach 的工程验收

使用当前 R1-DS 产品从空军表和空 Plan 开始，在隔离副本注入明确标注的结构化作者测试回复。没有引用旧 Plan 或旧模型回复。真实的产品调度、证据目录读取、Builder 审计、预览、候选确认、提交和 Teach 请求生成都正常执行。模型策略及生产结果仍待真实实验。

| 单步 | 观测 |
| --- | --- |
| 空表作者读取 | 第一份作者请求由当前 v2 编码生成，测试回复请求读取第 117 号证据的 `/capabilities/26`，实际返回同一联合时序合同并随下一份请求送达。 |
| 修订合同 | 无策略差异的样本被 `strategy_revision_requires_intent_delta` 拒绝。只在隔离夹具恢复未消费的中断节点，补齐所选单位前后意图与用途。已保存工具读取和之前回复均保留。 |
| 修前产品失败 | 正确回复已保存为 `evidence_ready`，正式预算预览报 `ROSTER_CANDIDATE_PREVIEW_NATIVE_BUDGET_MISSING`。Builder 拒绝把空表当作军表，因此没有旧预算摘要。 |
| 修后候选预览 | 只识别空、无战术卡、未有 Plan 的 r0，并核对该空表哈希和 Builder 的空单位列表拒绝。旧支出 0，实际审计的 Marine 候选为 160 矿、0 气，剩余 1840 矿。此时仍保存 r0。 |
| 作者确认 | 使用当前确认工作单明确选择同一候选，产生 r1/Plan v1。军表增加一支小型 Marine，Plan 新增初步占点用途。真实 Builder 审计合法，草案未验收。 |
| Teach | 由 r1 的军表和 Plan 触发首个局部 Teach。原隔离夹具的暂停回调在保存请求后停住。后续只重建隔离的未发出 Teach 节点，用真实角色入口在外发前暂停。冷读核对同一军表、Plan、地图、输出合同；因为已保存的 r1 原生计分与 Supply 查询现在被带入，重编请求哈希发生变化，未声明逐字节相同。Teach 回复为零。 |

已核对错误哈希、有战术卡的空表、非法非空旧表均继续明确拒绝缺少预算；常规合法军表仍保留 Builder 原预算摘要。本次修改限 [候选预览预算前值](../packages/roster-strategist/roster-workflow-candidate-preview-v1.mjs)。零付费模型、零外发、零建房。旧流程和当前四组生产准备状态未改。

T27/S272 正式验收仍为 3/7。实际生成、独立策略比较、Teach 改表闭环、终审与对局仍待。

- [首轮和证据读取](../build/slice272-p6-current-egress-5uljUp/author-turn-1.fixture.public.json)
- [规范化后修订回复](../build/slice272-p6-current-egress-3f394A/author-turn-3.fixture.public.json) · [修前错误](../build/slice272-p6-current-egress-3f394A/verification.json)
- [实际确认工作单与测试回复](../build/slice272-p6-current-egress-Wy1z86/author-turn-1.fixture.public.json)
- [Builder 原件、军表与 Plan 前后值、两份实际 Teach 请求](../build/slice272-p6-current-egress-Wy1z86/author-builder-teach-audit.public.json)
- [预算边界检查](../build/slice272-p6-current-egress-Wy1z86/budget-boundary-verification.json)
