# Ticket 27 / Slice 272 / P4 — 中央先行动对照交给军表作者

本项从隔离 r8 的已保存草案和原生控点回执开始，使用正式 Workspace Run、证据存储、精确路径读取、角色执行器及请求编码。作者工单只处理“阶段先行动次序是否改变中央首队和 Tech Lab 使用触发”。原接受版仍保留，未恢复生产工作流。

| 环节 | 正式产品证据 |
| --- | --- |
| 来源核验 | 军表、规则、地图和冻结状态绑定到同一 r8。条件对照取两条已有分支，实际第 5 点读数取原生回执。 |
| 请求组装 | 工单直接声明两项来源依赖。产品按编号 36 读取五个原生字段，按 37 读取同父态、骰组、先动次序和对手只跳过的比较条件。Prompt 不交付读数之外的敌方单位信息。 |
| 一次离线代答 | 继续让首支 Marine 优先走常规中央路线。只有合法使用 Tech Lab 且能改变控点或补位才支付。两种先动顺序在无干预条件下均到达，控制窗口与实际得分仍分开。真实阻路、交火或争夺 Supply 变化时重查。 |
| 正式保存 | 产品执行器实际接收代答，保存 `retain`，工作单到 `evidence_ready`。新实例冷读得到同一结果，军表、Plan 哈希及草案地址一致。 |

首次预备时，验收工单只提到证据主题，漏声明已经定位的来源依赖。产品按标准仅开放目录检索。该次在任何代答前结束，保留预备请求。第二份工单使用正式依赖声明，仅需一次角色回复。生产代码未改。

当前证据支持有理由保留同一策略，未证明策略收益提高。未向任何 Provider 发请求，未重算 Native、不建房。P0–P6 仍为 3/7。独立模型正式生成、Teach 在正式生成中的完整闭环、策略效果对照、最终报告及约定分组仍待。

- [实际脱敏 Prompt 与编码正文](../build/slice272-p4-r8-first-actor-author-handoff-20261122/scoped-author/author-1.request.public.json)
- [一次 Codex 代答](../build/slice272-p4-r8-first-actor-author-handoff-20261122/scoped-author/author-1.reply.public.json) · [产品存档结论](../build/slice272-p4-r8-first-actor-author-handoff-20261122/scoped-author/author-result.public.json)
- [实际读取字段](../build/slice272-p4-r8-first-actor-author-handoff-20261122/scoped-author/evidence-delivered.public.json) · [冷恢复校验](../build/slice272-p4-r8-first-actor-author-handoff-20261122/scoped-author/verification.json)
- [首次预备及范围差异](../build/slice272-p4-r8-first-actor-author-handoff-20261122/preparation-only.json) · [原 Native 对照](ticket-27-slice-272-p3-r8-first-actor-counterfactual-2026-11-22.md)
