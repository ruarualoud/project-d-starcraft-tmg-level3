# Ticket 24 / Slice 254-R8 — 美术对齐地形分区完整方案(v1,2026-09-23)

> 本文档是**纯方案文档**。本轮不修改任何生产地图几何、不改规则、不伪造任何
> 通过结论、不调用付费 Provider、不读凭据、不提交 commit。文档冻结后再按
> §7 的 Slice 清单逐片实施。

## 0. 用户否决与本轮范围

用户已否决当前 19 张 topology-anchor 地图的语义地形覆盖层:它们只是按拓扑元素
足迹在地图上画出的圆/多边形,没有匹配背景美术中的水域、悬崖、墙体、高地、
坡道与窄路的**真实轮廓**。Lost Temple 虽然是 mask-traced(254-R6),但存在
**高严重度**缺陷:西南收口实测约 1.3–2.0 英寸,五种现役底盘中只有
`round_32mm` 能贯通对抗两侧,`round_40mm` / `round_50mm` / `round_80mm` /
`rect_40x100mm` 全部失败(254-R7 如实披露,见
`docs/ticket-24-slice-254r7-semantic-rules-adapter-v1-2026-09-23.md` §关键发现)。

本轮(254-R8)产出完整方案,回答:如何对全部 20 张 SC1/SC2 地图做**真实图像
识别 → 人工校正 → 矢量化 → 规则属性标注**,并建立不再重蹈"topology anchor +
generic blobs"的验收与回归体系。

## 1. 现状审计(2026-09-23,只读检查)

### 1.1 资产与产物链

- **20 张地图种子**:`packages/product-composition/official-competitive-map-seed-catalogue-v1.mjs`
  (10 张 Brood War + 10 张 StarCraft II;交战规模 Skirmish 36×36in /
  Standard 54×36in / Grand Offensive 72×36in)。
- **背景美术**:`assets/client/battlefield/maps/brood-war/`(12 个 PNG,含
  fighting-spirit / lost-temple / blue-storm 的历史版本)与
  `assets/client/battlefield/maps/starcraft-2/`(10 个 PNG)。每张绑定声明
  自己的美术像素尺寸,例如 Lost Temple 1536×1024、Metalopolis 1774×887。
  美术为 generated-original 绘画风格,类边界多为软渐变。
- **语义几何契约**:`packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs`
  (`SEMANTIC_TERRAIN_CLASSES_V1` = impassable_water / impassable_void /
  impassable_structure / standable_high_ground / cliff_edge / ramp_access /
  grass_sight / ordinary_cover;多边形+孔洞、开放折线、连接路径;
  归一化 [0,1000]² ↔ 美术像素 ↔ 英寸 三重投影与对齐收据)。
- **20 个语义绑定**:`content/competitive-map-semantic-geometry/*-semantic-geometry-v1.mjs`
  (Lost Temple 为 mask-traced v1.1.0 / 37 区域;其余 19 张为
  `scripts/support/ticket-24-semantic-topology-authoring-v1.mjs` 从各图拓扑
  记录派生的 topology-anchor 轮廓)。
- **离线分割工具(已有,可复用)**:
  `scripts/support/ticket-24-semantic-segmentation-v1.mjs`(pngjs 解码、k-means
  颜色聚类、Sobel 边缘、亮度纹理、连通域、Moore 描边 + Douglas-Peucker
  矢量化、ASCII 审阅图、确定性 seed;254-R6 已用它产出 Lost Temple 蒙版)。
- **Rules 适配器**:
  `packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs`
  (绑定 → 0.25 英寸轴对齐 cell 光栅化编译;`querySemanticMapTerrainEffectV1` /
  `evaluateSemanticMapMovementLegalityV1` / `evaluateSemanticMapLineOfSightV1`;
  `certifyOfficialCompetitiveMapSemanticTerrainV1` 产出底盘矩阵)。
- **可达性门禁**:
  `packages/product-composition/official-competitive-map-spatial-reachability-v1.mjs`
  (部署区入场、对抗两侧连通、任务区域目标;五种现役底盘)。
- **UI 层**:`apps/starcraft-tmg-expo/components/battlefield/semantic-map-terrain-layer.tsx`
  (覆盖层,投影已于 2026-09-23 修复 letterbox 缺陷)、
  `semantic-map-terrain-editor.tsx`(桌面地形编辑器,`editor_preview_only`)。
- **既有报告**:`docs/ticket-24-slices-254r3-254r5-semantic-map-terrain-reset-v1-2026-09-22.md`
  (R6 分割修复)、`docs/ticket-24-slice-254r7-semantic-rules-adapter-v1-2026-09-23.md`
  (19 图拓扑锚定 + 适配器验收,含 Lost Temple 底盘缺陷披露)。
- **既有证据**:`build/ticket-24-slices-254r3-254r5-semantic-map-terrain-reset-v1/`
  (segmentation/ 全套蒙版、rules-adapter-report.json、
  topology-authoring-report.json、浏览器截图)。

### 1.2 被否决产物的根因

1. **19 张 topology-anchor 绑定**:轮廓从拓扑元素的旋转足迹 + 确定性扰动生成
   (见 `metalopolis-semantic-geometry-v1.mjs` 头注:"TOPOLOGY-ANCHORED … not
   art-mask traced"),本质是"按锚点画 blob",从未读取过美术像素。
2. **Lost Temple 的底盘缺陷是真实几何与保守量化的叠加**:254-R6 蒙版描边
   (容差 ±16 归一化单位 ≈ 0.86in)+ 0.25in 保守 cell 量化,把西南收口量到
   只有 32mm 底盘能过。旧编译器当年靠"拓宽车道"让全部底盘通过——这正是
   本方案明令禁止的**悄悄扩路**。
3. **预览认证底线过低**:`semantic_map_preview_certification_v1` 只要求
   "至少一种现役底盘连通两侧"(`official-competitive-map-semantic-rules-adapter-v1.mjs:755-770`),
   用户明确要求五种现役底盘全部验证,禁止"至少一种可通"作为通过。

## 2. 方案总原则(对应否决意见,逐条承诺)

### 2.1 先图像识别、再人工校正、再矢量化、最后才填规则属性

对每张地图的执行顺序**固定**为:

1. 对该图背景 PNG 做真实图像识别/分区(像素级候选蒙版);
2. 人工在审阅工具中校正分区(合并、拆分、重划边界、标记歧义);
3. 将**人工确认后**的分区矢量化(带孔多边形 / 开放折线 / 连接路径);
4. 最后由人工为每个矢量区域标注规则语义属性。

**禁止**以 topology anchor + generic blobs 代替美术轮廓。拓扑记录只允许作为
审阅参考图层(例如"此处拓扑声称有 ramp,请在美术上确认其开口位置"),绝不
作为轮廓来源。254-R7 的
`scripts/support/ticket-24-semantic-topology-authoring-v1.mjs` 路线整体废弃
(见 §9)。

### 2.2 像素/美术分区层与规则语义层严格分离

绑定数据结构分为两层,各自独立版本化:

- **Layer A — art-partition(美术分区层)**:从像素识别 + 人工校正得到的
  "真实视觉轮廓"集合。每个分区记录:来源(算法版本 + 参数 + 人工修订记录)、
  蒙版哈希、矢量轮廓、视觉类别(如水色区域、植被区域、崖壁带、暗色区域),
  **不含任何规则语义**。
- **Layer B — rules-semantics(规则语义层)**:人工把 Layer A 的每个分区
  映射为 `SEMANTIC_TERRAIN_CLASSES_V1` 之一:impassable_water /
  impassable_void / impassable_structure / standable_high_ground /
  cliff_edge / ramp_access / grass_sight / ordinary_cover,或
  **visual_only**(只渲染、不进规则)。映射是显式的人工决定:同一条真实
  轮廓可以被标成水域(挡移动不挡视线)、结构墙(既挡移动又挡视线)、
  暗色区域(可能标成 void,也可能经人工判断只是丛林阴影而留在 grass_sight
  内——254-R6 已记录过此类歧义)。允许人工把一个大分区拆成多个语义区域,
  或把多个分区合并为一个区域;每一次拆/合都写入审阅记录。

两层的工程含义:美术层变化(重画背景、换版本图)不自动改变规则;规则语义
调整(例如把某片植被从 grass_sight 改为 visual_only)不修改美术轮廓。绑定
哈希分记 `artPartitionHash` 与 `rulesSemanticsHash`,回归门禁分别监控。

## 3. 可执行流水线(20 张图通用)

流水线全部离线运行,产物是静态 build asset;运行时像素推理仍然禁止。每步
产物落盘到 `build/ticket-24-slice-254r8-art-aligned-segmentation-v1/<seedId>/`,
全部 sha256 记录。

### 3.1 图像预处理

- 用 repo 本地 `pngjs` 解码(沿用 254-R6 做法,零新依赖);
- 记录源图 sha256、像素尺寸、与绑定声明的 transform 一致性校验;
- 生成归一化预览(棋盘格 alpha 展开、直方图均衡辅助视图),不改变识别
  所用的原始像素;
- 输出:`source-copy.png`(字节一致副本)+ `preprocess-report.json`。

### 3.2 候选分割(确定性 CV,主路线)

扩展现有 `ticket-24-semantic-segmentation-v1.mjs` 为 v2:

- k-means 颜色聚类(k 按图自适应,seed 固定);
- Sobel 边缘强度图 + 亮度纹理图(区分平滑水面与粗糙地面);
- 每张图产出**候选视觉类别蒙版**(水色、植被、亮色地面、石质/墙体、
  暗色区域),候选命名仅为审阅提示,不含规则语义;
- 全部参数写入 `segmentation-params.json`,同一输入必须逐位复现。

### 3.3 连通域与边缘

- 对每个候选蒙版做连通域分析,产出每域的面积、质心(美术像素 + 归一化
  双坐标)、外接范围;
- 边缘图与连通域联合产出**候选边界折线**(Moore 描边);
- 产出 ASCII 审阅图 + 候选边界叠加 PNG(沿用 254-R6 已验证的呈现方式);
- 小于阈值的碎域不丢弃,列入 `small-components.json` 由人工决定
  (254-R6 的"矿物斑点"教训:排除决定必须显式记录)。

### 3.4 矢量化

- 对人工确认的分区做 Douglas-Peucker 简化(ε 按图面物理尺寸折算,默认
  控制在 ≈0.25in 等效像素以内),保留孔洞;
- 崖壁类输出开放折线,坡道/通道开口输出连接路径;
- 每个顶点走归一化 ↔ 美术像素 ↔ 英寸三重投影并写对齐收据(沿用
  `createSemanticGeometryAlignmentReceiptV1` 机制,逐图采样全顶点 + 边中点);
- 输出 Layer A 绑定草稿(`artPartitionHash`)。

### 3.5 人工审阅工具

在现有浏览器截图门禁的 harness 模式上演化一个**离线审阅台**(不进运行时
产品):并排显示原图 / 分区蒙版 / 候选轮廓叠加,支持:

- 逐分区接受 / 拒绝 / 重命名视觉类别;
- 手工增删顶点、重划边界、拆分/合并分区;
- 标记**歧义区**(软渐变、阴影、遮挡)并写明当前取舍;
- 导出修订记录 `review-log.json`(谁、何时、改了哪个分区、理由)。

审阅台是离线创作工具,与运行时 UI 组件分开;复用
`semantic-map-terrain-layer.tsx` 的投影与类着色逻辑,避免第二套投影代码。

### 3.6 规则属性标注(Layer B)

- 人工为每个确认分区标注 `semanticClass`(含 `visual_only`);
- cliff_edge 必须声明其环覆盖的 standable_high_ground;ramp_access 必须
  链接到具体 cliff_edge,并标注开口位置的美术锚点;
- 输出 Layer B 绑定(`rulesSemanticsHash`),经
  `createOfficialCompetitiveMapSemanticGeometryBindingV1` 校验、类间分离审计
  后才算完成。

### 3.7 版本与来源

- 每图绑定版本独立递增;`review.method` 如实记录(art_mask_traced /
  cv_candidate_human_reviewed;禁止再出现 topology_anchored);
- 记录源图 sha256、分割工具版本与参数哈希、审阅记录哈希;
- 绑定继续携带 `trainingTruth:false`、`rulesAuthorityBeforeIntegration:false`
  (规则权威仍待 Codex 集成)。

### 3.8 回归

- 分割工具 + 参数固定 → 候选蒙版逐位复现(门禁断言蒙版哈希);
- 绑定变化时,几何门禁重跑对齐收据与类间分离;
- 规则门禁(§5)在该图任何一层哈希变化时重跑;
- 蒙版/轮廓叠加图作为命名截图证据存档,前后版本可 diff。

## 4. 每张地图的验收产物(逐图,缺一不可)

每张图必须产出并在机器可读报告中登记 sha256:

1. **原图副本**(字节一致);
2. **分区 mask**(候选蒙版 + 人工校正后的最终蒙版,PNG);
3. **矢量轮廓叠加图**(Layer A 轮廓画在原图上,桌面分辨率);
4. **规则属性叠加图**(Layer B 按类着色 + 图例,含 cliff/ramp 链接关系);
5. **歧义区清单与叠加图**(`review.ambiguities`,每条含像素锚点与当前取舍);
6. **桌面截图**(1500×1050,叠加开/关各一张)与**窄屏截图**(390×844
   触屏,无横向溢出,可点开区域详情);
7. **规则查询证据**:该图至少一组真实断言(移动被水域/墙体阻挡 + 负对照、
   LOS 被结构/草地/高地体影响、高差只能经坡道跨越、点查询地形效果);
8. **底盘可达性证据**:五种现役底盘逐底盘矩阵(见 §5.3),含部署入口、
   对抗两侧连通、全部任务区域目标;
9. 若存在 §6 的 tabletop-adjusted 几何:调整记录 + 可视化差异图。

## 5. 验收门禁

### 5.1 几何验收(逐图轮廓对齐)

对**每一张图**独立执行,不接受抽样代表:

- 对齐收据:全部顶点 + 边中点的归一化 ↔ 像素 ↔ 英寸三重往返,零误差;
- 轮廓-蒙版一致性:每个规则多边形内部落在对应视觉类别蒙版内的面积占比
  ≥ 阈值(水域沿用 254-R6 的 ≥0.5 下界,正式阈值在 PoC 标定,建议 0.7),
  cliff 折线的 rim coverage ≥ 0.9(254-R6 标准);
- 蒙版连通域覆盖:每个面积超过阈值的视觉连通域必须被某个区域覆盖或被
  显式排除(排除记录理由);
- 浏览器 DOM 投影检查(沿用 254-R5 修复后的 `getScreenCTM` 方法,桌面 +
  390px,容差 1.5px)+ 像素级抽验(探针点渲染色 vs 边界开关对照);
- 非矩形检查:每个多边形 ≥5 顶点且至少一条非轴对齐边(沿用 254-R3),
  从制度上封死"回到矩形/blob"的退路。

### 5.2 规则验收(逐图)

每张图必须通过适配器空间查询的真实断言(每项带删去该区域后的负对照):

- **移动**:不可通行区域(水/void/结构)阻挡路径与终点;草地/掩体不挡移动;
- **放置**:不可通行 cell 内放置非法;
- **LOS**:结构墙挡视线;水面/void 不挡视线;草地跨区域断视线(区域内观察者
  除外);高地体阻断地面间视线(被支撑表面豁免);
- **高差/坡道**:未经声明坡道跨越 cliff_edge 被拒绝;经声明坡道进入合法且
  终点为高程 surface;每个 standable_high_ground 至少经一条声明坡道可达;
- **任务区与部署入口**:部署区入场段全部可用;全部任务区域目标可达。

### 5.3 底盘矩阵(strict universal,替代"至少一种")

认证策略升级为 `semantic_map_certification_v2`:

- 五种现役底盘(`round_32mm` / `round_40mm` / `round_50mm` / `round_80mm` /
  `rect_40x100mm`)**逐一**验证:可入场两侧、对抗两侧连通、全部任务目标
  可达——**全部通过才算该图通过**;
- 明确废除 `semantic_map_preview_certification_v1` 的
  `opposingSidesConnectedByAtLeastOneCurrentBase` 底线;底盘矩阵继续如实
  记录在证书中,但任何底盘失败即该图不通过(除非走 §6 的显式调整流程后
  复测通过);
- Lost Temple 的西南收口在 PoC 中复测美术蒙版,结论只有两种合法出路:
  (a) 容差内重测后五种底盘确实可过;(b) 美术确认不可过 → 走 §6
  tabletop-adjusted 流程。**不允许**维持现状宣称通过。

## 6. 美术真实几何与桌面底盘冲突的处理(tabletop-adjusted geometry)

当原始经典图的通道宽度与现役桌面底盘冲突(如 Lost Temple 西南收口):

1. **保留原图识别结果**:Layer A / art-true 绑定永远是美术的真实记录,
   不被规则需要反向修改;
2. **另建显式的 tabletop-adjusted 几何**:在绑定中新增 `tabletopAdjusted`
   变体,逐条记录调整(哪个分区、哪条边、移动多少英寸、为什么——例如
   "西南收口从 1.8in 调整到 ≥2.0in 使 rect_40x100mm 的对角通过,依据
   底盘通过性表"),每条调整有审阅签名;
3. **可视化差异**:产出 art-true vs tabletop-adjusted 的叠差图(调整边
   高亮 + 位移标注),作为该图验收产物之一;
4. **规则认证跑在 tabletop-adjusted 上,显示层默认显示 art-true**,
   界面提供差异对照;证书中显式记录使用了哪个变体;
5. **禁止悄悄扩路**:任何未写进调整记录的几何放宽都使门禁失败;
   旧编译器"拓宽车道"的做法不再允许出现在语义路径上。

## 7. Slice 规划(概念验证 → 20 图)

先小规模概念验证(3 图),门禁全绿后再扩量。每片一个聚焦门禁,沿用
"Only Critical/High 阻塞、Medium 记录继续、单门禁失败后至多一轮修复重跑"
的现行规则。

| Slice | 内容 | 交付物 | 验收门禁 | 预计开发量 |
| --- | --- | --- | --- | --- |
| 254-R8-1 | 分割工具链 v2 + 离线审阅台 | segmentation v2(自适应 k、候选类别、连通域/边缘、矢量化)、审阅台(§3.5)、逐图参数/来源记录 | 工具链确定性门禁:同输入逐位复现;审阅台桌面+390px 截图;审阅记录落盘 | 3–4 天 |
| 254-R8-2 | PoC 三图:Lost Temple(复测西南收口)+ Blue Storm(BW 含峡谷/窄路)+ Abyssal Reef(SC2 含水域/高地) | 三图 Layer A/B 绑定、§4 全部验收产物、tabletop-adjusted 机制首个实例(Lost Temple) | PoC 几何+规则+五底盘 strict 门禁;西南收口结论(a/b)白纸黑字 | 4–5 天 |
| 254-R8-3 | 适配器/门禁升级 | `semantic_map_certification_v2`(§5.3)、tabletop-adjusted 变体的编译/认证支持、cell 分辨率与量化容差复核(西南收口教训) | 适配器门禁:19 项 Lost Temple 类断言模板化到三 PoC 图全部通过 | 2–3 天 |
| 254-R8-4 | 剩余 17 图分批制作(BW 8 + SC2 9,按主题相近分两批) | 17 图 Layer A/B 绑定 + §4 全部产物 | 逐图几何门禁 + 逐图规则门禁 + 五底盘 strict | 8–12 天(含人工审校,主要工作量在审校) |
| 254-R8-5 | 全 20 图总验收 + 浏览器证据 | 20 图图集截图(桌面+390px)、机器可读总报告、逐图底盘矩阵 | 总门禁:20/20 几何+规则+五底盘;零浏览器错误 | 2–3 天 |
| 254-R8-6 | 旧产物废弃/迁移与主线集成准备 | §9 废弃标记与目录状态回退、训练数据隔离确认、交 Codex 的集成缝文档 | 目录一致性门禁(deprecated 不进入 authored);无 topology-anchor 消费者残留 | 1–2 天 |

**失败回退**:任一图在 R8-2/R8-4 无法通过五底盘 strict 门禁且 §6 调整也
不被审阅接受时,该图回退为 `pending_semantic_authoring`,**不**回退到
topology-anchor 绑定;阻塞原因按 Critical/High 记录并停止扩量,先解决再
继续。PoC(R8-2)未通过前不启动 R8-4。

**主线集成方式**:本工作树只产出绑定、工具、门禁与证据;Rules 编译器/
kernel 集成仍交 Codex(同 254-R3/R7 的缝:consume 每区域英寸环 + cliff/ramp
链接 + tabletop-adjusted 变体选择)。集成前一切绑定保持
`rulesAuthorityBeforeIntegration:false`、编辑器预览保持
`editor_preview_only`。

## 8. 技术路线评估

| 路线 | 可复现性 | 成本 | 轮廓质量 | 语义正确性 | 结论 |
| --- | --- | --- | --- | --- | --- |
| 纯 CV(k-means/Sobel/连通域) | 高(确定性,可进回归门禁) | 零(本地,无新依赖) | 中:软渐变绘画风美术边界模糊,候选蒙版常需人工修正;暗色区域无法区分 void 与阴影 | 低:CV 不知道"这片暗色是不是 void" | 单独不够 |
| 纯视觉模型 | 低(采样不确定、模型版本漂移、无法进 CI 门禁) | 付费调用违反本轮约束;幻觉风险需人工兜底 | 中-高(语义理解好但边界不精确) | 中-高 | 单独不可接受:不可复现 + 付费 + 仍需人工兜底 |
| **混合:CV 候选 + 视觉模型(可选,仅离线建议)+ 人工校正权威** | 高:进门禁的部分全是确定性 CV 与静态绑定 | 零新增(视觉模型非必需;如需建议可用本地/既有免费渠道,绝不进流水线硬依赖) | 高:CV 给像素级候选,人工定边界 | 高:语义由人工标注,视觉模型提示可加速但不作数 | **推荐** |

**推荐方案:混合路线,人工校正为唯一权威。** 具体分工:确定性 CV 流水线
(§3.2–3.4)产出候选,进回归门禁保证逐位复现;人工在审阅台上校正并标注
语义,审阅记录与绑定一起版本化;视觉模型只允许作为离线审阅时的**可选建议
来源**(帮助初判"暗色是 void 还是阴影"、"这片植被是不是 visual_only"),
其输出永不进入绑定、永不触发门禁、绝不允许付费调用。理由:本项目的验收
文化要求门禁可复现、结论可审计、零隐式付费——只有"确定性工具 + 人工权威"
同时满足三条;254-R6 已用同一路线成功修复 Lost Temple 分类缺陷,有先例。

## 9. 现有产物的迁移/废弃(不污染正式规则与训练数据)

### 9.1 19 张 topology-anchor 绑定 → 废弃

- `content/competitive-map-semantic-geometry/` 下除 Lost Temple 外的 19 个
  绑定标记 `deprecated_topology_anchor_v1`,从 authored 目录回退为
  `pending_semantic_authoring`(254-R3 目录状态同步维护);
- 文件本体作为历史证据保留(不删除、不进入任何编译/房间/Agent 观察路径);
  `scripts/support/ticket-24-semantic-topology-authoring-v1.mjs` 标记废弃,
  禁止再用于产出新绑定;
- 254-R7 的 `rules-adapter-report.json`、gallery 证据保留为被取代的历史
  证据(superseded,不删除、不rerun、不引用为当前结论);
- 全程 `trainingTruth:false`;这些产物从未进入训练真值,废弃动作只是
  确保它们永远不会进入。

### 9.2 Lost Temple mask-traced 绑定 → 迁移

- 现有 v1.1.0 绑定保留为基线证据(它是 254-R6 的真实修复成果);
- R8-2 用分割工具链 v2 对西南收口做容差内复测:若复测通过 → 绑定版本升
  v2 并记录复测证据;若确认不过 → 走 §6 tabletop-adjusted,art-true 与
  adjusted 双几何并存;
- 其余区域(水域、墙体、高地、草地)随工具链 v2 全图重走一遍流水线,
  确认与 v1.1.0 的差异并记录;v1.1.0 与新绑定差异是 PoC 的重要标定材料。

### 9.3 认证策略与门禁

- `semantic_map_preview_certification_v1` 废弃,由
  `semantic_map_certification_v2`(§5.3)取代;
- 254-R7 三个门禁脚本保留(历史),新增 254-R8 系列门禁作为当前权威;
  旧的"至少一种底盘连通"结论不再被任何新证据引用。

### 9.4 不污染正式规则

- 本方案全部产物维持 `rulesAuthorityBeforeIntegration:false`;Rules 编译器
  与 kernel 不动;官方源数据不刷新;美术 PNG 不覆盖;
- Agent 观察不消费任何 deprecated/未认证绑定;训练数据通道全程隔离
  (`trainingTruth:false`,沿袭全项目不变量)。

## 10. 门禁政策与约束(本轮及后续 Slice 共同遵守)

- 评审发现 **只有 Critical/High 阻塞**;Medium 记录在报告与本文档附录,
  不阻塞继续;评审/修复循环三轮不收敛即停止并上报阻塞;
- 不调用付费 Provider、不读凭据、不修改 Room 状态、不刷新官方源数据、
  不覆盖美术资产、不推送远端;
- 运行时像素推理永远禁止;分割与矢量化是离线创作工具,产物是人工审定
  的静态 build asset;
- 不伪造通过结论:任何图未过 §5 门禁即如实记录失败与下一步,不得以
  "至少一种底盘可通"或"旧门禁曾通过"充数;
- 本文档落地前不开始任何实现;每个 Slice 结束按工作树授权做 scoped
  commit(本轮只交文档,不 commit)。

## 附录 A — 目前不可接受的旧产物清单(废止/待取代)

1. **19 张 topology-anchor 语义绑定**
   (`content/competitive-map-semantic-geometry/` 下除 Lost Temple 外的全部
   `*-semantic-geometry-v1.mjs`):轮廓来自拓扑足迹 + 扰动,未读美术像素 ——
   用户已否决,废止,回退 `pending_semantic_authoring`。
2. **`scripts/support/ticket-24-semantic-topology-authoring-v1.mjs`**:
   topology-anchor 生产工具,废止,禁止再产出新绑定。
3. **Lost Temple 绑定的西南收口现状**(v1.1.0 + 0.25in 量化):仅
   `round_32mm` 贯通的 High 缺陷,必须在 R8-2 复测并给出 (a)/(b) 结论,
   在结论落地前该图不得宣称桌面认证通过。
4. **`semantic_map_preview_certification_v1` 认证策略**:"至少一种底盘连通
   两侧"底线不符合验收要求,由 strict universal 的
   `semantic_map_certification_v2` 取代。
5. **254-R7 的 `rules-adapter-report.json` / gallery 报告作为"当前结论"的
   地位**:保留为 superseded 历史证据,不再被引用为当前通过依据。
6. **254-R3 目录的 20/20 authored 状态**:随 (1) 回退为 1 authored +
   19 pending,待 R8 流水线逐图重新 authored。

## 附录 B — 关键文件索引

- 种子目录:`packages/product-composition/official-competitive-map-seed-catalogue-v1.mjs`
- 语义几何契约:`packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs`
- 语义 Rules 适配器:`packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs`
- 可达性审计:`packages/product-composition/official-competitive-map-spatial-reachability-v1.mjs`
- 现有分割工具:`scripts/support/ticket-24-semantic-segmentation-v1.mjs`
- 现有绑定:`content/competitive-map-semantic-geometry/`(index-v1.mjs 注册)
- 美术资产:`assets/client/battlefield/maps/{brood-war,starcraft-2}/`
- 历史报告:`docs/ticket-24-slices-254r3-254r5-semantic-map-terrain-reset-v1-2026-09-22.md`、
  `docs/ticket-24-slice-254r7-semantic-rules-adapter-v1-2026-09-23.md`
- 既有证据:`build/ticket-24-slices-254r3-254r5-semantic-map-terrain-reset-v1/`
