# E300：已填决定的外层重复字段归位

T27/S272 P1/P5。原空表r15/1920停于三轮格式纠错，最新真实答的evidenceNumbers、alternatives、nextStep在顶层和decision内逐值完全相同。现有归位器只处理没有decision容器的平铺答，不处理已有容器的重复副本。

只改roster-workflow-construction-command-v1.mjs。按保存发送Schema确定唯一字段所有者；一个明确决定时，非法外层字段仅在内层缺失或与外层完全相同时归位，保留值和投影记录。内外冲突、多个决定的归属不明仍拒绝。公共顶层字段不改，不选择策略/参数，不放宽Schema。

初次作者、语义修订、保存回复恢复均调用同一projectRosterConstructionCommandV1；恢复使用现有construction_decision_envelope_v1投影与原replyRef一次重验，不增角色、不重买回复、不清旧失败/计数。原工作流保持r15，工程门未过不调用模型。

证据目录build/slice272-duplicate-construction-e300-Fjinne，red-result.json已用真实请求/回复复现。下一门使用未经改写的私有原r15状态，正式Product自动消费原付费答、到实际后继并冷恢复；另保留冲突与多决定拒绝。旧通过门不重跑。

实际结果：product-result.json首次通过。相同外层副本无损归位，冲突与多决定不静默丢弃；原Product自动重验原付费回复并到roster_workflow_experiment_planner后继，冷恢复保留唯一重验、原4次调用和r15军表不变。0真实模型、0注入新回复；原失败、账单、断点不改。尚不证明最终准出或策略提升。
