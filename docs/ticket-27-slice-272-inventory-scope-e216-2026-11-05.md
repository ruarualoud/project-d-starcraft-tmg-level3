# T27/S272 E216：库存断言作用域与原答复用

本项属 P1/P5；正式 P0–P6 仍 3/7，T27 5/6，T23 33/36，余 Slice 272/248/249/250，对局0/12。不是最终 Plan 准出。

## 原因与责任

D/K3 Plan32 的 component_choices/check1 原答明确把单位理由里的“全军已花满2000/2000”提取为 roster.mineralBudget/Spent/Unspent。旧校验器以整段的 boundSubject 限制所有断言对象，18条正确断言被误拦。这是 Host 语义域设计错误；不是缺少预算事实，也不要求模型改 Plan。

此前工程门证明了已知停点，没有覆盖后续允许进入的全部分支；测试夹具返工也未带来产品进展。已有规范要求工程先行，问题在落实和放行范围。此次沿用原规范，不新增审核角色或重试额度。

## 生产/消费路径及修改

- roster-inventory-claims-v1.mjs：同一字段域派生 rosterOnlyFields；组件局部事实仍绑定单位，明确的全军专用字段可引用 roster。原句、选择、数值不改，Native 仍作事实比较。请求说明/状态版本同步；comparisonVersion=6。
- 同模块唯一 recovery：保存原答按原请求重验，支持安全暂停 ready/needs_model_choice/needs_repair；拒绝未决外部请求、旧来源变化、重复恢复和未解决错误。保留既有 accounting 恢复入口别名，兼容旧记录。
- roster-decision-workflow-v1.mjs 与 roster-decision-product-journey-v1.mjs：外层与状态转换使用同一恢复资格；先本地复用原答，不增加付费纠错。普通首次/局部纠错/保存答均仍经 read-role 的同一 inventory mapper，未复制另一套校验。

## 唯一工程证据

目录：build/slice272-inventory-scope-e216-VwinBg。

- [RED](../build/slice272-inventory-scope-e216-VwinBg/red.json)：原请求/原回复复现18条 inventory_claim_subject。
- [GREEN](../build/slice272-inventory-scope-e216-VwinBg/green.json)：原答18条全军断言均与 Native 匹配；错误对象、共享单位计数跨域、伪造原句、错误数值和缺失来源保持拒绝/未知；同源原答仅一次恢复，pending/变更来源拒绝。只运行一次修后验证。
- [Product 3/3](../build/slice272-inventory-scope-e216-VwinBg/product.json)：实际 Journey 自动入队并消费原答；下一请求不再购买同一库存提取；冷开 Product 保留结果、费用调用和纠错历史，原生产 workflow hash 未变。PID82279 exit0，0 Provider、0 Native、0注入判决；无夹具返工。没有重跑旧通过项。
- [实际结果](../build/slice272-inventory-scope-e216-VwinBg/consumed-result.json)、[后继请求](../build/slice272-inventory-scope-e216-VwinBg/actual-request.json)、[保存断点](../build/slice272-inventory-scope-e216-VwinBg/consumed-checkpoint.json)。后一请求为仍待审核的其他项目，不代表所有最终审核完成。

## 当前另两类问题

D/DS r31 已有明确 retain_scoped 选择，但 request_closure 漏空 mutation、strategicChanges 放在外层。属于已明确语义的格式/工程装配问题，未修，不应让模型重写战略理由。C/DS r26 保留联合到达为 necessary_fact 却不选下一步，属于工作收尾/义务范围冲突：必须核对该项是否确属必要事实，不能无依据批准或无限重查。C/K3 r25 尚无当前纠错拦截。原 B、A2/B2、对局不动。
