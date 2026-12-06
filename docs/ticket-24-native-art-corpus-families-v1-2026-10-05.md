# T24 / S254-R8-16：20图原生美术审查与整类地形入口

## 当前恢复：两图整类高地双向通过；20图继续同一方法

当前输入/版本/实际格/原因/图片与逐步交付唯一维护在[家族检查点顶部](ticket-24-native-tiled-platform-family-batch-2026-10-05.md)。五图V5与20行V4只换Andromeda源一行、其余19原样保留；Antiga增加首次整类双向审核，不换源/重跑入口。两图9/7高台的漏、多覆盖、两个方向边界均在原容差内；只改资产，不改公共代码。Andromeda五个受影响入口新Apply、三口相关输入全等旧证据分列；邻面变化也进入影响选择。后续继续按下面20行整类队列补完整ART，不能把高地家族通过当作其它类或任务/Room完成。完整ART0/20、三链0/3；T23余3、T27余1、T24余Slice未冻结。

## 历史：五图保存实格／54入口地形Apply；20图共用家族方法

唯一源/格、具体失败/修复、图片与下一交付读[家族检查点顶部](ticket-24-native-tiled-platform-family-batch-2026-10-05.md)。五图37高面＋1道具共用作者/compiler/完整底盘/冻结4in terrain Rules，共54条限定入口Apply；此前三图33条原样复用。新增Antiga9/Andromeda7整面，13/8无关源保持，生产代码未改；Antiga13/14入口，Andromeda8/8入口但家族参考门拒绝，细节不在此重复维护。当前20行V3只换两工业图/其它18行保存，旧版本/Rooms/注册源不变。完整ART0/20、最终任务/合法Room开放，T24余片未冻结、T23余3、T27余1、三完整链0/3。

## 保留Xel V6：共用负例漏检修复；四整岩体；20图按家族推进

唯一Xel作者输入 `scripts/support/r8-4-map-specs/xelnaga-native-lowland-solids-candidate-v6.mjs`（6.0.0）；原生岩体输入 `xelnaga-native-brown-rock-family-v3.mjs`。源/实际格：`build/ticket-24-xelnaga-native-lowland-solids-source-v1/layer-b-binding.json` / `compiled-geometry.json`。binding **`c6b2cb77d57e1512da2b5ec5f606ce8d9e225e6224defa640f0498acf64da7b8`**；源geometry **`d0e5a3590acde3124b90c724890b60fbd80b3eb475b0fff33dccd5f0ad1efdf5`**；实际geometry **`61f8a38bc815f06bdaed17f738e5defb121591641fe4af65234e1fb57c805d38`**。同ART/编译1.5，26源/15实际对象，仍为隔离候选。

### 已完成及实证

- 四处棕岩虽曾被旧作者文字称为已处理，V5实际上无源对象；[正式完整底盘红例](../build/ticket-24-xelnaga-brown-rock-full-base-red-v1/report.json)四处全部错误允许。先查原生裁图和坐标网格，修正整类中两个错位轮廓，再用共用原生转换加入四完整实体，不按探针中心画障碍。原V2轮廓和红例保留。
- [V6编译差异](../build/ticket-24-xelnaga-native-lowland-solids-source-v1/report.json)：22旧源/11旧实际polygon及入口对象全等，保留V4测量而未重新分类；源冲突/实际禁止重叠均0。四同位置同底盘[正式Gap/Place修复](../build/ticket-24-xelnaga-brown-rock-full-base-repair-v1/report.json)现在全部拒绝，另一个完整净空地面通过。未重新执行旧红核或V5五坡口已绿门。
- 新 `semantic-map-native-endpoint-probe-v1.mjs` 复用现有terrain overlay→special-terrain→Gap/Place；每图只传保存源/格/原生位置、冻结数据根目录。无地图分支、新裁判或新Room。当前夹具为同一冻结Marine完整底盘；其它底盘、合法激活和部署历史不由本夹具证明。
- 共用家族门发现真实**跨类别负例漏检**：正例只含实体，但负例明确禁止水；原类缓存不含水，所以实际9像素水错误报0、通过。[具体红例](../build/ticket-24-native-family-cross-class-negative-red-v1/report.json)→[修后一次验证](../build/ticket-24-native-family-cross-class-negative-repair-v1/report.json)：现在正确报告源9/实际9，家族拒绝。类缓存统一取正类与所有负类并集，并列出实际检查类别；未改变生产Rules或容差。曾怀疑距离单位，读取实现确认已双轴归一化，**距离算法未改**。
- [四体原生/source/actual主体覆盖](../build/ticket-24-xelnaga-brown-rock-native-source-actual-v1/report.json)与[当前三层图](../build/ticket-24-xelnaga-native-lowland-solids-art-review-v1/xelnaga-caverns-three-layer-review.png)/[原尺寸实际格](../build/ticket-24-xelnaga-native-lowland-solids-art-review-v1/xelnaga-caverns-actual-native.png)已查看。主体报告在共用负例修复前生成；它的四负区只有已建立的实体类别，原输入不受漏检影响，不为增加绿数重跑。

### 通用方法与下一交付

[当前20图源选择](../build/ticket-24-shared-family-corpus-selection-v4/index.json)仅在上一V3基础上替换Andromeda一行；其它19行保留原证据、没有重新编译/验证。这是给共用批量入口使用的输入清单，不是新20图通过报告；旧选择、编译索引、旧Room与OhanaV21.2均保留。

后续**按地形家族批量推进20行**：完整台面/暗纹与连接→共同岸界/洞→岩体/岩墙→植被/掩体→入口/高差，再对最终同版做物理与冻结任务、合法Room/SQLite/Replay/Web。每图只增加资产专属原生标注/排除区及必要语义结论；共用转换、测量、覆盖/重叠、双向边界、完整底盘和任务算法。标注只覆盖局部家族时保持完整ART=false，不能复制Xel颜色阈值给其它图，不能逐图新写验收器。

Xel中央灰石台有水平顶面，不与不可站立棕岩混类；弯曲岩墙/高低层仍待核。这类问题进入20行同类队列，不再以新增孤立点位探针代替完整源分区。完整ART **0/20**；当前V6最终任务/公平/合法Room未验。Grand五图缺冻结同规模任务仍单列。

本轮新增四个候选/共用诊断文件、一条具体bug回归，修改现有家族门；0Provider/token/¥/生图/新Room/代理/K3/网络/安装/刷新，无生产Rules/Prompt/Skill/图库/旧Room改动。相关验证只做具体跨类漏检红→绿及当前变化输入的三层渲染；已绿门不重复。所有句柄terminal、开放片未提交。T24余片未冻结；T23 **33/36余3**，T27 **5/6余1**，三完整链 **0/3**。

## 历史Xel V5：实格/地形Apply5/5；共用岸界和缓存入口

唯一Xel作者输入 `scripts/support/r8-4-map-specs/xelnaga-native-access-landing-candidate-v5.mjs`（5.0.0）；源/实际格为 `build/ticket-24-xelnaga-native-access-source-v1/layer-b-binding.json` / `compiled-geometry.json`。binding **`75e66c3ffb87f1106835eb9eb056b35ab04213ada0fb3deb5635da3d56560569`**；源geometry **`c30c65a53e7c890e06ffe15e04af077436fe2b3103ecba3a6605cfd2d4396e42`**；实际geometry **`b1863f000b9a721fe000270b5702f82f68f99b40afdf6a64f02f5fdf53503d3a`**。ART不变、编译1.5、22源对象；不是注册图/Room。

### 本轮完成的公共链与证据

- **共享岸界测量**：原生裁图与[四对因果探针](../build/ticket-24-xelnaga-paired-shore-causal-probe-v1/report.json)证明V3高地包络圈进真水。新增 `native-art-paired-boundary-proposal-v1.mjs`：主体/洞、负类多边形、资产专属cue为参数，无地图名/任务/底盘分支。V4重测四整面、每面只有一个组件，保留7旧水对象；3normalized测量余量不是物理净空，原ART16/Rules尺寸不变。旧V1包络含151个深水冲突像素，不可继续整片当正类真值。
- **作者具体bug红→绿**：measured高面＋只有path的入口仍读取`centre`导致`undefined is not iterable`。[红例](../build/ticket-24-author-explicit-path-rim-red-v1/report.json)→[一次绿例](../build/ticket-24-author-explicit-path-rim-repair-v1/report.json)。现按显式路径与轮廓首次交点派生崖线提示；原path不改，与匹配旧centre整个输出相等。
- **测量断点**：作者构建源前保存`measurement-snapshot.json`，`--measurements-file`恢复同版本/ART输入。V4恢复0.924s、整个binding/ART partition全等，未重新识图。V5用公共builder明确派生已保存V4测量的新入口版本；不把旧测量改名为新测量，也不绕过CLI同版本限制。
- **入口与实际格**：[五入口诊断](../build/ticket-24-xelnaga-authored-access-diagnostic-v1/report.json)发现只有西中高端距inscribed格30milli-in，四其它端0；地面端不压高/阻挡、五路径均不穿水。诊断去掉approach策略仅为读同样的polygon格，明确不认证V4。原生裁图核实相邻砖面，V5高端(222,480)→(222,476)px，只影响该入口及一段派生崖线，其余20源对象/全部实际polygon格相等。[编译差异](../build/ticket-24-xelnaga-native-access-source-v1/report.json)：源冲突0、禁止实际正面积重叠0、五条显式ground→high路径接纳。
- **完整底盘地形Rules**：新增保存实格读取器，现有clearance/Rules入口复用同一source/geometry，未重新编译。完整1260milli直径/630半径路线2.500–3.311in，[净空候选5/5](../build/ticket-24-xelnaga-native-access-clearance-v1/ramp-clearance-report.json)→冻结Marine4in预算下[正式kernel/executor Apply5/5](../build/ticket-24-xelnaga-native-access-rules-v1/rules-witness-report.json)。这是单模型地形夹具，不是完整单位激活、上下行全验或合法部署/签名Room。

诊断期望/环境失败分别保存在 `native-access-source-v1/initial-differential-assertion.json`（漏算派生崖线，未进编译）和 `native-access-rules-environment-failure-v1/report.json`（工作树缺冻结数据，未进kernel）。后者改用既有`--source-root`读取保留主项目数据，无复制/下载/刷新。旧绿门未重跑。

### 仍未完成；下一交付

[原生/源/实际格图](../build/ticket-24-xelnaga-native-access-art-review-v1/xelnaga-caverns-three-layer-review.png)与[原尺寸实格图](../build/ticket-24-xelnaga-native-access-art-review-v1/xelnaga-caverns-actual-native.png)已查看；黄高面/蓝水。水多58,456像素、高面少30,618/多6是源/格差异，不是独立ART正确率。中央石板/岩根/小池/崖线和默认低地分类、全图双向边界仍缺；**完整ART批准0/20**，当前任务/公平/正式Room也未完成。旧注册源、Room、20编译索引和OhanaV21.2不变，旧V3源-only绿不移为当前美术证明。

后续按台面/岸界/植被/岩墙/通道补**整类语义输入与公共边**，共用原生转换、测量、实际格、任务/物理验收，不逐图另写裁判。当前Xel先完成未审家族，最终同版ART/物理/冻结任务→合法Room/SQLite/Replay/Web；20行同类问题走相同入口。仅正式规则要求的任务/部署处必须可达；Grand五图缺同规模冻结卡单列。

本轮5个新源文件（岸界提案、V4/V5spec、保存实格读取、具体作者bug回归），3个既有入口改动（作者/clearance/Rules见证）；无生产Rules核/Prompt/Skill/注册图/旧Room改动。`harnessLoopUsed=true; harnessToolsCalled=[native author, saved cells, clearance, official terrain kernel/executor]; uiTraceEvidence=native diagnostic images, not Web; agentDecisionEvidence=null; trainingTraceCandidates=[]; eligibleForTraining=false`。0Provider/token/¥/生图/新房/代理/K3/网络/安装/刷新；所有句柄terminal，无开放片提交。T24余片未冻结，T23 **33/36余3**、T27 **5/6余1**，三链 **0/3**；本轮注册状态确认 **active**，未完成/暂停/blocked。

## 当前交付与边界

20/20原生ART—作者源—保存实际格对照已生成并查看，**完整ART批准0/20**。上一批20/20公共编译适用结果不变；本轮不重编译那20图，不把“有图片／有格子”当可玩。四张五图联系图与原生尺寸单图在[审查索引](../build/ticket-24-art-source-actual-corpus-review-v1/review.html)，机器输入在[report.json](../build/ticket-24-art-source-actual-corpus-review-v1/report.json)。每图生成耗时相加159.641秒，未记录整批含联系图墙钟，不宣称是线上动作耗时。

三个被检验的假设：旧ART版本配错；粗格边缘误差；源本身漏掉或误分整片家族。19份原始源声明的ART SHA与当前文件全部相等、0不匹配；Ohana规范化JSON没有原始SHA字段，但其V21作者预检已有独立文件摘要。[源／ART血缘诊断](../build/ticket-24-art-source-actual-corpus-review-v1/raw-source-art-lineage-diagnostic.json)。因此不能归因为19图拿错文件，也不能用更新哈希解决分类错误。

## 一套方法，地图专属输入

共用的已有格编译与精度选择见[修图方法](ticket-24-shared-map-repair-method-v1-2026-10-05.md)。本轮新增 `scripts/support/native-art-terrain-family-authoring-v1.mjs`：将独立原生像素环／洞、连接身份及明确ground→high入口提案转换到现有作者spec；固定坐标／原点算法，保留洞及实际连接关系，无地图名、任务洞、底盘尺寸或颜色阈值分支。矩形ART的像素宽度不能偷偷按单轴伸缩，必须给明确的归一化入口宽度。源简单环、类别分离与正式编译仍是后续裁决，不被转换器取代。

来源审核、轮廓生成和验收可以批量共用；**美术语义不能由一张图的阈值通吃**。高地的暗色砖纹不是低地洞，蓝色光缘也不是水；六个视觉叶瓣可以属于四个连接面，而非六个模板。连接面存在不等于任意底盘可通行，宽度/官方必达处仍需独立全底盘验证。

两个不同地图／类别已实测这一接口：

- Xel’Naga外圈整片铺装面：旧源/实际红例→共用转换器→岸界/入口修复。V5编译与五入口地形Apply通过；完整ART和Room未通过，当前输入以上述恢复节为准。
- Ohana内陆植被：同一转换器生成22个已有植被环，ID、轮廓、类别及语义与已有V15作者数据完全相等。仅检查新入口的坐标传值，不重跑旧Ohana规则门，不修改其旧spec或Room。[22区跨图传值报告](../build/ticket-24-native-family-cross-map-transport-v1/report.json)。

## 20图批量家族分流

以下是原生对照的审查队列，不是自动语义判决；“待核”不是已证实缺规则，普通低地可隐式存在。Xel及三台面图已保存主体缺失红例；最新三图范围见顶部指针。每行的原生/源/实际证据均在上述索引，后续只运行被修改行及受影响的物理/任务门。

| 图 | 下一整类输入／需区分的失败 | 当前结果 |
| --- | --- | --- |
| Abyssal Reef | 海岸、珊瑚岩根、可站地面与有高度崖面；颜色不能代替高度 | 待完整家族参考；Grand缺冻结卡 |
| Andromeda | 7整片铺装平台/连接叶瓣，普通中央不作高地；空域与岩根 | 当前5.2.0整高类双向漏/多覆盖/边界通过；五受影响入口新Apply、三口输入全等旧证据；其它ART/任务/Room未准出 |
| Antiga Shipyard | 9整台面保留dark grate/pendant；真实入口/岩墙 | 完整高类源/实格双向边界通过；旧13/14入口证据保留，southeast-west未证，其它ART/最终任务/Room待验 |
| Blue Storm | 黑色格纹区域究竟是高面还是不可站空间；桥/峡道 | 语义待核，不凭黑色自动降级 |
| Circuit Breakers | 中央/侧翼盒状手工源与真实铺装轮廓的差异 | 待原生轮廓参考，不能靠模板批准 |
| Cloud Kingdom | 云雾空域、岩缘、桥/坡通道，手工矩形是否跨铺装 | 待整类空域与桥界参考 |
| Daybreak | 完整岩墙/中央道具/void等未审家族，保留连通铺装身份 | 当前7高面＋1道具source/actual限定门深漏0、源/实际禁止交叠0、9入口terrain Apply9/9；[当前批次](ticket-24-native-tiled-platform-family-batch-2026-10-05.md)；完整ART/任务/Room未过 |
| Destination | 长桥/平台连接与边缘悬空，暗色面属性 | 待桥/平台家族语义及净空 |
| Fighting Spirit | 草地/树丛/岩根区分、全岸线及四座高地 | 保留旧版本Room证据；当前完整ART待核 |
| Frost | 雪地、冰水、岩缘/可站高面与入口 | 待整类参考；Grand缺冻结卡 |
| Heartbreak Ridge | 道路高低层、植被与坑状装饰，真实连接 | 待整类参考，不把所有绿纹作草丛 |
| Lost Temple | 丛林与草地、中央石台/墙、岸线及任务冲突 | 中央解释/同版任务仍开放 |
| Match Point | 台面、崖面和桥界 | 联系图较接近；仍非独立完整ART批准 |
| Metalopolis | 完整台面与暗纹/装饰孔洞、连接桥 | 10主体/实际格限定门通过，16入口完整底盘/terrain Apply16/16；[当前批次](ticket-24-native-tiled-platform-family-batch-2026-10-05.md)；完整ART/任务/Room未过、Grand缺卡 |
| Ohana | 全岸线、崖根/植被根/低地及真实入口 | V21.2局部证据保留；125高面的当前通行诊断受共用索引修复影响，按该版本择对应门；全图未准出 |
| Python | 大片植被与裸地/岩纹、外围高面的真实范围 | 待完整参考，灰/绿阈值不直接作地形真值 |
| Shakuras Plateau | 完整水平高面、岩缘/狭颈与装饰 | 4主体/实际格限定门通过，8入口完整底盘/terrain Apply8/8；[当前批次](ticket-24-native-tiled-platform-family-batch-2026-10-05.md)；完整ART/任务/Room未过、Grand缺卡 |
| Tau Cross | 高面完整范围、河道/桥、装饰黑斑 | 待整类参考，桥连接不可被局部阈值漏掉 |
| Whirlwind | 全水线、草地与密林、台面/坡口 | 旧版本局部路线保留；Grand缺冻结卡 |
| Xel’Naga Caverns | 外圈连接面/共同岸界、四整棕岩已修；灰石台/弯岩墙另列 | V6四完整底盘旧误允许→拒绝；V5坡口证据保留其版本；完整ART/任务/Room未准出 |

## 历史Xel V3：具体红例及首次候选（当前以顶部V5为准）

独立原生输入：`scripts/support/r8-4-map-specs/xelnaga-native-outer-floor-inventory-v1.mjs`。四个连接面对应六个外圈可见叶瓣；中央两根闭合石板是否可站/如何进入仍未审核，不冒称完整高地类别。原生1254px全图和西/东坐标裁图已查看。

[旧源／实际红报告](../build/ticket-24-xelnaga-outer-floor-legacy-red-v1/report.json)是新增具体bug回归第一次运行、退出1，直接读取已有实际格，不重跑编译：

| 原生家族体 | 旧源覆盖 | 旧实际格覆盖 | 超原16容差的实际漏像素 |
| --- | ---: | ---: | ---: |
| 西侧上方连接面 | 18.665% | 15.569% | 25,910 |
| 东北整面 | 4.360% | 3.151% | 59,399 |
| 东侧下方连接面 | 0 | 0 | 40,233 |
| 西南整面 | 0 | 0 | 63,448 |

旧报告字段 `referenceToSourceEqualityByConstruction:true` 是诊断器错误常量，不适用于旧源；覆盖数字/退出码为实证。诊断器已将其替换成“参考不独立证明美术”声明；旧报告不篡改、不重跑。

唯一新候选：`scripts/support/r8-4-map-specs/xelnaga-native-outer-floor-candidate-v3.mjs` → `build/ticket-24-xelnaga-native-outer-floor-source-v1/layer-b-binding.json`，binding **`3f0623a166b6aa47844d17f2c2c9b5c273ef75223a8bacbb15c207e9a0553118`**。20源对象=7旧水/4新高面/4边缘/5入口提案，不是游戏原子数。西上与东下身份显式合并，东北保留ID且重描，西南新增；旧五高面/边缘/入口不作运行时别名。旧注册源/Room未变。

源主体覆盖门[报告](../build/ticket-24-xelnaga-native-source-family-transport-v1/report.json)：4体源覆盖99.9545–99.9988%，超既定16容差的漏主体0，3个独立低地/水负例0。归一化三位小数造成参考边界46个像素取样差，不能要求边缘像素绝对0或把它冒称物理漏口；原“零像素差”内联断言退出1保留为诊断期望错误，改为显式源-only门后只跑一次。源参考相等是构造结果，仍需独立看ART与实际格；没有放宽原16容差。

正式作者预检一次通过；公共编译只选这张改变的源、运行一次，正确拒绝 **`SEMANTIC_RULES_CELL_OWNERSHIP_SOURCE_CONFLICT:water_west_south_system x plateau_west_upper`**。[编译失败](../build/ticket-24-xelnaga-native-outer-floor-compile-v1/report.json)和[原生源冲突见证](../build/ticket-24-xelnaga-native-outer-floor-conflict-v1/native-true-source-conflict.png)保留。采样4对12,128冲突像素主要位于水/石缘共同岸界：西上3496、西南5634、东北2988、东下10；不等于这些都是高地或全是水，必须从原生共同边审定。原7水源保持不变，没有靠栅格优先级吞掉冲突。

[原生／旧实际格／新源对照](../build/ticket-24-xelnaga-outer-floor-family-review-v1/native-old-actual-new-source.png)第三列明确标“编译受阻”，不是新实际Rules格、Web或签名Room截图。

## 历史V3交付顺序（当前恢复见顶部）

1. **共同岸界源输入**：先审四对冲突的原生石缘/水面，补全同一分区的共享边，不用运行时格仲裁掩盖真正源重叠，不靠删小池或削掉整片高地来“通过”。同法用于20行中同类别失败；像素颜色只提案，完整连通面与洞由源清单保存。
2. **对应候选实际格和物理回执**：仅对改变的源跑一次简单环/类别分离/编译/参考边界门，再执行受影响入口与完整底盘Rules。当前没有新Xel实际格，原红例不能拿旧格套新binding。
3. **最终同版任务/产品准出**：最终已审源才运行冻结官方任务、部署与公平；合法Room→SQLite同房恢复→签名Replay→Web。五Grand缺同规模任务来源单列，不自动刷新。将这套入口按失败家族批处理其余行，不回到Ohana零散点修。

## 上一轮V3改动和状态

新增跨图原生转换器、20图三层审查CLI、Xel原生家族与隔离spec，以及为已复现漏面bug的新参数化回归；现有mask助手仅公开其已有mask/boundary/distance函数，未改算法。未改生产Rules/Agent Prompt/Skill/注册图库/旧Room。新回归源-only是工程源证据，`harnessLoopUsed=true; promptPackRoutes=[]; harnessToolsCalled=[native source author, saved cell reader, source separation/compiler]; uiTraceEvidence=diagnostic native comparisons only; agentDecisionEvidence=null; trainingTraceCandidates=[]; eligibleForTraining=false; rollbackOrDemotionRules=source/art/task/physical conflict prevents map promotion`。

0游戏Provider/token/¥、0生图、0新Room/代理/K3/网络/安装/官方刷新，未重跑旧绿/无关或全量游戏门，未提交混合开放片。所有本轮句柄结束。T24余片未冻结；T23 **33/36、余3**，T27 **5/6、余1**，三条整体验收 **0/3**。长任务注册只读查询返回旧`blocked`状态，本轮有实际安全进展，未创建新任务或擅自宣称状态已恢复/完成。
