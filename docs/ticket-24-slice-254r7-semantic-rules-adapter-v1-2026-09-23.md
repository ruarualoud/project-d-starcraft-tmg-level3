# Ticket 24 / Slice 254-R7 — 语义地图 Rules 适配器验收总结(2026-09-23)

## 断点续作说明

本任务从未提交的断点文件
`packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs`
(817 行,语义几何→Rules 集成缝)续作,未丢弃任何既有改动。断点已具备:绑定→0.25
英寸轴对齐 cell 光栅化编译、分类表、ramp→高地接入点、类间分离/接入拓扑/空间可达
性认证链。本次补齐:cell 级空间查询 API、预览认证策略、20 图独立语义数据与验收证
据。

## 交付清单

1. **19 张官方经典地图的独立语义地形绑定**
   (`content/competitive-map-semantic-geometry/*-semantic-geometry-v1.mjs`,
   注册于 `index-v1.mjs`)。每张图的几何派生自该图自己已审定的源拓扑记录(每个元素
   实例的中心/尺寸/旋转 + 逐元素确定性不规则轮廓),不是同一模板:门禁 C1 证明 20
   张图两两几何签名互不相同,C2 证明类混合分布真实多样。Lost Temple 保留 254-R6
   蒙版描边绑定,不动。每张绑定的 review 块如实披露来源(topology 锚定、非美术蒙
   版描边)、排除项(visual_only 元素)与全部修正(Blue Storm 峡谷双臂拆分、坡道朝
   向净空空隙搜索)。
2. **适配器空间查询 API**(`official-competitive-map-semantic-rules-adapter-v1.mjs`):
   - `querySemanticMapTerrainEffectV1`:点的地形效果(移动/放置阻挡、视线、 elevation、
     站立面);
   - `evaluateSemanticMapMovementLegalityV1`:路径合法移动(不可通行 cell 阻挡路径与
     终点、高地只能经声明坡道跨越、草地/掩体从不阻挡移动);
   - `evaluateSemanticMapLineOfSightV1`:cell 级 LOS(结构墙体挡视线;水面/虚空从不
     挡视线只挡移动;草地跨区域断视线、区域内观察者除外;高地体阻断地面间视线、被
     支撑表面排除)。官方 kernel 对 grass/impassable/ramp 三类是 deferred(生产隔
     离),这些语义由集成缝持有并如实标注 `adapter_spatial_query_semantic_geometry`,
     不冒充 kernel 权威。
3. **Lost Temple 真实验收**(门禁 A 组,11 项):语义水面实际挡住跨湖合法移动
   (A1),且同一绑定删去水面后同一路径合法(负对照 A2);湖内放置非法(A3);同一
   条跨湖线 LOS 保持可见——移动与视线是同一区域的两种独立语义(A4);神庙墙体同
   时挡 LOS(A5)与移动(A6);北高地未经坡道的跨越被拒绝(A7),经声明坡道进入合
   法且终点为高程 surface(A8);草地断视线不挡移动(A9),草地内观察者除外(A10);
   中央神庙高地体阻断地面间视线、被支撑单位豁免(A11)。
4. **20 图任务可达性与底盘通行校验**(门禁 B 组):每张图独立通过绑定校验、类间分
   离、编译与认证;可达性审计覆盖该图部署区入场、对抗两侧连通与全部任务区域目标,
   五种现役底盘(32/40/50/80mm 圆底、40x100mm 矩形底)全部可入场两侧;证书与审计
   哈希逐图记录在机器可读报告中。
5. **代表性截图**(`browser-evidence-254r7/`,桌面 1500x1050 与 390x844 触屏各 5
   张):Lost Temple(BW 丛林,蒙版描边)、Circuit Breakers(BW 平台)、Destination
   (BW 荒地)、Metalopolis(SC2 科技)、Abyssal Reef(SC2 异星)。每张断言渲染
   glyph 数等于绑定审定区域数、窄屏无横向溢出。
6. **机器可读报告**:`rules-adapter-report.json`(验收与认证全量)、
   `topology-authoring-report.json`(19 图创作来源)、`map-gallery-report.json`(截
   图 sha256)。

## 关键发现(High,如实披露,未掩盖)

**Lost Temple 西南收口(mask 实测约 1.3–2.0 英寸)只有 round_32mm 一种现役底盘能
完成对抗两侧地面连通;40mm 及以上失败。** 这是美术真实几何(254-R6 蒙版描边,
容差 ±16 归一化单位)与 0.25 英寸保守 cell 量化的叠加结果;旧编译器当年靠"拓宽车
道"让全部底盘通过,语义几何禁止虚构地形,因此证书内的底盘矩阵如实记录每底盘连通
性。19 张拓扑锚定图保持五种底盘全连通(strict universal)。适配器预览认证策略
(`semantic_map_preview_certification_v1`)的底线是:全部底盘可入场两侧、全部任务
目标至少一种现役底盘可达、至少一种现役底盘连通两侧——20 图全部满足。后续建议:
对收口处做一次美术蒙版复测(可能在容差内放宽),或由规则层裁决大底盘通行;集成
(Codex)决定是否在正式任务几何权威下采用不同策略。

## 集成缝(交 Codex)

- 语义绑定目录:`createOfficialCompetitiveMapSemanticGeometryCatalogueV1`(20/20
  authored);
- 编译/认证/查询:`compileOfficialCompetitiveMapSemanticRulesGeometryV1`、
  `certifyOfficialCompetitiveMapSemanticTerrainV1`(产出 board rows、height-tier
  ledger rows、special terrain agreement、底盘矩阵)、三个空间查询函数;
- kernel 待接收:grass/impassable/ramp 三类的 LOS/移动语义目前在适配器层,证书字段
  `lineOfSightGeometry: "compiled_cell_geometry_adapter_los_v1"` 标明现状。

## 门禁

- `node scripts/verify-ticket-24-slice-254r3-semantic-map-geometry-v1.mjs`(因目录状
  态变化做了最小维护:20/20 authored、未知 seed 探针更新)——通过;
- `node scripts/verify-ticket-24-slice-254r7-semantic-rules-adapter-v1.mjs`——
  20/20 通过;
- `node scripts/verify-ticket-24-slice-254r7-map-gallery-browser-v1.mjs`——
  10/10 通过。

无 Provider 调用、无 Room 状态修改、无官方源刷新、无运行时像素推理;
`trainingTruth: false` 全程保持。

## Scoped commits

1. `777ed2d` — 19 图拓扑锚定语义绑定 + 离线创作工具;
2. `f586e68` — 适配器空间查询 + 预览认证策略 + 254r7 验收门禁 + 254r3 维护;
3. `3286b1f` — 代表性图集浏览器截图门禁。
