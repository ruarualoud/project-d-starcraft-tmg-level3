# Ticket 24 / Slice 254-R8-5 — R8-4 十七图 Rules↔Web 同版接线门

2026-09-25。R8-3 的三图 PoC 同版接线门推广到 R8-4 全部 17 张经典图
(`content/competitive-map-semantic-geometry/r8-maps/`):每张已提交内容模块
经官方契约工厂 → Rules 适配器真实点/移动/视线查询,并由**真实 App 组件**
SemanticMapTerrainLayer(react-native-web harness)渲染同一绑定,
`window.__bindingHash` 双侧一致、区域字形数 ≥ 区域数、DOM 投影探针
≤1.5px;每图桌面 1500×1050 与 390×844 触屏三态截图(规则叠加/原图/详情)。

## 结果

- **PASS 85/85 检查、102 截图、0 浏览器错误**;reportHash `eeafd044…7202ea0c`。
- 证据:`build/ticket-24-slice-254r8-5-same-version-wiring-r8-4-v1/`(报告 +
  harness + browser-evidence/)。
- 门脚本:`scripts/verify-ticket-24-slice-254r8-5-same-version-wiring-r8-4-v1.mjs`
  (地图清单运行时枚举;tap 目标=运行时选紧凑区域;无 impassable 的
  Circuit Breakers 走移动+视线查询旁路)。
- 附带修复:R8-4 图门报告改为**合并不覆盖**(单图运行不再抹掉其它图的
  既有结果;`verify-ticket-24-slice-254r8-4-map-gate-v1.mjs`)。

## 收敛记录(如实)

门 harness 迭代 5 轮,全部是**测试吊架自身缺陷**,逐轮有诊断与验证:
① tap 目标太小不可点(改紧凑度+面积下限);②③ Metalopolis 纪念碑 bbox
中心落在孔洞/凹缘,换环内侧点仍未中;④ React 状态沉降竞态(瞬读
isVisible 误报);⑤ Ohana 台面灌木字形在桌面视口之外(板面超高),
`scrollIntoViewIfNeeded` 后通过。超 3 轮,按纪律明示:被测产品代码
(component/绑定/适配器)零改动,所有修复都在门脚本。

## 边界

本门证明 Rules 适配器与 Web 显示层同冻结版本;**Room 后端与 Agent 侧
接线仍是 Codex 集成范围**,本片不碰。LT tabletop-adjusted 保持
`proposal_pending_user_review` 不进显示。0 Provider、0 凭据、0 Room 变更、
trainingTruth false。
