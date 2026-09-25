# Ticket 24 / Slice 254-R8-4 — 剩余 17 张经典图逐图制作进度(v1,2026-09-24)

> 按准出合同逐图推进:每图独立分割 + 人工审校(不套模板),Layer A/B 绑定、
> 规则效果、五底盘诊断、base-aware 拓扑与换席公平、叠加/截图证据、
> 未解决项如实记录。已通过验证不重复跑。完成 3/17(PoC 三图在 R8-2)。

## 图 4/20 — Fighting Spirit(sc1_fighting_spirit_1_4_v1,Standard 54×36)

- 绑定:`content/competitive-map-semantic-geometry/r8-maps/fighting-spirit-{semantic-geometry-v2,art-partition-v1}.mjs`(35 区域,bindingHash `cefe0c59…`)。
- 内容:15 段实测沼泽河道(impassable_water)+ 四角高台(岩缘内沿手绘,
  各带崖线与一条实测坡道)+ 中央两座 X 形石拱门(结构,丛林土台孔洞内)
  + 中央丛林土台(grass_sight)+ 4 处岩原掩体。
- 规则效果(门禁断言):水域阻挡移动+负对照、石拱门挡视线、未声明跨崖
  非法/经坡道合法。
- 五底盘诊断(转弯圆模型,仅诊断):32mm 贯通;40/50/80mm 不贯通;
  rect 不能入场。
- base-aware 拓扑:size2 双方可达中心区(路径代价比 0.753);
  size3plus 单侧可达 → 硬失败发现 `topology-zone-centre:ground_size3plus`
  记录在案待复核;部署容量比 size2 0.644 / size3plus 0.37(诊断)。
- 未解决项:丛林小树簇逐个低于 0.25in 覆盖栅格可靠下限,全部显式排除
  (visual_only 记录,见绑定歧义);细河道 comp#11 同样排除;四角高台
  台面与低地同色,轮廓按岩缘内沿手绘(±16 容差)。
- 证据:`build/ticket-24-slice-254r8-4-maps-v1/fighting-spirit/`(layer-a/b
  JSON、三种叠加图、桌面/390px 截图×4、review-viewer.html);
  门禁 `verify-ticket-24-slice-254r8-4-map-gate-v1.mjs --map fighting-spirit`
  PASS 5/5、0 浏览器错误。
- 审校迭代记录(4 轮,均为本片内修正):南湖/高台叠合 3 处、X 环自交、
  孔洞包含边界、thin 域覆盖率 3 处、负对照探针 1 处——全部实测修复,
  未放宽断言。

### Fighting Spirit 追加(2026-09-25)— 硬失败复核与区域级重绘提案

- 修正量具下 p1(西南)size3plus 仍不可达中心:p1 部署地面口袋(主台南侧
  条带)东出口在河湾与图缘交汇断头(实测 1.8-2.1in);主台东坡道豁口实测
  2.7in(裁片 orig (300-500,730-890))<3in;台南缘无破口(裁片 orig
  (40-460,800-1000) 证实连续)——真实美术缺陷。
- 提案(区域级重绘,`proposal_pending_user_review`,美术不改、不进显示):
  台账 `fighting-spirit-tabletop-adjustments-v1.mjs` 两条——①河湾接缘段
  (river_southwest_3)整体东移 90 归一化单位(3.24in),底部条带贯通南侧
  开阔地面;②主台东南缘凸角西北移(-20,+40),条带-走廊段高 ~1.7→~3.3in。
  生成器 `scripts/support/ticket-24-slice-254r8-5-fighting-spirit-adjusted-v1.mjs`
  产出变体。
- 迭代记录:①锚点上台+坡道加宽组合判不足(9.3 Entry Edge 地面语义+断头,
  变体删除未入库);②仅移河湾,走廊仍窄(1.67-2in);③加台缘配套后成立。
- 提案验证(聚焦,离线):类间分离清洁;base-aware 硬失败 1→0;p1 size3plus
  可达中心;容量比 0.85/0.75;turnDelta advisory 越界保留。
- 前后对照:`build/ticket-24-slice-254r8-5-fighting-spirit-adjusted-v1/`
  (4 图,reportHash `1c1ae2cf…`)。art-true 登记不变,提案待审。

## 图 5/20 — Circuit Breakers(sc1_circuit_breakers_v1,Standard 54×36)

- 绑定:`content/competitive-map-semantic-geometry/r8-maps/circuit-breakers-{semantic-geometry-v2,art-partition-v1}.mjs`(29 区域,bindingHash `216ee35b…`)。
- 内容:四角亮灰平台(实测 v≥0.36,高台+崖线+内角坡道)、中央台(沿巨石缘手绘,四桥/门坡道:N/E 实测、S 实测缺口、W 待复核估计)、东西侧台(暗顶+褐顶合并为一台)、南北泥地掩体;**无 impassable 区域**(裂谷为岩缘非纯黑,门禁按 no_impassable_terrain 如实记录)。
- 规则效果:elevaton 断言(未声明跨崖非法/经坡道合法);无 impassable/结构项如实记空。
- 五底盘诊断 + base-aware 拓扑见 `build/ticket-24-slice-254r8-4-maps-v1/r8-4-gate-report.json`。
- 审校发现(改变语义的实测):v<0.09 的"void"候选实为侧台暗色台面(可站),而非裂谷;褐顶并入侧台本体(覆盖×可站叠合约束)。
- 未解决项:中央台西门/东台门为镜像估计(叠加图标记 pending review);中央暗色电纹 visual_only。
- 证据:`build/ticket-24-slice-254r8-4-maps-v1/circuit-breakers/`;门禁 PASS 5/5、0 浏览器错误。

## 图 6/20 — Python(sc1_python_1_3_v1,Standard 54×36)

- 绑定:`content/competitive-map-semantic-geometry/r8-maps/python-{semantic-geometry-v2,art-partition-v1}.mjs`(26 区域,bindingHash `8f8213ce…`)。
- 内容:6 处实测海军蓝水体(含岛洞)、6 块岩缘丛林台地(高台+崖线+坡道)、中央丛林环(grass_sight 含实测孔洞)、中央卵石带(ordinary_cover)。
- 关键审校判断:中央卵石带无连续岩壁阴影、走向为穿越性碎石带,按可通行 cover;岩缘台地的高程依据灰裙边+白岩缘+阴影(crop 复核)。
- 五底盘诊断:见 gate 报告;base-aware 公平:hardFails 与对称缺席如上所列(见 r8-4-gate-report.json)。
- 未解决项:暗夜色板水域边界容差 ±16;卵石带若复核改判岩壁需升级结构并重审包含关系(34/55 顶点已在丛林大孔洞内的实测记录);高台台面若实为平丛林应整体降级 grass_sight(备择已记)。
- 证据:`build/ticket-24-slice-254r8-4-maps-v1/python/`;门禁 PASS 5/5、0 浏览器错误。

## 图 7/20 — Tau Cross(sc1_tau_cross_1_1_v1,Standard 54×36)

- 绑定:`content/competitive-map-semantic-geometry/r8-maps/tau-cross-{semantic-geometry-v2,art-partition-v1}.mjs`(30 区域,bindingHash `5f56cfec…`)。
- 内容:X 形河系 11 段实测水域 + X 中心交汇池(手绘,桥体在池外可通行)+ 五块平滑暗台高台(两角台+南中/东中/西中台,崖线+坡道)。
- 关键审校:近单色夜蓝画板用纹理带分离(水域 t14-27、平滑暗台 t<14、地面 t>27);桥下窄水道低于 200 格分辨率未收录,恰与木桥渡口重合(功能上渡口可通行,如实记录);远东河片因量化叠合显式排除。
- 五底盘诊断与公平性见 gate 报告(本图五底盘均贯通:见上 print;硬失败/对称缺席按报告)。
- 未解决项:水/台软渐变边界容差 ±16;平滑暗台若实为平冰装饰应降级(备择已记);桥孔坐标 ±10。
- 证据:`build/ticket-24-slice-254r8-4-maps-v1/tau-cross/`;门禁 PASS 5/5、0 浏览器错误。

## 图 8/20 — Destination(sc1_destination_1_1_v1,Skirmish 36×36)

- 绑定:`content/competitive-map-semantic-geometry/r8-maps/destination-{semantic-geometry-v2,art-partition-v1}.mjs`(36 区域,bindingHash `d6aba515…`)。
- 内容:14 块真黑裂谷(含图边外环,impassable_void)+ 7 块灰蓝台地高台(实测 v 0.23-0.38,崖线+坡道,坡道地面端朝向实测低洼通道);低洼暗地面为普通地面不设区;蓝晶脉装饰排除。
- 探针/坡道修正记录:高差探针改为多 cell 多方向找非坡道侧违规见证;坡道地面端朝向按实测低地组件锚点放置(首版朝裂谷的坡道被门禁抓出并改正)。
- 五底盘诊断与公平性见 gate 报告。
- 未解决项:台缘破口坐标 ±16 容差(pending overlay review);岩桥若实为台面延伸应并入台地(当前以坡道连接器表达,备择已记)。
- 证据:`build/ticket-24-slice-254r8-4-maps-v1/destination/`;门禁 PASS 5/5、0 浏览器错误。

### Destination 追加(2026-09-25)— 硬失败复核与调整提案

- 修正量具下 p2(北)size3plus 仍不可达三目标:口袋 x 21.5-29/y 32-35.5in,
  南出口桥面段实测 ~2.3in(裁片 art (600-1254,60-480) 证实桥面在裂谷上
  收窄)、通道解析自由宽 ~2.9in(<3in)——**真实美术缺陷**,裂谷环测量
  忠实(裁片核对岩壁/桥面位置)。
- 调整提案(`proposal_pending_user_review`,不改美术、不进显示):
  `destination-tabletop-adjustments-v1.mjs` 台账两条——西裂谷东缘西移 12
  单位 + 东裂谷西缘东移 12 单位,仅通道 A(norm x 611-745 / y 815-890),
  加宽至 ~3.7in;`destination-semantic-geometry-v2-tabletop-adjusted.mjs`
  由 `scripts/support/ticket-24-slice-254r8-5-destination-adjusted-v1.mjs`
  生成。
- 提案验证(聚焦,离线):类间分离清洁;入裂谷仍非法(真实 Rules 查询);
  通道 A 穿越合法;base-aware:p2 size3plus 三目标全部可达
  (centre 23.5in、bridges 30/31in),硬失败 3→0;容量比 0.8/0.703;
  pathCost/turnDelta/exposure advisory 越界保留(p2 路线较长,如实记录)。
- 前后对照:`build/ticket-24-slice-254r8-5-destination-adjusted-v1/`
  (art-true vs proposal 的规则层+路线叠加共 4 图,reportHash `22b8bdd5…`)。
- 验收登记中 destination 保持 art-true `isolated_hard_fail`,提案接受与否
  待用户审阅。

## 图 9/20 — Heartbreak Ridge(sc1_heartbreak_ridge_2_2_v1,Skirmish 36×36)

- 绑定:`content/competitive-map-semantic-geometry/r8-maps/heartbreak-ridge-{semantic-geometry-v2,art-partition-v1}.mjs`(22 区域,bindingHash `53edff7f…`)。
- 内容:X 形卵石主脊两臂(可站高台+崖线+脊端渐坡坡道)、6 个角/缘白岩环(巨石墙 impassable_structure,非高台——内切栅格无法容纳窄环台面,如实改判)、7 条暗蓝绿植被带(grass_sight)、蓝晶点排除。
- 语义改判记录:角/缘白岩环初判高台,内切覆盖率 0.51 低于下限(0.55),对照原图其为地面上的巨石环墙而非台地,改判结构并记录。
- 五底盘诊断与公平性见 gate 报告。
- 未解决项:脊端若实为闭合岩壁,对应坡道应删除(叠加图 pending review);西南臂内暗色孔洞为实测暗斑保留。
- 证据:`build/ticket-24-slice-254r8-4-maps-v1/heartbreak-ridge/`;门禁 PASS 5/5、0 浏览器错误。

## 图 10/20 — Andromeda(sc1_andromeda_1_2_v1,Standard 54×36)

- 绑定:`content/competitive-map-semantic-geometry/r8-maps/andromeda-{semantic-geometry-v2,art-partition-v1}.mjs`(35 区域,bindingHash `458f766b…`)。
- 内容:左右太空带+顶/底中心口袋(impassable_void,台座为孔洞)、四象限台网+四边台(高台,统一 deck 测量 v≥0.40 s≤0.28)、中央白瓦菱形神庙台(高台+双楼梯坡道)、四根巨石柱(结构)、暗色电路纹/暗云 visual_only。
- 坡道修正记录:初放坡道朝太空口袋(rules 探针抓出),全部改朝实测暗地面通道;巨石缘按测量并入台面、崖线在外边界(备择已记)。
- 五底盘诊断与公平性见 gate 报告。
- 未解决项:石柱手绘包络 ±16 容差;缘顶若判障碍需改设内缘结构(pending review)。
- 证据:`build/ticket-24-slice-254r8-4-maps-v1/andromeda/`;门禁 PASS 5/5、0 浏览器错误。

## 图 11/20 — Match Point(sc1_match_point_1_4_v1,Skirmish 36×36)

- 绑定:`content/competitive-map-semantic-geometry/r8-maps/match-point-{semantic-geometry-v2,art-partition-v1}.mjs`(19 区域,bindingHash `8b5899fc…`)。
- 内容:6 座亮金属高台(实测 v≥0.55,亮边+角部扶梯坡道)、中央碎石残环(结构);暗地板为可通行地面不设区;台面暗色镶嵌纹/小碎石 visual_only(裁剪复核);未测得纯黑太空。
- 关键复核:初判"废墟墙"实为台面装饰镶嵌(裁剪 orig(400-700,430-650));大台角梯实测(orig(350-410,550-600))。
- 五底盘诊断与公平性见 gate 报告(无硬失败/对称缺席,见 print)。
- 未解决项:角梯坐标 ±16 容差(pending overlay review)。
- 证据:`build/ticket-24-slice-254r8-4-maps-v1/match-point/`;门禁 PASS 5/5、0 浏览器错误。**Brood War 10/10 完成(含 PoC Lost Temple / Blue Storm)。**

## 图 12/20 — Metalopolis(sc2_metalopolis_v1,Grand Offensive 72×36)

- 绑定:`content/competitive-map-semantic-geometry/r8-maps/metalopolis-{semantic-geometry-v2,art-partition-v1}.mjs`(42 区域,bindingHash `c9943e72…`)。
- 内容:12 座混凝土高台(平滑低饱和测量,崖线+坡道)、2 座蓝光纪念碑(结构);蓝色街灯网为地面装饰(整城一体组件,visual_only);暗蓝街面为普通地面。
- 五底盘诊断与公平性见 gate 报告(无硬失败/对称缺席,见 print)。
- 未解决项:纪念碑以蓝光本体为范围(±16);台上绿植低于测量下限排除;Grand Offensive 标注 `scale_exact_preview_not_official_task_geometry`。
- 证据:`build/ticket-24-slice-254r8-4-maps-v1/metalopolis/`;门禁 PASS 5/5、0 浏览器错误。

## 基础设施更新 — 坡道通行接入拓扑模型(2026-09-24 晚)

`ticket-24-slice-254r8-2-base-topology-v1.mjs` 的 base-aware 拓扑此前把可站
高台整体当障碍,坡道仅用于目标访问,**不用于穿行**。已按重订文档"边携带
许可剖面/坡道"要求补入 portal 机制:经每区域已声明 access point 在台地
顶面穿行(from 侧为坡道口足迹区(随剖面 clearance 缩放),落点为适配器
`groundApproachPath[0]` 的正确侧,Dijkstra 计费)。合成对照样例(一堵高台
墙+双坡道)验证通过。修正后:PoC 三图 R8-2 门禁复跑 13/13 通过;R8-4 十图
门禁整批复跑 50/50 通过(reportHash `c050bd96…`)。五底盘"转弯圆"审计
(packages,本片不改)继续作为遗留诊断,不含坡道穿行。

## 图 13/20 — Shakuras Plateau(sc2_shakuras_plateau_2_0_v1,Grand Offensive 72×36)

- 绑定:`content/competitive-map-semantic-geometry/r8-maps/shakuras-plateau-{semantic-geometry-v2,art-partition-v1}.mjs`(34 区域,bindingHash `b721818c…`)。
- 内容:13 块深蓝裂谷(void)、东西两大灰岩台 + 7 座角落/边部岩台(高台+崖线+坡道)、中心青蓝植被斑(grass_sight)、中央小岩簇(结构)。
- 测量修正记录:角落暗岩(v 0.26-0.32)首轮未被台地谓词覆盖,放宽 v≥0.26 后四角归位;裂谷片 comp#9 与植被斑量化叠合显式排除;青蓝植被 16 小块低于覆盖下限排除。
- 五底盘诊断与公平性见 gate 报告。
- 未解决项:裂谷/暗地软渐变 ±16;中央岩簇手绘包络;Grand Offensive 标注 scale-exact 预览。
- **如实保留的未解决发现(非创作缺陷,按矩阵记录待审)**:
  1. 中心区 (36,18) 实测为 ~4 格(0.5in)封闭微空地(围栏测量:ix 70-71 /
     iy 35-37,任何剖面下无法放底)——拓扑 contest 区落在物理上不可站立的
     封闭空地,任务几何冲突,Hard,**未解决**(需任务几何层裁决,不改美术);
  2. p2 部署区实测陷于东南岩台群与右缘裂谷之间(口袋目击:x847-942 /
     y487-512);双破口补设+portal 后,口袋可经坡道出入(pod_southeast 南
     破口落点已实测),但南向/北向走廊对 p2 仍不可达——走廊可达性不对称
     (`topology-zone-north_corridor/south_corridor:ground_size2` 硬失败,
     玩家换席对照数据在报告内);
  3. 中心与两走廊对 ground_size3plus 对称缺席(瓶颈 1.5in < 3in,尺寸限制,
     诊断非失败)。
- 证据:`build/ticket-24-slice-254r8-4-maps-v1/shakuras-plateau/`;门禁 PASS 5/5、0 浏览器错误。

## 图 14/20 — Xel'Naga Caverns(sc2_xelnaga_caverns_v1,Skirmish 36×36)

- 绑定:`content/competitive-map-semantic-geometry/r8-maps/xelnaga-caverns-{semantic-geometry-v2,art-partition-v1}.mjs`(22 区域,bindingHash `d13597c5…`)。
- 内容:亮蓝水系(两侧边缘系统+中央菱形池+南北池)+ 五座外围光缘高台(暗青台顶与地面同色,手绘按实测水环凹口回收)+ 中央开放洞底(未标);棕褐岩丘按装饰排除(覆盖率 >2.0 低于下限);两个小水片同因排除。
- 关键复核:中央"亮灰台"复审判为亮岩纹理非高台,删除;西南缘台水湾切入,证据不足删除(留待 R8-5 复核);西北台坡道朝水湾被门禁抓出,改朝洞底。
- 五底盘诊断与公平性见 gate 报告。
- 未解决项:外围台轮廓保守(手绘环多次越界,按实测凹口回收);西南缘台待复核;岩丘仅视觉。
- 证据:`build/ticket-24-slice-254r8-4-maps-v1/xelnaga-caverns/`;门禁 PASS 5/5、0 浏览器错误。

## 图 15/20 — Daybreak(sc2_daybreak_v1,Standard 54×36)

- 绑定:`content/competitive-map-semantic-geometry/r8-maps/daybreak-{semantic-geometry-v2,art-partition-v1}.mjs`(55 区域,918 格,2107 样本,bindingHash `33360880…`)。
- 内容:暖红岩浆带 9 片(impassable_water,h≤32∨h≥330,s≥0.33,v≥0.22)、12 座灰色砖砌高台(高台+崖线+12 条声明坡道,含 portal 穿行)、7 处暗岩簇(结构挡视线)、2 座白色六边纪念碑(手绘包络,结构);台间深色地面未标。
- 测量修正记录:comp #9-13 五片细薄岩浆低于覆盖下限显式排除;`pad_northwest_center` 坡道原朝 (220,340) 北向 approach 过冲到邻台,按门禁捕获改置 (220,55)。
- 规则效果:岩浆阻移动(负对照合法)、岩簇挡 LOS、跨台高差必须经声明坡道(throughRampLegal)。
- 五底盘诊断:32/40/50/80mm 各方可入场;对侧连通与全部目标可达未满足(坡道 portal 拓扑下为真实几何,诊断非失败);40×100 长底盘入场受限(窄台缘)。
- 公平性:base-aware 硬失败 0;中心区与东西塔区对 ground_size3plus 对称缺席(尺寸限制,双方一致)。
- 未解决项:纪念碑手绘包络;细薄岩浆排除后南岸少量纹理像素未标(视觉残留,不入几何)。
- 证据:`build/ticket-24-slice-254r8-4-maps-v1/daybreak/`;门禁 PASS 5/5(reportHash `3d7b2222…`)、0 浏览器错误;叠加/桌面/390px 截图随包。

## 图 16/20 — Cloud Kingdom(sc2_cloud_kingdom_v1,Standard 54×36)

- 绑定:`content/competitive-map-semantic-geometry/r8-maps/cloud-kingdom-{semantic-geometry-v2,art-partition-v1}.mjs`(28 区域,bindingHash `a919eb7f…`)。
- 内容:全图浮岛无低地,**按单层地面建模**(岛面+桥面=未标开阔地面);云盆 11 片(impassable_void,薰衣草紫双条款谓词)、深蓝晶岩簇 12 处(impassable_structure,dilation 按离线复刻栅格化逐簇选定 d6/d8/d10/d12)、2 座实心庙台(手绘六边形/矩形,结构)+ 3 片庙台基座雾(手绘 void)——庙台辉光内部与外部雾在云谓词下连体,相关云 comp 排除后手绘回收。
- 规则效果:云挡移动不挡视线(负对照合法)、晶簇挡 LOS;无高台/坡道(单层)。
- 五底盘诊断:32/40/50mm 三项全满足;80mm 与 40×100mm 对侧连通与全部目标可达未满足(桥面板宽 ~2-2.8in,真实几何)。
- **公平性(全部公开,不只看 hardFails 空)**:
  - hardFails(不对称缺席,Hard 未解决):`topology-zone-centre:ground_size3plus`、`topology-zone-direct_choke:ground_size3plus`——p1 侧有 ≥3in 陆路进中心,p2 侧只能经 ~2.5in 桥面,Size≥3 地面模型从 p2 无法达中心/直冲隘口。
  - 对称缺席:无。
  - ground_size2:双方可达,pathCostRatio 1.0、turnDelta 0、exposureDelta 0(完全对称)。
  - 入场容量比:size2=1.0,size3plus=0.827(advisory 区间内)。
  - advisory 评估:entryCapacity/pathCost/turnDelta/exposure 四项全部 WithinAdvisory。
  - 错误分类复核(按统一准出规则第三条):已用真实几何复核——桥面实宽 2-2.8in(全分辨率裁图 orig (300-700,540-720)),p1 陆路连接≥3in;非探针误判(portal 模型现行),非任务绑定错位(部署锚点 snap 正确);判为**地图真实缺陷**(生成美术的两侧连接宽度不对称),保持 Hard 记录,不改美术凑数。
- 测量修正记录:云谓词两轮迭代(补亮色浪尖条款);晶簇谓词排除桥面(桥面 v≤0.34 深色像素与晶簇近色);云/晶环交错三簇(comp #1/#9/#15)与超胶囊中心细条(#16)显式排除;细薄云条 #12/#15-#23 排除。
- 未解决项:上述 size3plus 不对称(Hard);庙台手绘包络 ±16;灰岩缘墙低饱和不可分按视觉缘;图缘浮塔/白浪尖记录。
- 证据:`build/ticket-24-slice-254r8-4-maps-v1/cloud-kingdom/`(叠加 A/B、路线叠加、review-viewer、桌面/390px 截图);门禁 PASS 5/5(reportHash `4e0572fe…`)、0 浏览器错误。

## 图 17/20 — Antiga Shipyard(sc2_antiga_shipyard_v1,Standard 54×36)

- 绑定:`content/competitive-map-semantic-geometry/r8-maps/antiga-shipyard-{semantic-geometry-v2,art-partition-v1}.mjs`(46 区域,bindingHash `87a024b0…`)。
- 基础设施:runner 新增 `openingPasses`(形态学开运算)——灰色甲板车道与平台顶面同纹理,3 次开运算切断车道颈,平台成独立组件,车道保持未标地面。
- 内容:9 座八角金属平台(standable_high_ground,实测)+ 自动崖线 + 14 条坡道(逐平台全分辨率复核亮门/门仓后声明);深空 11 片(impassable_void,含车道下沉检修坑与 TC 平台间暗隙);2 处车道管道基座(手绘结构)。
- 规则效果:深空挡移动(负对照合法)、管道挡 LOS、跨台高差必须经声明坡道(throughRampLegal)。
- 五底盘诊断:32/40/50/80mm 三项全满足;40×100 长底盘不可入场(诊断)。
- **公平性(全部公开)**:
  - hardFails(Hard 未解决):`topology-zone-centre:ground_size3plus`——p1 可达中心(35.8in/7.2 回合),p2 不可达;p2 部署区落在 TR 平台北缘,大底盘下场容量比 size3plus=0.098。
  - ground_size2 双方可达但 **advisory 四项全部越界**:pathCostRatio 0.715(p1 36.3in vs p2 50.7in)、turnDelta 2.88、exposureDelta 0.39、容量比 size2=0.608。
  - 对称缺席:无。
  - 错误分类复核:部署区继承 v1 拓扑锚点;美术本身点对称位地形不同(p1 落开阔地面,p2 落 TR 平台北缘),判**地图真实缺陷为主、任务绑定不适配叠加**(两因并记);探针为现行 portal 模型,非误判。不改美术凑数。
- 测量修正记录:平台谓词合并车道→开运算分体;平台 comp #9-19(宽甲板段/短颈残段)排除;深空小碎域 #11-13 排除。
- 未解决项:size3plus 中心不对称 + 容量/路径 advisory 越界(Hard);部分平台含甲板附舌(±16);坡道按确认门位声明,未确认破口不声明。
- 证据:`build/ticket-24-slice-254r8-4-maps-v1/antiga-shipyard/`;门禁 PASS 5/5(reportHash `324cc303…`)、0 浏览器错误。

## 图 18/20 — Ohana(sc2_ohana_v1,Skirmish 36×36,art 1254×1254)

- 绑定:`content/competitive-map-semantic-geometry/r8-maps/ohana-{semantic-geometry-v2,art-partition-v1}.mjs`(44 区域,bindingHash `dce6b4cd…`)。
- 内容: turquoise 海域 11 片(impassable_water,实测)、丛林灌木团 16 处(grass_sight,实测+d4/d6/d8 分档 dilation)、**7 座挡土墙/岩崖平台全部手绘**(台顶与地面草土同色,墙体纹理与顶色两轮测量均不可分,沿墙内缘描,±16 容差)+ 9 条手绘坡道(逐台全分辨率复核门位)、中心封闭石苑(无门,结构)。
- 门禁探针修正(验证器误判,真实几何已复核):rulesEvidence 的"declared ramp legal"探针原直线打到首个栅格矩形角,Ohana 上该线穿过**第三方**平台缘角;改为仅在该情形回落到距坡道最近的栅格 cell。对已过 14 图严格无影响(它们的 cells[0] 路径本就合法,不触发回落)。
- 规则效果:海挡移动(负对照合法)、石苑/结构挡 LOS、上台必须经声明坡道(throughRampLegal)。
- 五底盘诊断:32/40/50mm 三项全满足;80mm 与 40×100mm 不可入场(p1 部署在 BC 平台上,唯一门坡 ~1.8in 宽,大底盘困于台上)。
- **公平性(全部公开)**:
  - hardFails(Hard 未解决):`topology-zone-centre/tower_w/tower_e:ground_size3plus`——p1(南,BC 台上)Size≥3 全困,p2(北,地面)全部可达。
  - 对称缺席:无。
  - ground_size2 双方可达但 advisory 四项全部越界:centre/tower_w costRatio 0.728、turnDelta 1.46;tower_e costRatio **0.413**(p1 16.5in vs p2 40.0in)、turnDelta 4.69、exposureDelta 0.36。
  - 入场容量比:size2=0.581,size3plus=**0.048**。
  - 错误分类:p1 部署区落在窄门高台(v1 绑定任务几何)+ 美术台门真实宽度不足两因叠加;探针现行。判**任务绑定不适配 + 地图真实缺陷叠加**,Hard 记录,不改美术凑数。
- 测量修正记录:TR 平台北缘绕海湾手绘凹口+NE 舌带(覆盖率 1.057 超 inscribed 上限,舌带让出);海岸侧环顶点离线多边形相交复核清零;石苑内灌木团排除。
- 未解决项:size3plus 全目标不对称 + advisory 越界(Hard);手绘环容差;海中礁石小岛未标(空域包围)。
- 证据:`build/ticket-24-slice-254r8-4-maps-v1/ohana/`;门禁 PASS 5/5(reportHash `ef699488…`)、0 浏览器错误。

### Ohana 追加(2026-09-25 第二轮)— v1 撤回与 v2 重提案

- v1(BR 台西缘 y100-240 +25)在最终量具(坡道八向干地搜索+portal 声明
  门宽校验)下复判不足:口袋南口(y 28-94norm)仍 1.5-1.8in 收口,且
  tower_e 由对称缺席转为 p1 单侧可达的新硬失败(2→3),提案文件撤回。
- 阻塞诊断(已提交脚本 + 证据):p1 size3plus 地面口袋仅 17 格(0.5in
  栅格);唯二地面出口为 bc/br 间隙与 WM 台东缘/grove 西墙走廊
  (1.0-2.12in);plateau_bc/plateau_west_mid 两门均 1.8in,不符合官方 4.6,
  不改门宽(门是美术实体墙豁口,加宽超局部调整范围)。
- v2 提案(`proposal_pending_user_review`,美术不改、不进显示)台账三条:
  ①BR 西缘 y100-240 +25(v1 保留);②BR 西南缘 (662,43) +27(南口
  ~3.7in 环宽);③WM 台东缘 (351,426) -30(任务走廊 ~3.4in)。
- v2 验证(聚焦,离线,最终量具):硬失败 2→0、对称缺席清零(tower_e
  双方均可达)、绑定构造通过;容量比 size3plus 0.236→0.458、size2
  0.674→0.793;advisory 四项仍越界(p1 路线仍长/容量仍低,如实记录)。
- 证据:`build/ticket-24-slice-254r8-5-ohana-choke-diagnosis-v1/`
  (diagnosis.json + 口袋/阻塞点叠加图)与
  `build/ticket-24-slice-254r8-5-ohana-adjusted-v1/`(前后对照 4 图,
  reportHash `609701e7…`)。art-true 登记(bindingHash `dce6b4cd…`)不变。

## 图 19/20 — Whirlwind(sc2_whirlwind_v1,Grand Offensive 72×36,art 1774×887)

- 绑定:`content/competitive-map-semantic-geometry/r8-maps/whirlwind-{semantic-geometry-v2,art-partition-v1}.mjs`(51 区域,bindingHash `603dec04…`)。
- 内容:12 座铺装八边平台(**全手绘八边形近似**——铺装与草地同色系双边重叠,测量不可分;两座图缘截断钳位)+ 15 条手绘门坡道(半图全分辨率裁片复核缘墙破口);密林带 22 片(grass_sight,实测);岩缘暗水塘 2 处(手绘 impassable_water)。
- 规则效果:水塘挡移动(负对照合法)、上台必须经声明坡道(throughRampLegal);本图无 impassable_structure(中心小岩簇未达组件下限,记录装饰)。
- 五底盘诊断:32/40/50mm 三项全满足;80mm 与 40×100mm 不可入场(部署区在角平台上,诊断)。
- **公平性(全部公开)**:
  - hardFails:**空**。
  - 对称缺席(诊断):`centre`/`centre_watch` 对 ground_size3plus 双方均不可达(中心被密林/岩簇环绕,地图特性,双方一致)。
  - ground_size2:双方可达,costRatio 0.75、**turnDelta 2.4(advisory 越界,p2 侧绕行北线多 2.4 回合)**、exposureDelta 0.196;容量比 size2=0.974(advisory 内),size3plus 双方为零(null)。
  - advisory 评估:entryCapacity ✓、pathCost ✓、**traversalTurnDelta ✗**、exposure ✓。
- 测量修正记录:树带谓词与水塘暗色近色,东塘缘 comp#7 重叠排除、comp#12 排除;rocks 谓词 0 组件弃用。
- 未解决项:size2 回合差 advisory 越界(真实几何:北线走廊较长,诊断保留);八边形近似容差;图缘平台截断。
- 证据:`build/ticket-24-slice-254r8-4-maps-v1/whirlwind/`;门禁 PASS 5/5(reportHash `328a17c6…`)、0 浏览器错误。

## 图 20/20 — Frost LE(sc2_frost_le_v1,Grand Offensive 72×36,art 1774×887)

- 绑定:`content/competitive-map-semantic-geometry/r8-maps/frost-{semantic-geometry-v2,art-partition-v1}.mjs`(34 区域,bindingHash `475051d9…`)。
- 基础设施:runner 新增 `closingPasses`(闭运算,弥合岩带雪盖缺口)与 `cutBands`(走廊切断,防止谓词溢上中央路面)。
- 内容:深色岩脊+灌木带 30 片(impassable_structure,实测+闭运算 2 次);中央路 4 条裂纹冰带(手绘 impassable_water 危害);**雪丘顶判为可走地面**(连通性复核:丘顶并入岩体时西南部署口袋被封死——前沿 0、去冰带仍封死;仅深色岩脊建模后 p1↔p2 连通恢复,且 p2 部署锚点落丘顶的绑定冲突同步消解)。
- 规则效果:岩脊挡移动+LOS、冰带挡移动(负对照合法);无高台/坡道(单层)。
- 五底盘诊断:32mm 三项全满足;40mm 起对侧连通不满足(部分走廊 1-1.4in,真实几何,诊断)。
- **公平性(全部公开)**:
  - hardFails(Hard 未解决):`centre/tower_n/tower_s:ground_size3plus`——p1(西南)侧走廊缺口 1-3in,Size≥3 无法到中线;p2(东北)侧有 ≥3in 路线(65.5/60/40in)。
  - 对称缺席:无(修复过封后)。
  - ground_size2 双方可达:centre costRatio 0.912(56.5 vs 51.5in)、tower_n 0.982;**tower_s costRatio 0.571(p1 70in/14 回合 vs p2 40in/8 回合,turnDelta 6,advisory 越界)**。
  - 容量比 size2=1.0、size3plus=1.0;advisory:entryCapacity ✓、pathCost ✗、turnDelta ✗、exposure ✓。
  - 错误分类:过封=我的几何处理假象(闭运算 3→2 + 丘顶语义修正,已修);剩余为**地图真实缺陷**(两侧走廊宽度不对称),Hard 记录。
- 测量修正记录:三轮——①闭运算 3 封死 1-2in 真实通道;②丘顶谓词吞并车道亮雪封死部署口袋;③小岩件 comp#29/#30/#31/#33 覆盖率超界排除。
- 未解决项:size3plus 中线不对称 + tower_s 路径代价 advisory 越界(Hard);侧翼岩缘冰袋按可通行冰面处理(若官方裁定薄冰危害需补);中央路冰带危害判定待官方。
- 证据:`build/ticket-24-slice-254r8-4-maps-v1/frost/`;门禁 PASS 5/5(reportHash `e63caed1…`)、0 浏览器错误。

(20/20 经典图全部完成。)

## 追加修正(2026-09-25)— 拓扑量具间隙规则修正

base-aware 拓扑模型的纯膨胀栅格把恰 3.0in 的合法间隙(官方 4.6)中线误读
为封死。经 LT 美术真实几何复核证实(对角通道解析脊 3.1-3.8in 被判不可达)
后修正为"原始障碍外 + 解析走廊宽度 ≥ clearance"。判别证据:LT art-true
硬失败清零、Frost 硬失败保持。R8-2 证据包重算 + PoC 门禁复跑一次:
13/13、0 浏览器错误,LT art-true 与调整版硬失败均清零。影响:LT/AR/Antiga/Shakuras 原硬失败=量具
误读,清除;Whirlwind 由对称缺席转为单侧不可达(复核中,保持隔离);
Frost 保持隔离。逐图门禁内嵌的旧量具公平小节由验收登记取代,浏览器门
不重跑(地图内容未变)。详见 `docs/ticket-24-slice-254r8-acceptance-status-v1-2026-09-25.md`。

## 追加分析(2026-09-25)— Frost 硬缺陷的阻塞点级诊断

对 Frost 的 p1(西南)size3plus 不可达做了解析级复核(非网格近似,
`freeWidthAt` 点到矩形解析距离):

- size2 可达 6785 格、size3plus 仅 288 格(西南部署口袋);阻塞前沿 8 处
  实测自由宽度:（15.3,1.0)、（1.8,2.5)、（2.0,3.0)、（4.5,5.5)、(10.8,6.5)、
  (11.6,7.0)、(14.0,7.5)、(6.5,8.0-8.5) in,自由宽度 **2.04-2.47in**,
  全部 < 3in(官方 4.6 Size≥3 需 ≥3in);口袋内最大自由宽 13.9in(口袋
  本身够大,出口全窄)。
- 结论:**真实美术缺陷**(生成图的西南角出口环全部 2-2.5in),非探针/
  网格误判(0.5in 网格不是问题源:解析宽度与 3in 差近 1in)。
- 修复评估:需要把 6-8 条出口全部加宽到 ≥3in,属**象限级美术重做**,
  超出 LT 式微调提案(4 条记录调整)的合理范围;裁决选项:①重新生成
  Frost 西南象限美术;②接受为不对称地图并改任务绑定;③整张弃用。
  保持 Hard 记录待用户裁决,**不擅自出调整变体**(调整面过大,变体与
  美术的偏差将无法审阅)。

**(2026-09-25 稍後,r8-7 已解)**:用户授权修改原图后,Frost 按选项①
完成象限级美术+语义同步改造(v3):三出口(北/东/东南底部)开到
≥3.2in,硬失败 3→0、pathCost 全回区间,唯一越界 traversalTurnDelta。
登记切 v3,本节诊断作为改造前定量依据保留。详见
`docs/ticket-24-slice-254r8-7-tabletop-redesign-lt-frost-v1-2026-09-25.md`。

## 追加说明(2026-09-25)— 同版接线与官方布局

- R8-4 十七图 Rules↔Web 同版接线门已收口(`33447e3`,85/85,见
  `docs/ticket-24-slice-254r8-5-same-version-wiring-r8-4-v1-2026-09-25.md`)。
- 官方 9 布局的 Rules↔Web 同版**精确阻塞**:产品绑定工厂要求
  `art.assetPath` 必须是 `/assets/client/battlefield/maps/` 下的在库资产,
  规则书扫描件不应进 assets/(版权/发行边界);放宽该合同属 Codex 集成
  裁决。布局侧的审图证据包(查看器+路线叠加+双尺寸截图)已完成
  (`70ad3d3`),校准公平 9/9 无硬失败。

### 提案批次(2026-09-25)— 三张隔离图的区域级修复提案

- **Cloud Kingdom**:p2 东北台西桥西落点被手绘庙台基座雾环南带压到 1.3in
  (解析)。提案:雾环南带东段裁去(仅留庙基西柱)。提案几何硬失败 2→0、
  分离清洁、**advisory 四项全部回区间**、容量比不变(1.0/0.882)。证据
  `build/ticket-24-slice-254r8-5-cloud-kingdom-adjusted-v1/`(reportHash
  `010e51f9…`)。
- **Ohana**:v1(BR 台西缘 +25)在最终量具下判不足已撤回;v2(三条台账,
  阻塞诊断驱动)硬失败 2→0、对称缺席清零、容量比 size3plus 0.236→0.458,
  advisory 四项仍越界(如实记录)。证据
  `build/ticket-24-slice-254r8-5-ohana-adjusted-v1/`(reportHash
  `609701e7…`)与 `build/ticket-24-slice-254r8-5-ohana-choke-diagnosis-v1/`。
  详见上方"图 18/20 Ohana"追加节。
- **Whirlwind**:p2 口袋西出口两平台缘间 1.8-1.9in 且缝中有礁石。提案:
  MR 台北缘南移 35 单位(1.26in)→ 间隙 ~3.2in。提案几何硬失败 2→0、分离
  清洁;容量比 size2 0.92→0.639 / size3plus 0.286→0.70(p2 口袋变大,
  容量比移动如实记录);pathCost/turnDelta 越界保留。证据
  `build/ticket-24-slice-254r8-5-whirlwind-adjusted-v1/`。
  **(最终量具复验)art-true 硬失败已清零(宽门 portal 合法),提案失去
  对象,建议驳回归档**;复验 reportHash `6781c9e8…`。
- 三提案(cloud-kingdom/whirlwind/ohana v2)均 `proposal_pending_user_review`:art-true 绑定与验收登记不变,
  美术不改,不进显示;接受与否待用户审阅。
- Frost 维持隔离:西南角需象限级重做(8 出口全 <3in),提案机制的局部
  调整不适用,等用户裁决(重做/改绑定/弃用)。
