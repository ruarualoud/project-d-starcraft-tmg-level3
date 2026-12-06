# Ticket 27 / Slice 272 / P6 首稿历史对照与当前军表准入

P6 的新接线要求当前产品从空军表生成、消费当前各角色的真实回复并保存完整军表与 Plan。本次验收只复用了历史作者已作出的单位选择以检验 Builder，当前产品没有生成 Plan。

| 环节 | 已保存历史发生了什么 | 当前产品或规则器观察 |
| --- | --- | --- |
| r0 初稿 | 2 支 Marine、1 支 Marauder、1 支 Medic、1 台 Goliath。原事件 e129 有回复，e131 记录军表未提交。 | 从原回复用正式参数编译器还原候选，哈希与原拒绝回执一致。当前 Builder 同样拒绝，Elite 需要 2 槽，当时只开放 1 槽。 |
| 首次纠错 | 作者保留两支 Marine 占点、Marauder 打重甲、Medic 支援。把 Goliath 转成满足 Elite 槽位才考虑的条件备选，去掉当时无法论证的到达、支付和伤亡确定性。原 e142 保存 r1 军表和初步 Plan。 | 同一候选重新审计为合法中间草案，4 单位、17 模型、580 矿、0 气，审计结果哈希与历史一致。正式产品返回 201，重开读取 200。现行草案从 r0 保存且 Plan 为空，开局返回 409。验证范围是现行产品使用的冻结数据。 |
| 旧回复的归属 | 旧纠错请求原件、独立账本、公开回复和实际提交均可配对。 | 用历史前缀构造隔离恢复用例，正式恢复接口返回 409，规则作用域已变，旧付费回复无法接入当前运行。源工作流仍只读。 |

本次测试没有修改生产代码。新请求语义、模型能否使用当前按需目录、Teach 是否采纳和新 Plan 是否保存，均需当前产品真实生成。现有 P2 四组实际请求编译和 P5 发送前冷恢复分别有工程证据，但未消费新版模型回复。零新付费请求、零对局。整体验收 3/7。

- [原初稿 Prompt、公开回复和当前 Builder 两次审计](../build/slice272-p6-current-egress-pNuWCP/first-request-and-current-builder.public.json)
- [原纠错 Prompt、公开回复、军表和 Plan 前后对照](../build/slice272-p6-current-egress-pNuWCP/first-draft-readonly-comparison.public.json)
- [正式入口及冷读证据](../build/slice272-p6-current-egress-pNuWCP/verification.json)
- [跨作用域恢复拒绝证据](../build/slice272-p6-current-egress-1bRdsc/verification.json)
