# Ticket 25 / Slice 263 — 战场 token 专属图标与阵营归属显示

Date: 2026-09-23
Status: plan frozen (section A); implementation and report follow in later sections.

## A. 冻结计划（实施前编号方案）

### A1. 真实缺陷

r35 截图（A-A 真实对局）中 Zerg 家里的青蓝色圆环位于世界坐标约
16.148,6.228 英寸。该对象是 token `asset:1:creep_token_place:2`
（tokenKind `creep_tumor`，createdByPieceId `player2-raptor`），权威
`officialBattlefieldAssetBindings` 记录 sideKey `player2`。但：

1. `packages/client-domain/battlefield-presentation-v1.mjs` 的 `areaFrom`
   只投影几何与 label，丢弃 tokenKind / markerRole / 阵营归属；
2. `apps/starcraft-tmg-expo/components/battlefield/authoritative-battle-workspace.tsx`
   的 `areaGlyph` 把所有 token 固定画成青蓝色（`#22d3ee`），与 player1 同色系，
   视觉上把 player2 的菌毯瘤伪装成友军/中立物体。

### A2. 正式生产中可能出现的 token 与 marker 类型调查

token（来源：`packages/product-composition/official-battlefield-asset-family-adapter-v1.mjs`
的 effectKind→tokenKind 路由 + `packages/source-data/official-battlefield-asset-component-profile-v1.mjs`
的官方组件尺寸证据）：

| tokenKind | 物理底盘 | 来源能力 | 阵营来源 |
| --- | --- | --- | --- |
| `creep_tumor` | round 28mm | Creep Spread / Excrete Creep（Zerg） | binding.sideKey + createdByPieceId |
| `shade` | round 40mm | Psionic Transfer（Protoss Adept） | 同上 |
| `force_field` | round 80mm | Force Field / Solid-Field Projectors（Protoss Sentry） | 同上 |
| 未知未来 tokenKind | 任意 | 未来规则扩展 | 可能缺失 → 必须中性渲染 |

marker（`packages/rule-atoms/official-battlefield-token-marker-rules-kernel-v1.mjs`
的 MARKER_KINDS + 各 Adapter 实际写入的 markerRole）：

- markerKind：`activation`、`faction_indicator`、`first_player`、`mode`、
  `zone_of_influence`（l_corner 角标，physicalPresence:false）。
- 生产 markerRole：`reserve_deploy_beacon`（Warp Conduit 部署信标）、
  `mass_recall`（单位生命周期 Adapter）、`mission_marker_control`、
  `special_ability_area`、`movement`（activation）、`burrowed`（mode）、
  `entry_corner`（zone_of_influence）。
- 棋盘/任务 marker：`board.centerMarkers`（任务目标，带 radius/label）、
  `board.missionMarkers`、`board.effectMarkers`、
  `state.officialMissionMarkerPlacement.missionMarkers`（编号 + affinity neutral）。

阵营数据通路核查：`officialBattlefieldAssetBindings` **不在**
`packages/client-domain/viewer-projection-v3.mjs` 的浏览器投影白名单中，
UI 在生产中看不到 binding。但 `board.tokens` 行自带 `createdByPieceId`
（pieces 投影含 sideKey），`board.markers` 行自带规则写入的 `sideKey`。
因此前端投影无需任何后端接口变更即可解析归属：
marker 自身 sideKey（规则声明）→ binding.sideKey（存在时，如未过滤投影）
→ createdByPieceId 对应 piece.sideKey → null（未知，中性渲染并记录诊断）。

### A3. 素材来源与可分发情况

- 仓库已有素材：`assets/client/battlefield/maps/*`（地图艺术，项目自有生成）、
  单位头像/语音（unit-comms、voice）——**没有**任何 token 图标素材；
  单位头像按任务要求不得当作 token 使用。
- 官方游戏图标（Blizzard StarCraft 1/2 的 creep tumor、shade、force field
  图标/模型贴图）：受 Blizzard 版权保护，不可再分发，本仓库亦无授权副本，
  不采用。
- 结论：按游戏视觉语言绘制**原创代码矢量图标**（react-native-svg 图元）：
  - `creep_tumor`：Zerg 紫色有机瘤体——不规则团块 + 深色胞核 + 放射状菌丝；
  - `shade`：Protoss 灵能投影——半透明青色菱形幽影 + 核心光点 + 拖尾；
  - `force_field`：Protoss 能量力场——蓝色六边形屏障 + 内层能量纹；
  - 未知 token：中性石板灰圆角菱形 + `?`，明确通用，不冒充任何阵营；
  - marker：部署信标（菱形 + 扩散弧）、mass_recall（回旋箭头）、
    faction_indicator/mission 控制（旗帜）、任务目标（编号圆盘）、
    未知 marker 保留现有琥珀色中立十字线。

### A4. 设计约束

- 图标视觉尺寸与真实物理尺寸分离：规则底盘边界（真实 footprint 的
  ellipse/rect 描边）原样保留；图标以固定视觉半径画在中心，不随底盘缩放，
  小底盘 token（28mm 菌毯瘤）与大底盘（80mm 力场）图标同样易辨识。
- 阵营表达：图标外圈环用阵营色（P1 `#38bdf8` / P2 `#ef4444` /
  未知 `#94a3b8`），图标下方叠加短名称标签（如 `CREEP TUMOR · P2`），
  名称即可见的可访问说明；SVG 元素带稳定 `id` 供测试与辅助技术定位。
- 归属解析失败的 token/marker：中性渲染 + 诊断
  `token:<id>:ownership_unknown`，绝不默认友军色。
- 保持 Slice262 威胁 UI 全部能力与交互（v2 wireframe、focus solo、
  advanced layers、Show/Hide 总开关），不改 threat 代码路径。
- 只改：`battlefield-presentation-v1.mjs`（areaFrom 归属/类型投影）、
  `battlefield-presentation-v1.d.mts`（类型）、
  `authoritative-battle-workspace.tsx`（绘制）、回归测试与验证脚本、文档。
  后端 Rules / 房间 / viewer 投影白名单 / 冻结产物一律不动。

### A5. 编号步骤

1. Slice manifest + 本计划冻结（独立 commit）。
2. 扩展 `apps/starcraft-tmg-expo/lib/level3/__tests__/battlefield-presentation-v1.test.ts`：
   r35 缺陷形状（`asset:1:creep_token_place:2` + createdByPieceId→sideKey）
   的投影回归断言。
3. 安装工作树 Expo 依赖；运行聚焦 vitest → **先红**（真实复现投影层缺陷）。
4. 编写 `scripts/verify-ticket-25-slice-263-token-icons-browser-v1.mjs`：
   复用 262 harness 架构（git archive 基线后端 + 字节校验 + 真实 Chromium），
   fixture 局面含 r35 形状 token（creep_tumor×2 阵营各一、shade、force_field、
   未知 kind）、reserve_deploy_beacon/mass_recall/mission 控制 marker 与编号
   任务目标；桌面 1500×1050 与窄屏 390×844 截图与 DOM/几何断言。
5. 修复前运行浏览器验证 → **先红**（捕捉青蓝色 token 缺陷截图证据）。
6. 实施投影修复 + 类型 + UI 图标绘制。
7. 代码改变后每道聚焦门禁仅运行一次：tsc → vitest → 浏览器验证；
   若失败最多三轮修复。
8. 中文截图索引与报告（本文档 B/C 节），独立 commit；不合并、不推送。
