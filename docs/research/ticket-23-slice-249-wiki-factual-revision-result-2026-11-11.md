# WikiSkill 事实修订结果（2026-11-11）

Ticket 23 / Slice 249。第3步修订已返回并完成改动范围的事实核对；未发布，未证明策略提升。原研究 warreport2-rw-live-v1，当前结果见 build/ticket-23-slice-249-warreport2-live-20261111/wiki-fact-revision-live/result.json。旧 trial 根目录 result.json 是历史结果，不能据此恢复。

## 实际改了什么

只修改 Terran Armed Forces → Kerrigan’s Swarm；其余10个Skill逐值不变。本Skill原5个procedure及原步骤均保留，在第1个 opponent_profile 的 steps 末尾追加5项，并未重写整个Skill。旧错误势力候选原样隔离。

1. 在单个单位的多批次射击激活中，逐批声明并完整结算一个批次后再声明下一批目标（8.7.3 BATCH SEQUENCE）；不要一次性声明全部目标。每批结算后依据实际伤亡、剩余模型与剩余武器档案更新后续批次的目标选择。finish 会把本单位 assault 标记为已激活并关闭序列，不能把该激活窗口转给其他单位。
2. 顶层 actionType/tags 写 ranged_attack 不代表对手自主反击；用事件与 actionEncoding 中的 resolve_ranged_casualties 区分“攻击方武器批次”与“防守方选择伤亡”。防守方选择伤亡时，攻击者仍是原攻击单位。
3. Surge Type 与目标 Combat Tag 是否匹配是确定性条件；只有命中骰与 Surge 骰值随机。匹配时按 Surge 骰结果把 Armour Pool 中的骰直接移入 Damage Pool（不超过 Armour Pool 现有骰数），不匹配则整颗 Surge 骰作废（8.7.4 步骤2）。
4. 结算伤害时把 Damage Pool 骰数乘以武器 Damage，再加上已有 Damage Marker 得到 Total Damage；按模型 HP 逐个移除可见模型并扣减 Total Damage。若 Total Damage 不足以摧毁下一个可见模型，用 Damage Marker 记录余量，不丢弃（8.7.4 步骤5）。
5. Hold Position 计分阶段按本回合敌方 Supply 损失结算 VP，不要求 Supply 归零；符合条件的 Supply 损失记入账本，在计分阶段结算（faction_cards:mission_hold_position/scoringConditions）。

以上分别对照已冻结§8.7.3/§8.7.4、Hold Position和213–216原生回执。该伤害摘要适用“仍有下一个可见模型”的条件，不替代完整减伤/闪避/无可见模型的Rules执行。核对未扩大到未修改旧正文，未重跑已过门。

## 修订如何完成

Host登记来源审查包 → 同一研究的新修订子记录 → 修订原Wiki → 作者读取正确Skill → 局部补丁 → 父级保存候选并暂停待核对。HTTP/CLI共用产品入口，未新增网页按钮。旧答复、费用和失败都保留。

首次作者把审查中的摘要标签当作原文锚点，连续三条相同replace失败。当前完整Skill实际已送达，并非漏传；纠错曾携带旧提案且未明确摘要不能作锚点。修复后向作者交付精确当前章节/追加句柄，清除失效待提交提案，同一错误重复即停；工程不擅自将replace转换成append。定点产品恢复验证通过后，原作者一次新请求自行选择append，成功形成候选。

工程：修订API与父级恢复5项通过；定位纠错、重复错误停止、冷恢复3项通过。总5次外部回复注入，0工程真实模型/Native。夹具一度把待编译槽的正常变化误认为修改历史，保存成功后继后仅补余项；未重跑已过前缀。

## 仍不能声称的结论

- 新Wiki第4条虽明确区分强制伤亡与主动反击，但“宜降低单演员预测置信度”等经验仍无独立对手激活支持，标为未解研究。本次Skill没有抄入这项偏好。
- 新增5条主要是规则解释与记录识别。没有证据证明某种武器顺序或目标取舍更优；不是完成了战术学习。
- 追加在对手画像章节的组织不理想，需在相关射击窗口检查实际送达；不靠无关第2回合移动窗口证明有效。
- 原候选与新候选都未发布；四路独立策略效果仍0/4。

## 用量与下一步

本修订6次真实Flash请求，208074 units；原研究累计12次，658485 units。逐次输入/输出和原始用量回执见 usage-summary.json；没有重购已保存回复。本报告不伪造缺少计价明细的人民币精确额。

六步清单：①冻结记忆评价工程、②SkillOpt完整反馈工程、③本次有范围的Wiki事实修订交付已完成；剩④三单路线真实实验、⑤混合与四路独立评价、⑥中文效果报告/版本选择。第三项的改动事实检查通过不等于整套Wiki获验证或策略提升。Ticket23仍33/36，未关闭S248/S249/S250。
