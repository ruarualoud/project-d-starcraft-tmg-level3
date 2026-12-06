# E155 未执行比较方法的显式分臂修复

2026-11-03 · Ticket27/Slice272 · P2/P4/P5。工程3/3，不代表D正式接受或策略胜出。

## 原因和边界

DeepSeek恢复后的真实方法把Goliath和替代Marine两臂塞进同一个shared工作单，编译器在Native之前以purpose_participant_configuration_mismatch拒绝。原修复角色只能改步骤，无法修改错误的分组；一次真实修复答错误地把方法的shared绑定归咎于设计。原始请求、回复、失败和费用均保留。

本次只允许对尚未执行、被该明确错误拒绝的METHOD显式分臂。模型选择current/alternative（可另有shared准备）并列步骤；Host从同一已读设计绑定参与者事实。所有保留步骤须按原顺序分配且恰好一次。不能改设计目标、指标、参与者选择、战略结论或Native结果；旧命令仍按原合同解释。

## 源码

- packages/roster-strategist/roster-work-order-partition-v1.mjs：准入、显式分组、同源事实绑定。
- packages/roster-strategist/roster-work-order-edit-command-v1.mjs：2.8.0增量命令、补读提案保存、confirm保留分组。
- packages/roster-strategist/roster-comparison-observation-v1.mjs：导出现有参与者解析器，复用同一实现。

## 单步证据

RED：build/slice272-method-partitions-e155-aifkNO/red.json，真实失败请求缺分臂能力。
GREEN：build/slice272-method-partitions-e155-bjRinm/result.json。

1. 原始失败输入→显式拆分，保留步骤/设计；缺步骤、重复、越权等拒绝；读后确认保留同一提案。
2. 同Product两次标注注入：首次提案→自动补读5份真实原件→确认→编译两臂。实际队列为4个工具任务＋2个依赖汇总任务，无编译失败。
3. 同Product关闭重开，草案、事件和6项队列完全保留；不重执行、不改原D。

0真实Provider、0Native、0原D写。测试用inspect准备操作，**没有验证原真实方法中场景摆放、武器参数、火力计算或结论**，这些仍由真实后续调用验证。

## 测试自身错误（未删）

依次有括号语法错误、正确拒绝返回null却被测试解引用、自动补读边界被误断言为完成、把2个正常汇总任务算进4个工具任务。旧失败记录保留在同输出目录和日志；后续均从保存边界补余项，未重买模型或重放Native。最后一次只读取已保存编译产物并做尚未执行的冷恢复。不能把这些夹具失败记成模型错误。

## 真实后续

用户要求DeepSeek/K3并行调试。E156从**原D**同一未完成修复边界创建两个隔离副本，不使用测试的注入结果作真实模型证据；各自继续同产品，原D保持r31。见build/e156-current.json。
