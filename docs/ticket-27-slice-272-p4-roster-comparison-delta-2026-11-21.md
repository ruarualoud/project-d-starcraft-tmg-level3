# Ticket 27 / Slice 272 P4 同源军表比较差额

这组实测比较来自同一个保存的 D 组案例。角色输入只复用该比较所需的原生审计、测量、设计和封装记录。两个角色用实际执行器重新组装请求，并在服务商前截停。

| 同一 Builder 口径 | 保留 Goliath | 换第五支 Marine | 替代 − 当前 |
|---|---:|---:|---:|
| 模型数 | 32 | 37 | +5 |
| 开场 Supply | 9 | 8 | −1 |
| 矿耗 | 2000 | 1990 | −10 |
| 气耗 | 110 | 110 | 0 |

原生火力样本在保存的 6 英寸、未接战、大型 Stalker 条件下，各采样 256 次。保存的期望 Supply 损失是 Goliath 0.5586、Marine 0.0977。相反方向的点估计差为 0.4609，没有超过设计中的 0.5 阈值。原回执仍将完整控制条件标为未验证。

作者和独立复审现在收到逐字段差额、两边审计地址和字段指针。差额来自同一 Builder 数据包和当前工作绑定。当前审计不可读、引用偏移、Plan 过期、审计未绑定当前草案、内容篡改或数据包不同均阻止发布差额，替代候选原有的合法审计仍可查。模型数增加和 Supply 降低是两个实际取舍，控点效果需要战场证据。

一次离线夹具误把已分块的旧 Prompt 当成原始角色分配。随后使用已保存的原始分配补验。复审还需要原证据编号顺序，补回该索引后仅重验复审。旧军表、旧测量和历史决定保持原字节。没有新原生计算、付费请求、对局或新 Plan 提交。

[验收索引](../build/slice272-p4-verified-roster-delta-SuMCv8/verification.json) · [作者请求](../build/slice272-p4-verified-roster-delta-SuMCv8/current-roster_workflow_strategy_decision.json) · [独立复审请求](../build/slice272-p4-verified-roster-delta-SuMCv8/current-roster_workflow_final_review.json)
