# E232：角色阶段合同与回复消费统一

归属 T27/S272 P1/P2/P4；实现、工程证据、真实产物分别报告。当前为施工设计，尚未验收。

## 本次验收边界
- 输入：实际 B2 r8 卡片审核请求/回复（E231 已复现），以及 A2/C/D 保存的终审正常回复。
- Producer：最终 Request 组装器；Consumer：普通回复消费、Journey 已保存回复重验、冷恢复。
- 统一阶段描述从角色与最终 Schema 派生：read/catalogue 只取材料，finish 才提交角色判断。受限修复/提取的专用命令不强加通用阶段。
- 最终事实政策只定义什么事实可阻塞，不能覆盖阶段权限；assessment 精确归属 checks[]，读取阶段不要求逐条审结。
- 模型选择、读选择器、事实、正文原件不变。工程可保存已声明且类型有效的只读注解为 accepted=false；不能把它提升为审核结论，不能吞未知 mutation 或事实矛盾。
- 普通和保存答恢复共用同一运输投影。原始 request/reply、失败及费用保留；恢复精确绑定 work/request/scope，已消费答不能重复执行。
- 作者首次/编辑/来源确认已共享有界 JSON 解码（E229）；本次不改其策略权限，也不重跑已通过作者提交证据。
- 检查 B2 当前可达的读值/目录接口，记录未迁移实验工具，不能把七类 legacy 接口说成七个已证明计算错误。

## 定点验证
1. 复用 E231 RED；现有用例转绿并证明错误 finish、未知字段、错误身份仍拒绝。
2. 按四组实际保存请求校验最终阶段提示与正常输出不变；不重演其成功工作流。
3. 同产品 Journey 从隔离副本重验 B2 原答，按 exact work 优先续进：六份规则正文实际送达、注解未批准、没有 Provider/Native、同审核后继。
4. 冷恢复保留上述结果，原 B2 字节不变。后续才恢复真实 B2。

测试针对本次具体阶段缺陷。停在目标后继时保存可续断点，不以手写状态伪造完成。

## 实际结果

- E231 原失败复用：read 顶层 assessment 原本被三次 additional_property_forbidden 阻塞。原答不改；4 项修后检查通过，含非法字段/错误身份负例。
- 阶段合同现在在最终 Request 封装处从实际 Schema/角色生成；事实政策明确只在 finish 回答 checks，assessment 属于 checks[]。
- 普通消费和保存答重验共用 field ownership → duplicate projection → envelope → phase preparation → inactive parameters 顺序。只读注解保存在 readAnnotationDrafts.annotations，accepted=false；不会形成审核通过或新证据。
- A2/C/D 的实际同阶段正常答共 66 条保持原值（20/17/29），另 5 条专用协议保持原样；不重演成功工作流，也不据此认定完整策略稳定。
- Product 第一项已过：正式 Journey 自动排队并消费 B2 原付费答，六份所选规则正文送达同一审核器；待其新的实际判断。Plan不变，0 Provider/0 Native。
- Product 冷恢复余项通过：同来源、已完成调用、读取及未批准笔记保持；尚未发送的 prepared 请求按已有恢复合同清除并留下精确身份记录。不是丢失回复。
- 两项本轮开发失误如实保留：阶段描述重复组装多一个空格（幂等性已修）；测试误要求冷恢复 work 整体逐字相等（未考虑合法 prepared 标记回收，改为检查业务状态和精确恢复回执）。只续未通过项，无重买模型。
- 证据目录：build/slice272-role-phase-e232-cI7gTc；phase-corpus.json、product.json 内首项通过记录、product-cold.json；既有 E231 local.json。

## 当前工具与消费者覆盖

|环节|同源实现与证据|边界|
|---|---|---|
|卡片正文读取|evidenceNumber 在实际 assignment 目录解析为 artifactRef；readEvidenceBatch 使用真实 store/JSON pointer；六份规则实际送达|不让模型填写规则数值；不授予未送达来源资格|
|目录检索|searchRosterWorkflowSourceCatalogueV1；同 append-only 目录与查询去重，结果作为 metadata|本轮未触发，无改动，不重跑旧验证；目录不等于正文|
|最终审核|共享阶段 Schema/描述；普通回复和保存答同一运输投影；真实后继请求已捕获|只保存读笔记，判断仍待模型；事实矛盾校验未取消|
|作者首次/编辑/来源确认|E229 已有的完整 JSON 解码与其同产品来源确认/冷恢复证据保持|本轮不改变作者权限或改表；不以本次读阶段证据覆盖全部写入|
|实验工具参数|已有 source_schema 工具与七类 legacy 接口仍明确分开|probability、threat_exchange、bounded_arrival_control、bounded_unit_temporal、native_action、formation_scene、summarize_native_outcomes 并非本次卡片审核的可执行接口；未凭静态发现宣称计算错误或全已迁移|

没有重建房间/原断点，没有清计数、改军表、重新下载数据、安装或启动对局。当前 B2 待正式续审，不将本次工程通过算 P 子项完成。

## 同版真实续审结果

原 B2 PID87380 正常 exit0，原 Plan8 达到 ready_for_release；mechanicalBlockers/semanticIssues/activeWork/workflowBlockers/stoppedReviewDomains 均为空，六域审核完成。无 Plan/军表改动，无新对局。4 次真实 deepseek-flash 调用，新增 317492 units（输入312988、输出4504），Provider累计36.527秒；没有新 schema 失败或 local_contract_feedback。Teach 的两次提交含来源补读确认，不能都算格式纠错。原费用/失败记录保留；API未返回人民币金额，本表不捏造金额。

最终军表与公开Plan见 ticket-27-slice-272-B2-plan8-ready-2026-11-06.md。A2/B2/C/D 均有 ready 结果；它们包含历史工程修复，不等于同一版本从头无人干预稳定性已证。B2可选比较以有据保留结束，strategyImprovementProven=false，不宣称胜率或策略优于旧版。P0–P6仍3/7。
