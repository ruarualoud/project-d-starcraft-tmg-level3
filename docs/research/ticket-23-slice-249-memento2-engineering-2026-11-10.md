# T23 / Slice 249：Memento2 记忆检索工程结果

本轮完成数值核、持久反馈与实际 Planner 消费闭环；没有真实学习模型调用，没有发布策略版本。现有两局继续使用原策略资产。

## 实际路径

Host 冻结来源/席位/特征/奖励定义 → 研究检索策略（含不检索选项）→ 普通 retrieve_match_memory → 本局记录原样保留、条件经验另列 → 实际下一 Planner 的工具消息全文核对 → Planner 选择 → Action → 同产品 Room Preview/Apply/Replay → 原生反馈 → Q/记忆更新 → 下一查询 → 冷读。

模型不填写 Q、奖励、概率、内部身份或原生结果。数值结果不作为战略分数注入 Prompt。未送达的检索不能获得反馈；一个 Native 结果不能重复学习；旧房间、游戏骰子与对手资产不变。

## 验收证据

|工程范围|证据目录（build/）|结果|
|---|---|---|
|Parzen/空案例、KL策略、TD、极端值、慢更新日程|ticket-23-slice-249-memento2-numerical-v1|6项通过；归一化极大值误差已在失败记录后定点修复|
|真实已完成原生回执→持久反馈/故障恢复|ticket-23-slice-249-memento2-native-feedback-v1|5项一次通过；0重演Native/0模型|
|实际 Planner→Action→新Native→反馈→下一查询→冷读|ticket-23-slice-249-memento2-planner-product-v1|4项通过；1隔离Native、0真实模型；失败前缀与原回复保留|

最后一组先在注入夹具出现空必填说明（服务商精简Schema不保留minLength，夹具不应依赖其生成完整答）。实际经验已送达，修正夹具后沿同一保存断点完成正式决策，没有重做查询。末项冷读发现数值-0被JSON存为0；核函数在零距离时统一为0，仅补冷读，未重演Native或前3项。原失败见first-failure.json和cold-zero-failure.json。首次有2条完整注入答、1次本地断言未发出的尝试；恢复新增2条完整注入答，均无真实模型费用。

## 能说明与不能说明的事

本次原生动作是工程注入的合法Pass，奖励真实为0，不能称策略提升。记忆属于隔离研究资料，不能改写本局已发生事件或Rules。当前特征适配是预登记的分数、Supply、模型/单位存活量；它证明算法与产品通路，尚不证明完整位置感知或视觉相似检索效果。正式研究入口选择、完整空间/视觉特征与VISTA结合、四路效果比较继续按F5–F7完成。

数学实现依据固定Memento2 v3第4节（https://arxiv.org/html/2512.22716v3），非作者发布运行库；不在双方策略同时变化的环境宣称继承原理论收敛保证。F3原SkillOpt工程报告另见同目录skillopt-original-engineering报告。四路完整验收仍0/4，Ticket23仍33/36，余248/249/250。
