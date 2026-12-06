# E239：Native 审计事实组与截断恢复修复

日期：2026-11-06。Ticket 27 / Slice 272，P2/P3/P5 相关交接。

## 当前结论

工程缺口已修复，隔离产品单步与冷恢复通过。原 E238 新入口 r0 已使用新合同完成方法结论，状态 evidence_ready，已排入独立来源审与覆盖审核。尚未生成第一版 Plan，不能称完整流程准出或策略提升。

权威运行：build/slice272-planning-entry-http-e238-cCgXOd；workflow decision-6e3abef9-6a93-49e8-b314-47939f9851df。原 A2/B2/C/D、原 B r23/event12227 不动，没有新对局。

## 根因与改动

1. 方法角色可逐字段枚举 Native 回执，包含大量无须抄写的身份/hash；上一轮输出32768 tokens后截断。现在模型选择summary/resources/slots/upgrades四组，Host归位到223个既有原始字段，现有原件、当前绑定和实际送达校验仍执行。
2. 旧显示突出基础槽位，遗漏卡牌扩容后的完整对照。现在共用事实组明确基础容量、逐卡增量、单位占用和总容量。当前军表 Core6/6、Elite2/2、Support3/3；缺操作数保留null。仅对Native审计操作数相加，不重写规则合法性。
3. 原截断记录实际已有返回与已知用量，但运输重试入口只能重发旧请求。新增产品HTTP reprepare-incomplete-output：核对已保存截断事件与请求，原始文本、费用、请求身份保留，重新准备已修合同；半截文本永不作为决策。未知/不匹配记录、原合同重试拒绝。
4. 单步检查发现来源审核/局部纠错会把已读Builder事实误归为背景删掉。已保留这些来源事实；作者的战略背景仍独立裁剪。来源审与覆盖审读取原件后确实收到四组，随后父级自动回交作者。

## 消费入口与边界

| 生产/消费 | 本轮处理 | 证据 |
|---|---|---|
| Native Builder → 共享数值投影 | 四组、槽位基数/增量/总数、升级原值 | green.json |
| 方法结论首次/重新准备/普通续读确认 | 1.15.0短组选择，Host展开旧source_value；旧付费请求保持原Schema | green.json、product.json、两次真实回复 |
| 参数修订中的背景裁剪 | 已读事实保留；不改变原参数编辑权限或允许回答的状态 | source-red.json定位、实际后继验证 |
| 引用读取证明/Native事实验证 | 原值匹配、当前绑定、真正送达；伪造及未知不放过 | green.json |
| 原子/批次来源审、覆盖审 | 同一裁剪逻辑保留事实；来源审仍独立判断 | successors.json，实际批次来源审已排队未执行 |
| 父级汇合→作者 | 外层产品自动生成作者任务 | successors.json |
| 新合同恢复→HTTP运行→持久恢复 | 已知截断独立归档，不重放Native、不清旧账 | product.json |

旧参数编辑专用合同未被改成可以完成父级调查；它仍遵守原本blocked/strategy_required边界。本次不声称重验全工具集。

## 工程验收

证据目录：build/slice272-builder-fact-groups-e239-3xjIbr。

- red.json：真实审计缺少事实组，失败复现。
- green.json：4项通过；数值/组选择、真实源绑定、伪造拒绝、未知不填零、旧合同兼容。0模型、0Native实验。
- product-attempt1.json：测试夹具在模拟回复内部等待pause状态读取，形成等待互锁，进程exit13。修正为先请求暂停、再返回回复；不是生产规则失败。
- product.json：HTTP恢复→新方法请求→四组消费→来源审核后继→冷恢复，4项通过。仅1个明确标记的离线注入回复。
- source-red.json：来源审核裁剪丢失已送达事实的真实缺陷复现。
- successors.json：来源读取、断言审核、覆盖审核、父级汇合至作者、冷恢复通过；4个明确标记的离线回复，不是假称模型判断。未重复已通过的前缀。
- 实际新回执与断点均留存；原始工程副本不作新Plan产物。

## 真实验证结果

沿原r0继续，没有重新初始化、重做Builder或清计数。

第一次新请求：deepseek-flash，136034输入/887输出tokens，10.742秒，Schema问题0；正确答出基础槽位和卡牌扩容，选择4组而非223个字段。额外引用了未读的审计视图122，既有系统自动补读，要求本人确认，没有将缺读当成已通过。

第二次确认：deepseek-flash，151610输入/887输出tokens，10.253秒；方法结果evidence_ready，failure/correction均为空。已排入source-review:v2:source-batch:0及父级覆盖审。独立审核尚未实际执行，最终Plan仍是r0。

本轮2次付费响应：输入287644、输出1774、合计289418 tokens。依据仓库冻结的低谷价格估USD 0.029723，不是服务商账单；全部旧费用继续保留。

输出长度与截断问题明显改善：32768截断→887完整；这不是同一完整任务的性能对照。输入从旧124563增至136034/151610，仍有冗余，应单独优化，不能宣称整个写表链路提速。策略是否变好仍未证明。

## 文件变更摘要

- roster-builder-audit-groups-v1.mjs（新增）：事实组、短选择、原值送达投影。
- roster-builder-candidate-facts-v1.mjs：统一数值与槽位展示。
- roster-experiment-operation-command-v1.mjs：1.15.0语义选择及Host归位。
- roster-source-citation-delivery-v1.mjs、roster-workflow-read-role-v1.mjs：共享读取证明和原值核验。
- roster-source-review-presentation-v1.mjs、roster-workflow-correction-context-v1.mjs：避免误删已读事实。
- roster-incomplete-output-recovery-v1.mjs（新增）、roster-decision-workflow-v1.mjs、roster-decision-workspace-run-v1.mjs、roster-decision-product-journey-v1.mjs、roster-planning-workspace-http-v1.mjs：截断恢复合同贯通产品。
- scripts/debug-slice272-builder-*-e239.mjs与try-slice272-builder-fact-groups-e239.mjs：本次具体缺陷的工程/真实边界验证。

Git工作树原有大量未提交历史，本轮未提交、未撤销或覆盖其他改动；不能把当前总diff行数当成本轮增量。

## 下一步

同一新入口继续独立来源/覆盖审核，再回作者形成第一版Plan；之后检验卡牌组合/替换入口是否实际提出不同方案。当前暂停在方法完成后的观察边界，无运行中的模型/对局。P0–P6仍3/7，T27仍5/6，T23仍33/36；剩余Slice272、248、249、250。
