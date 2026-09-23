# Ticket 25 / Slice 263 — 战场 token 专属图标与阵营归属显示

Date: 2026-09-23
Status: closed — all three named gates pass once at the final state (tsc exit 0;
vitest 8/8; real-browser journey 11 checks / 5 screenshots, reportHash
`6e3412da…`). One repair round was used (threat-journey interaction fix), plus
screenshot-framing iterations of the new script; no product-code change was
needed after the first green run.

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

## B. 实施记录

### B1. 真实复现（修复前）

- 投影层：新增 r35 缺陷形状的 vitest 回归（`asset:1:creep_token_place:2` +
  createdByPieceId `player2-raptor` + binding sideKey `player2`），修复前
  运行 **失败**——投影里完全没有 `assetKind` / `sideKey` /
  `ownershipResolvedBy` 字段（其余 7 个既有测试不受影响）。
- 浏览器层：修复前完整跑了一次真实浏览器验证
  （`TICKET25_263_BUILD_TAG=defect-before`）：r35 token 按权威坐标
  16148/6228 与真实 28mm 半径渲染成立，但专属图标断言按预期失败；
  缺陷截图证实所有 token 都是同一种青蓝圆环、所有 marker 都是琥珀色
  十字线，无任何类型或阵营区分。缺陷证据（git-ignored）：
  `build/ticket-25-slice-263-token-icons-browser-v1-defect-before/browser-evidence/failure.png`
  （sha256 `1a89cf1dca1d31ddc67ee4138ebb7e9c56aa99e405cc84745022f6482e7d3cee`）。

### B2. 修复内容（只动前端投影 / 绘制 / 类型 / 回归）

1. `packages/client-domain/battlefield-presentation-v1.mjs`
   - 新增 `ownershipFrom`：按 **asset binding（存在时）→ marker 行自身
     sideKey（规则声明）→ createdByPieceId 对应 piece.sideKey → null**
     的优先级解析阵营。生产浏览器 viewer 投影会过滤掉
     `officialBattlefieldAssetBindings`（已核实不在
     `viewer-projection-v3.mjs` 白名单），因此真实房间走的是
     creator-piece 通路；binding 通路在未过滤投影（如测试/Battle Lab）
     中保持优先。
   - `areaFrom` 现在为 token/marker 投影 `assetKind`（tokenKind，或
     markerRole/markerKind/mission_objective）、`sideKey`、
     `ownershipResolvedBy`；任务目标行 label 变为 `objective <编号>`。
   - 归属解析失败：token 与阵营类 marker 记录诊断
     `<kind>:<id>:ownership_unknown`；天然中立的棋盘/任务 marker 不报。
   - 几何逻辑（footprint 优先、fail-closed 诊断）零改动。
2. `packages/client-domain/battlefield-presentation-v1.d.mts`
   - `BattlefieldAreaV1` 增加 `assetKind` / `sideKey` /
     `ownershipResolvedBy` 三个字段类型。
3. `apps/starcraft-tmg-expo/components/battlefield/authoritative-battle-workspace.tsx`
   - `areaGlyph` 按 kind 分派：token → `tokenAreaGlyph`，marker →
     `markerAreaGlyph`，terrain 路径原样保留。
   - token：**规则底盘边界保留**（真实 footprint 的 ellipse/rect，白色
     虚线 + 归属色淡填充），图标以固定视觉半径（1000 milli-inch，约 2
     英寸）画在中心，**与物理尺寸分离**；阵营环 P1 蓝 `#38bdf8` / P2 红
     `#ef4444` / 未知灰 `#94a3b8`；图标下方可见名称标签
     （`CREEP TUMOR · P2` 等，即可访问说明）。
   - 专属图标（原创代码矢量，依据游戏视觉语言；官方 Blizzard 图标不可
     再分发，见 §A3）：`creep_tumor` 紫色有机瘤+胞核+放射菌丝；`shade`
     青色灵能菱形幽影；`force_field` 蓝色六边能量屏障；未知 tokenKind
     中性灰圆角菱形+`?`，绝不冒充友军。
   - marker：`reserve_deploy_beacon` 信标（菱形+扩散弧）、`mass_recall`
     回旋箭头、`mission_marker_control` 旗帜（均随阵营色）、编号任务
     目标圆盘（琥珀中立）；无几何的未知 marker 保留琥珀十字线；有几何
     的中立区域 marker 渲染不变。
   - 图例行补充 token 图例说明（中/英）。Slice262 威胁 UI 代码路径
     零改动。
4. 回归与验证
   - `apps/starcraft-tmg-expo/lib/level3/__tests__/battlefield-presentation-v1.test.ts`
     新增 r35 缺陷回归（binding 优先 / creator-piece / 未知归属诊断 /
     marker declared side）。
   - `scripts/verify-ticket-25-slice-263-token-icons-browser-v1.mjs`：
     自包含真实浏览器验证（git archive 基线后端 + 逐模块字节校验；
     服务方 API 不 import 本 slice 改动的两个投影文件，前端修复经
     worktree 导出 bundle 到达浏览器）。

### B3. 未触碰的边界

后端 Rules、房间、viewer 投影白名单、冻结产物、Provider、数据源均未
改动；无 Provider 调用、无费用；`trainingTruth: false` 不变；图标纯粹是
展示层，未在 UI 计算任何游戏事实，归属未解析时不发明阵营。

## C. 验证回执（最终状态各一次）

| 门禁 | 命令 | 结果 |
| --- | --- | --- |
| Expo 前端 TypeScript | `corepack pnpm@9.12.0 --dir apps/starcraft-tmg-expo exec tsc --noEmit` | exit 0 |
| 投影归属回归 | `corepack pnpm@9.12.0 --dir apps/starcraft-tmg-expo exec vitest run lib/level3/__tests__/battlefield-presentation-v1.test.ts` | 8/8 通过（含新 r35 回归） |
| 真实浏览器 token 图标旅程 | `node scripts/verify-ticket-25-slice-263-token-icons-browser-v1.mjs` | 11 checks / 5 截图，exit 0，reportHash `6e3412dac79faee706e85557afd66611c4ad5f31e043745fa849c85f8be381d6` |

浏览器验证环境：Chromium 151.0.7922.34（headed shell），桌面 1500×1050
与窄屏触屏 390×844，reduced motion，英文 locale，0 次控制台/页面错误。
修复过程中的一轮失败（威胁旅程交互与 v2 产品契约不符——v2 默认已武装
stationary fire，多点击一次等于关闭）只改了验证脚本的交互顺序，产品代码
在首次转绿后未再改动。

11 项断言：r35 坐标与 28mm 边界保留、四类 token 专属图标、阵营环跟随
权威归属（P2 红/P1 蓝/未知灰）、旧青蓝通用样式清零、归属名称标签、
marker 图标与任务目标编号、桌面特写、Slice262 威胁 UI 端到端仍可用
（Show→默认 stationary fire 线框渲染→Hide）、窄屏图标与阵营、窄屏
特写、无浏览器错误。

## D. 截图索引（中文）

最终证据目录（git-ignored）：
`build/ticket-25-slice-263-token-icons-browser-v1/browser-evidence/`，
机器可读报告 `../browser-report.json`（含逐图 sha256 与说明）。

| 文件 | sha256（前 16 位） | 内容 |
| --- | --- | --- |
| `01-desktop-token-overview.png` | `f126e755446f2352` | 桌面全景：四类 token 专属图标同屏——P2 菌毯瘤（紫瘤+红环）、P1 幽影（青菱形+蓝环）、P1 力场（蓝六边）、未知 token（灰菱形+?）；信标（P2 红）、mass recall（P1 蓝）、5 号任务目标圆盘可见 |
| `02-desktop-creep-zoom.png` | `7cff60225a14b39e` | 桌面 200% 放大 r35 缺陷位置：修复前这里的青蓝圆环现为紫色菌毯瘤图标 + P2 红色阵营环 + 白色虚线 28mm 真实底盘 + “CREEP TUMOR · P2” 标签；FORCE FIELD · P1 与 OBJECTIVE 5 同框 |
| `03-desktop-threat-still-works.png` | `4b599b77bd788842` | 桌面：选中己方 Marine 后 Slice262 v2 威胁 UI 完整可用——stationary fire 线框威胁环、图例、模式条与高级图层默认关均在位 |
| `04-narrow-token-overview.png` | `4fb80fcbd3a9f671` | 窄屏 390px 全景：战场完整留在首屏视口内，token 图标与阵营环在移动布局下可辨识 |
| `05-narrow-creep-zoom.png` | `dd5b3d593b582d4e` | 窄屏 200% 放大 r35 位置：小屏下图标、P2 红环、白色虚线真实底盘与 “CREEP TUMOR · P2” 标签清晰可读 |

修复前缺陷证据（同一 fixture、修复前代码）：
`build/ticket-25-slice-263-token-icons-browser-v1-defect-before/browser-evidence/failure.png`
——所有 token 同一青蓝圆环、无类型无阵营，即 r35 真实缺陷的等价复现。
