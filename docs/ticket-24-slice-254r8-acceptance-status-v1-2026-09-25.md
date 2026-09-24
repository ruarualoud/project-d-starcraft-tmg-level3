# Ticket 24 / Slice 254-R8 — 地图验收状态机读登记(fail-closed)

2026-09-25。把分散在各门禁报告里的公平性结论收敛成一份**机器可读**的
逐图验收状态,供 Codex 集成与人类裁决直接消费。

## 机制

`scripts/support/ticket-24-slice-254r8-acceptance-status-v1.mjs`:对 20 张
经典图(PoC 3 + R8-4 17)从已提交绑定 + tabletop 适配器部署/任务区确定性
重算 base-aware 拓扑公平签名(纯离线,无浏览器、无 Provider),导出
`content/competitive-map-semantic-geometry/r8-maps/acceptance-status-v1.mjs`
(`R8_MAP_ACCEPTANCE_STATUS_V1`,冻结,含 bindingHash 回指)。

状态分级(fail-closed):
- `isolated_hard_fail`:存在换席不对称可达硬失败(恰一方可达)→
  **隔离,不得进入正式对局**,等美术/任务裁决。
- `preview_passed_with_advisories`:无硬失败,但 advisory 区间有越界。
- `preview_passed`:无硬失败且 advisory 全在区间内。

## 当前状态(20/20)

| 状态 | 图 |
|---|---|
| isolated_hard_fail(9) | lost-temple、abyssal-reef、fighting-spirit、destination、shakuras-plateau、cloud-kingdom、antiga-shipyard、ohana、frost |
| preview_passed_with_advisories(9) | blue-storm、circuit-breakers、andromeda、daybreak、heartbreak-ridge、match-point、tau-cross、whirlwind、xelnaga-caverns |
| preview_passed(2) | metalopolis、python |

注意:此登记按冻结矩阵**从严统一归类**,比逐图进度文档更严格——
destination、fighting-spirit、abyssal-reef、lost-temple 在现行 portal 拓扑
模型下也各带 1-3 条不对称硬失败;此前逐图记录中它们以不同措辞存在
(诊断/待复核条目),本登记以同一算法重算为准,逐图文档中的措辞差异
以本登记为准修正。
lost-temple 的 tabletop-adjusted 提案仍 `proposal_pending_user_review`,
不改变 art-true 绑定的隔离状态。

报告:`build/ticket-24-slice-254r8-acceptance-v1/acceptance-status-v1.json`
(reportHash `1d1a80aa…9253008`)。

## 官方布局

9 张官方规则书布局保持独立命名空间,状态 `calibration_blocked_on_contract`:
校准几何+计数匹配+审图证据包+校准公平(0 硬失败)齐备,但正式绑定工厂
要求 art 为在库资产,规则书扫描件不进 assets/——合同放宽或专门校准通道
属 Codex 集成裁决。

## 边界

本登记是预览/校准验收,不是产品准出;Room/Rules/Agent 同版接线的
Room/Agent 侧、部署卡坐标接入、五张隔离图的裁决,均不在本片。
