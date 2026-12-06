# T24 / S254-R8-16：官方 TMG 地图优先

## 当前顺序与范围

2026-10-06 用户重新确定顺序：**官方 StarCraft TMG 对战布局电子化 → 一张 SC1 和一张 SC2 经典图 → 自动化修改/检查标准流程 → 对局、写表、复盘 → 最后扩展其余十八张经典图**。官方布局和经典 RTS 图是两套来源，不能混称。

SC1 先选 Lost Temple，SC2 复用 Daybreak；这是本次工作选择，不是用户对图片的预先验收。原十九图批量任务已用其确切子进程句柄停止，保存三张部分诊断及 `stopped_for_user_priority_change` 状态，后续不续跑该批。十八张只是后移，已有候选和旧证据保留。

当前 T24 本片开放，总剩余 Slice 未冻结；T23 **33/36，余 S248–250**；T27 **5/6，余 S272**；完整三链 **0/3**。官方源准备 **9/9**，官方电子地图 **9/9（已选电子配方，真实网页通过）**；优先经典 **2/2所选配方具备网页证据**：Lost Temple新原UI r4，Daybreak6.0.9同版r43旧绿直接复用。下一共同自动化检查/记录入口和原完整产品宿主接入，再对局／写表／复盘。其它18张经典图后置；不是20经典或所有属性/任务/部署批准。

## 最新优先经典网页结果（2026-10-08）

详见[两张优先经典交付与最终截图](ticket-24-priority-classic-selected-recipes-2026-10-07.md)。LostTemple原Client／HTTP／工厂／SQLite／UI四动作和自动四回执Replay完成r4，40mm雷诺进场，实际V4原图／1610源与公开地形／1605当前SVG（5草丛被Rules移除）严格同版，5任务点与390px截图通过。修共享候选搜索漏接触带及前端seed默认覆盖冻结ART版本；后者实际错图红→绿，只一次背景构建，不重跑Rules／动作。原Room不重建，旧失败和旧截图保留。两坡口原Rules接受是独立条件证据，不冒充完整LT进场→坡道历史。

Daybreak同版Gauntlet任务／10口20方向／整队上坡／同库r43／43Replay／实际Web与手机截图复用，无新Room或旧绿复跑。共用自动化收口和完整宿主浏览器/模型决策仍待交付；孤立地图宿主不能代替人机产品。T24OPEN，T23余3／T27余1／三链0/3，模型费用0。

## 已完成：官方来源、九张原图和比例

官方[下载页](https://archon-studio.com/downloads/starcraft-tabletop-miniatures-game)目前仍提供[核心规则书](https://archon-studio.com/files/manuals/sc/StarCraft-TMG_EN.pdf)。本轮在线查询来源；实际提取使用已有冻结 PDF，未覆盖单位、规则、FAQ、任务数据。未宣称线上现文件与冻结文件逐字节相等。

本地来源：`build/source-intake/official-rules/development-tranches/official-development-tranche-s75-111-v1/StarCraft-TMG_EN.pdf`（主项目树）；15,688,406 bytes；SHA256 `27639c562e6db9777dd9ba984d0c9f9b581841ec30166848e021f893cd00ea54`。

| 官方布局 ID | 印刷页 / PDF页 | 电子桌面尺寸 | 装配组件数 |
| --- | --- | --- | --- |
| standard-d6-1 至 4 | 116–119 / 118–121 | 54×36寸 | 每张30 |
| standard-d6-5 至 6 | 120–121 / 122–123 | 54×36寸 | 每张32，含2庙台坡道 |
| skirmish-d3-1 至 2 | 122–123 / 124–125 | 36×36寸 | 每张15 |
| skirmish-d3-3 | 124 / 126 | 36×36寸 | 16，含1庙台坡道 |

印刷115/PDF117为地形图例，不是第十张地图。九张页面均已实际查看；组件包括雕像、碎片、气矿、草丛、旗帜、方尖碑、六类墙以及部分布局的庙台坡道。数量是装配清单组件数量，**不作为运行时区域数或通用8–12件推荐的直接等价计数**。

原 PDF 有内嵌地图栅格，显示在纸页时转了90度。共用入口直接读取它和 soft mask，测出桌面主矩形、去掉裁切留白，保留原像素，不重画、不拉伸；每轴单独换算英寸。内嵌横向原图作为显示与未来轮廓的共同坐标，纸页对照采用相同的逆时针90度关系。地图图像准备不等于地形已经加载。

新增脚本：`scripts/support/official-premade-layout-source-intake-v1.mjs`。复用本次已有 `pdfimages`、`pdftotext` 产物，不重复渲染旧页面。一次本次入口生产/检查退出0：9张、6 Standard/3 Skirmish，装配清单完整、四角英寸标定匹配，输出明确 `electronicMapConversionComplete:false`。

证据目录：`build/ticket-24-official-premade-map-source-review-20261006-v1/`。其中 `electronic-source/source-manifest.json`记录每张图来源、原图/soft mask、裁切、逐轴换算、装配清单及待赋规则状态；`electronic-source/*-source-board.png`为九张横向原始桌面图。已查看输出中的 Standard1、Standard5、Skirmish3，原轮廓和庙台保留；不是浏览器截图或正式规则层叠图。

## 历史代码的复用边界

旧 `ticket-24-slice-254r8-official-layouts-v2.mjs`是校准提取，不是产品地图：按装配配额强制给碎件分类，灰色庙台手测及坡口朝向有待审核项，Size是临时分类；公平评估用中性锚点而非实际部署卡。数量匹配不能证明轮廓、组件身份或规则正确。本次不重新跑旧绿、不导入其假设几何，不用校准 lite compiler 替代正式规则器。其来源清册和已知问题可参考。

## 当前恢复：2026-10-07九张官方已选配方准出

### 最新九张官方已选配方准出

**官方9/9，三庙台真实网页完成；不是全任务／全属性／完整产品通过。** Standard5/6为54×36／2000／HoldPosition-Gauntlet；Skirmish3为36×36／500／HoldPosition-CharPlains。三图原ClientDomain→HTTP→原工厂→SQLite创建／邀请／加入，之后都恢复同库、密钥和genesis，网页四条动作r0→4、四回执自动Replay verified/matchesCurrent；P2 Movement、0–0。Standard各一个40mm雷诺，Skirmish六个32mm Marine。六张旧绿、事实r47、主线对局均未重做／重建。

实际源／Room／公开投影／SVG轮廓2237／1795／960格逐一一致，零漏多错配；1466／1199／614真实冻结障碍，五底盘审核、必要任务点与整底盘象限、双方进入与连通按“至少一种当前底盘”通过，4／4／2实际MID/HIGH入口。五座平台与坡道依原图精确分区，32→34／32→34／16→17属性部件，坡道仍一件Rules实体、8／14／15／22／17子格。电子属性来源说明保留，不冒充官方逐件数据。

实际修复：选表完整底盘union／顶部访问；冻结器原ground-HIGH假设改为真实ground-MID-HIGH图；最终Terrain重构与公开白名单各自漏传子格；客户端端口`role`字段冲突改为来源选择、不放宽权限；正式任务点显示优先当前Rules集合、排除旧示例中心圈和冻结快照重复。最后标记-only包只读核对Standard5点、Skirmish3点，保留原r4／hash／binding，不重跑动作或Replay。Skirmish原编辑器17/17、960格实际预览，请求只带`useSourceAccessPoints`；三图390px无溢出、背景／规则／棋子独立，截图已查看。

证据与完整准出范围见 [三庙台真实网页报告](ticket-24-three-temple-real-web-acceptance-2026-10-07.md) 和 `build/official-native-temple-web-k1qyXi/temple-three-selected-recipe-acceptance.json`。最终包 `build/official-native-temple-web-export-markers-crjw42/export`，112文件；不同源码状态各导出一次，后两次复用未变CSS，没有clear／安装。三个原Room目录分别 `admissions/standard-d6-5-source-port-XY6mHd`、`standard-d6-6-source-port-nVVPHK`、`skirmish-d3-3-source-port-2x0B8Z`，各`live-recovery.json`已更新r4。独立宿主59221／59235／59228，入口51044／51043／51040；PID是定位信息，活性以实际记录为准。

下一交付依次为Lost Temple、Daybreak按同一实际任务／底盘／源轮廓／规则覆盖／Web流程收口，再形成自动化准出入口，回到人机同链路对局、两类军表和计划、复盘。其余18最后扩展。地图源码仍独立worktree，未宣称主线集成／完整产品通过；手动能力／relocation UI High保持。T24OPEN余片未冻结，T23 33/36余3、T27 5/6余1，三链0/3。无模型／代理K3／来源刷新／删除／安装／提交推送，calls／units／¥均0。真实HTTP耗时已记录，Standard r4 Replay约20–24秒，未冒充agent速度优化证据。所有生产／构建worker终态；地图网页宿主独立可恢复。下方为历史，不按旧6/9恢复。

## 历史恢复：2026-10-07真实庙台及选表高台移动

### 最新真实庙台分区与高台移动

当前T24/S254-R8-16 OPEN；官方已选地图仍6/9，剩Standard5/6与Skirmish3三套。T23 33/36余3，T27 5/6余1，完整三链0/3；先三庙台，再LostTemple/Daybreak，再对局/写表/复盘，其余18经典最后。本节取代下方诊断切线断点，不重复已通过六图、原Room或旧门禁。

**真实作者交付：** `scripts/support/official-premade-temple-source-parts-authoring-v1.mjs`使用已有整数像素扫描线算法，依原图实际平台/坡道接缝与入口拆分五座庙台。原图不重绘、不拉伸、不平滑、不覆盖，精确无重叠分区保留整个原轮廓与孔洞。5024 exit0的`build/official-temple-source-parts-VXV9a4/temple-source-parts.json`及三张`*-temple-parts-overlay.png`已实际查看。Standard5/6各32实物→34规则部件，Skirmish3为16→17；五台面/五坡道，10唯一端口。原图叠线仅展示分区，不是Web或可玩地图批准。

**原配置入口：** `content/official-premade-temple-source-parts-v1.mjs`保存服务器持有的真实分区；原Configurator按map/artSHA/实物身份接入，不允许客户端替换几何。推荐台面ordinary/Size3/HIGH与坡道ramp/Size1/MID、可站、无约定开口，明确为可编辑电子约定，不把台面高度冒充官方逐件印刷数值。`sourceAccessPoints`在原Draft/Agreement保留。具体既有fixture阶段红6463丢真实分区，修后三图一次绿15695，证据`build/native-temple-preset-green-IGsgEO/`含真实配置与预览；4/4/2端口。未新建Room或导出Web。

**地面与坡道Rules：** 原Overlay先33760拒绝native ramp，修后35579一次绿，`build/native-temple-ramp-green-fO1TlY/native-temple-ramp-overlay-fixture.json`。Skirmish3的一座物理坡道保持17精确矩形子格、一个Rules实体与两个端口。共享几何`official-footprint-rectangle-union-geometry-v1.mjs`由已有完整底盘覆盖算法原样抽出，原Terrain/SpecialTerrain接精确union，而非bbox。实际Marine32mm地面↔MID、3.4寸路径均原Rules接受；不声明入口、底盘悬空拒绝。这一结果不是MID↔HIGH或正式Room。

**本轮选表高台动作：** 既有fixture新增具体bug阶段`native_temple_selected_move`，消费上方保存的实际Overlay而非重跑旧绿。20922 exit1复现MID↔HIGH被平台格误判阻挡。修改`official-selected-roster-spatial-action-runtime-v1.mjs`及`official-semantic-surface-support-v1.mjs`：实际坡道碰撞/支撑使用所有原子格，完整底盘逻辑union导出高差与支撑；顶部入口只能授权真实相邻HIGH组，组合union须覆盖整个运动底盘，不为附近其他障碍授予通行。唯一修后22200 exit0，`build/native-temple-selected-move-green-7CcRv0/native-temple-selected-move-fixture.json`：40mm雷诺从(15.497,21.833)MID→(12.097,21.833)HIGH及逆向3.4寸，原Move实例化/Apply实际模型位置/高度正确；无顶部入口拒绝`SELECTED_SPATIAL_ACCESS_POINT_REQUIRED:0`，越界仍拒绝。保存参数、事件和前后态。**这是条件局面Rules证据，非合法进场历史、完整地面→高台连续对局或Room/Web通过。**

下一交付：原任务冻结支持实际MID/HIGH与两级端口，而非旧ground-only/ground-HIGH假设；原工厂/SQLite三图验收，再当前源码真实Web/Replay/边界截图。源图、已接受6个r4Room、事实r47和主线对局均保留，不重初始化、不重跑已通过命令。无新无关测试、代理K3、源刷新、安装、删除/去重、提交推送或模型调用；本轮0 calls/0 units/¥0，trainingTruth=false。技能使用fact_probe路线及整底盘/实际操作判据，不进行训练晋级。

## 历史恢复：2026-10-07庙台多部件共享接线

### 最新庙台多部件接线

用户再次确认：五张无庙台布局沿用同一可编辑推荐约定。已接受的六张配方与原Room不变，正式仍 **6/9**。当前T24/S254-R8-16 OPEN；T23 33/36余3，T27 5/6余1，三链0/3；随后两张优先经典图，其余18张后置。

本轮完成一个具体缺口：原Draft只读整件 `sourcePixelGeometry`，丢掉同一实物的内部规则部件。现增加服务器/离线持有的 `sourceParts` 精确分区，部件各自编辑属性，但保留 `sourceInstanceId/sourcePartId/sourcePartRole`；实际实物数量和规则部件数量分开。连续扫描线检查完整原生整数像素轮廓的无重叠等面积覆盖，保留孔洞，不用外接矩形代替几何。Agreement升级1.2，读取1.0/1.1；作者、语义编译与官方来源构造器使用同一扩展列表。客户端仍只改属性，不允许提交新几何。

本轮只验证这个已复现bug：冻结Skirmish3中的一个真实庙台按诊断切线拆为两件，首次94500 exit1为 `ACTUAL_NATIVE_PHYSICAL_PARTS_DROPPED`。修生产接线后96239的正向链已执行，负例断言却仅接受coverage错误，误报删到只剩一件时原本正确的 `PREMADE_SOURCE_PARTITION_REQUIRED`；只修该断言后96831 exit0，17可编辑定义/17编译组、16原始实物，来源构造成功，缺件和外扩拒绝。三次各有不同源码状态，无通过命令复跑、无全量门禁。**诊断切线与MID属性不是正式台面/坡道方案；没有创建Room、执行移动或授予地图准出。**

证据：

- 首次红：`build/native-physical-parts-red-WiGRId/native-physical-parts-fixture.json`。
- 中间错误断言记录：`build/native-physical-parts-green-Zygj66/native-physical-parts-fixture.json`。
- 最终专项：`build/native-physical-parts-final-PoqWza/native-physical-parts-fixture.json`；同目录 `parts-fixture-authoring.json` 为实际作者/编译输入，不是正式可玩地图。
- [六张实际Web范围和恢复](#最新六张无庙台地图真实网页准出)仍有效，原r4库/密钥/genesis及事实验证r47保留。现有网页包/宿主未重建、未重启；原主线对局未重初始化。

下一步按交付物推进：

1. 为Standard5/6各两件、Skirmish3一件庙台保存真实可站台面/斜坡/必要侧面及入口分区，接入已有冻结候选；输出原图叠线与独立电子约定，诊断切线不复用为正式设计。
2. 修原生Overlay的坡道/访问拒绝，接原有Size1/MID/base ground-mid/top mid-high与整底盘逻辑表面；输出实际规则接受/拒绝路径。当前这条运行接线仍未完成。
3. 用该实际地形冻结所选规模/部署/任务的底盘可达与入口，走原工厂/SQLite；输出三图冻结与Room证据。
4. 原ClientDomain真实Web操作/Replay/截图，全部符合后才将6/9更新为9/9；已过六图不重做。

本轮产品源码6文件（1新增共享分区模块、4作者/约定/来源接线、1已有具体bug专项），无Rules原子修改、永久无关新测试、构建、安装、来源更新、模型/子代理/K3、清理删除、提交或推送。Provider/token/cost为0/0/¥0。孤立的manual ability/relocation UI High及亮描边Medium维持原记录，不把局部作者通过冒充完整人机可用。

## 历史恢复：2026-10-07六张无庙台配方真实Web准出

### 最新六张无庙台地图真实网页准出

用户已批准其余五图沿用同一可编辑推荐电子约定；实际生产/冻结5/5，真实网页5/5准出，加首图**正式6/9，余3含庙台图**。范围是Standard1–4的54×36/2000/Hold Position/Gauntlet，Skirmish1–2的36×36/500/Hold Position/Char Plains，以及明确非官方逐件数值的地面预设。没有跨规模拉伸，不批准所有属性/任务运行/庙台访问/完整产品。T24/S254-R8-16仍OPEN余片未冻结，T23 33/36余3、T27 5/6余1、三链0/3；Lost Temple/Daybreak优先随后，其他18经典后置。

五图源精确掩膜绿复用；原图叠图与实际网页全部实物轮廓已查看。实际SVG1775/1657/1885/1031/932格逐一无漏/多/错配，父层Y翻转与原图匹配；五图冻结障碍格1088/1118/1198/604/551及五底盘双方进场、任务/整底盘象限可达均通过。每图真实ClientDomain初始化→P1先手→部署→结束激活，r0→4、四回执自动Replay verified/matches current，共20接受转换；三Standard有40mm雷诺，二Skirmish有六个32mm Marine。390px宽度零横向溢出；原图/规则/头像独立，Fit全图/局部及重放截图齐备。两个Skirmish先前超速Preview按原Rules拒绝、保持r2，缩短提案后通过，不改规则。详见 [五图截图与限定准出报告](ticket-24-five-nontemple-real-web-acceptance-2026-10-07.md)。

实际证据 `build/official-native-five-map-web-rKfpR2/five-map-selected-recipe-acceptance.json`；生产批次 `build/official-native-nontemple-batch-QT7Lr8`，新增web-admission-result.json指向实际验收。五个地图Room原SQLite/密钥/genesis保留，各自live-recovery.json更新r4/state/binding；原r0生产/启动证据不覆盖。宿主PID39726/39733/39740/39747/39754，端口60822/60821/60820/60818/60819，逐图目录在报告中。首图原r4/3966及原事实SQLite/r47不动；原主线对局未重启。宿主是独立恢复进程，不把PID记录当活性保证。

下一交付：Standard5/6各两座庙台、Skirmish3一座庙台，真实可站表面与入口作者→原Rules高度/通行→冻结任务/底盘→Room/Web准出；再两经典共同流程。完整人工对战High仍有手动能力/relocation参数registry未接，不能由地图准出冒充完整对局通过。隔离宿主模型/角色404单列；逐格描边偏亮和本地开发链接提示为Medium跟踪，不阻塞本配方。清理取消，无代码/新测试/旧绿重跑/构建/安装/源刷新/代理K3/删除/提交推送，Provider/token/¥0，trainingTruth=false。

## 历史恢复：2026-10-07首图真实Web准出

### 最新首图真实网页与r4恢复

**Standard1已选电子配方通过，正式1/9，余8官方图。** 仅54×36寸/Standard2000/Hold Position/Gauntlet及用户采用的地面推荐约定；不批准全部自定义属性、全部任务运行、隐式顶部/坡台，也不是完整产品或对局验收。T24/S254-R8-16仍OPEN，T23 33/36余3、T27 5/6余1、三链0/3；另有Lost Temple/Daybreak优先两张，其他18经典图后置。

用户已取消清理并授权替代浏览器。现成Playwright Chromium真实网页核对：1804格/30组全部渲染，逐格无漏格/错配、最大0.5 milli-inch中心舍入；复用源掩膜零缺失/多余/重叠及正确冻结1146障碍格/五底盘/40象限见证、五部署几何旧绿。推荐按钮保留手动Size3、官方Head Size1与Grass Size2；30/30属性预览可编译。真实UI按原ClientDomain初始化任务、选择P1、40mm雷诺进场(6.3,30.1)、结束激活，r0→4；自动Replay四回执verified/matchesCurrent。390px文档宽390，零横向溢出；背景与规则层独立开关。没有重跑旧绿/另点Replay、修改规则、新测试、Provider或构建。

一次交互工具超时重置后旧48841宿主退出；**新独立宿主3966**用原SQLite/原密钥/保存genesis恢复r2状态不变，再续两动作到r4。入口 **http://127.0.0.1:59771/room/official-standard1-corrected-freeze-admission**；原正确冻结目录 `admissions/standard1-corrected-freeze-pVy9WS/live-recovery.json` 已更新。当前第一回合Movement/player2/0–0，stateHash d25438d9d0f482a77e962adfc94ac64745d50b87f6977f943594a56425c6be8c，binding 2c238a9be5835c7a342aa0628a719ae2675671caae83c435fd64abf499c97843。保持当前Web包official-native-map-web-export-MbPiid/export，无Room重建。原事实Room的SQLite/revision47仍保留，旧CLI不再称运行。原始准入/启动回执不改写成最新状态。

完整截图、准出范围、实际操作及剩余交付见 [首图真实网页报告](ticket-24-standard1-real-web-acceptance-2026-10-07.md)。原手动UI仍有部分能力/relocation参数registry未接（完整人机High，非本配方地形门）；隔离无Provider宿主的机器对手/角色404和开发访问提示单列，不能宣称全部产品可用。用户2026-10-07已批准其余五无庙台图沿用同一可编辑约定，三庙台仍需独立表面/入口。五图批次 `build/official-native-nontemple-batch-QT7Lr8/batch-status.json` 已实际生产5/5、失败0：各自原ClientDomain→HTTP Adapter→Room工厂→SQLite→邀请/加入；Standard54×36/2000与Skirmish36×36/500分开，不拉伸跨规模。五图实际冻结审核均计入非零障碍格、五底盘、整象限目标、双方进场和任务可达性；网页与轮廓验收尚未准出，正式数量仍1/9。新网页宿主只恢复各自原SQLite/genesis，首图r4及原对局不变。清理取消，本轮无删除/去重/源刷新/安装/代理K3/提交推送，模型token/¥均0，trainingTruth=false。

## 历史恢复：2026-10-07首图已切换当前源码Web包

### 最新当前包与同房网页交接

T24/S254-R8-16仍OPEN；官方地图正式0/9、三链0/3，T23 33/36余3，T27 5/6余1，T24余片未冻结。首图真实浏览器/操作/边界截图仍未通过，其他八官方图与全部二十经典图范围保留；本次打包没有替代地图、完整对局或军表计划验收。

当前唯一宿主PID48841 live，入口 **http://127.0.0.1:58299/room/official-standard1-corrected-freeze-admission**。仍使用 admissions/standard1-corrected-freeze-pVy9WS 的原SQLite、原密钥与保存genesis；启动实际revision0、stateHash f430e4bb6ad0c899db8de15ee20209e54c88a61496ff55f8d8e979310111e421、binding 2c238a9be5835c7a342aa0628a719ae2675671caae83c435fd64abf499c97843均未变，stateChangedDuringBootstrap=false、checkpointMatches=true、warnings为空。新宿主已加载文档滞后提示及 `--web-root` 选项。旧19105宿主确切SIGTERM正常退出0，57082入口已退役；旧Web包保留可回退。原事实验证worker40568/revision47及命令行53960都保留，未投递新游戏动作。

**当前源码独立导出：** 复用既有 `build-ticket-14-web-static-v1.mjs` 的静态CSS→Expo流程，新增 `--local-output-directory` 模式：调用现有node_modules，不安装/corepack下载/联网刷新；新独立输出，不删除或覆盖旧包，不使用clear。现锁hash只记录，不受历史固定hash阻塞。模式统一传入app.config与客户端的两个本地导出开关；当前构建只限于当前源码新增地图编辑功能，并非全局后端验证。

首轮PID41094实际exit1/4.198s，CSS已成功1740ms；失败是新增local分支漏传PROJECT_D_LOCAL_WEB_EXPORT，Expo误要求生产AppLink源。补齐开关后用 `--reuse-static-css` 从Expo阶段续行，CSS和前端输入未变，不重复该已完成阶段。PID43478 exit0/157.893s，生成112文件/160,947,531bytes，local-build-receipt.json记录CSS复用、现锁/依赖版本与逐文件清单；Browserslist旧数据仅提示，未更新依赖。输出 **build/official-native-map-web-export-MbPiid/export**，不是Oct5旧dist。生成时间2026-10-06T16:35:09.576Z。

只核对**本次变动的新包资源**一次：新Room HTML、新入口JS及其CSS共3个请求HTTP200，逐文件hash/字节与该导出回执一致；总53ms，HTML明确引用new entry-c2475860be01719a05b3ebeac144f66a.js。生产JS将中文转为Unicode escapes，所以最初直接找中文/不同按钮名的观察未命中；从同一已取得的bytes以真实源码标记确认recommendedTerrainSetup、`填入推荐预设（保留手动修改）`中英文按钮及非官方电子约定说明存在，无请求/构建重跑。**编入包不等于交互功能通过**。旧API/原图资源/规则/几何/Replay绿全部复用，未运行新测试文件。

证据目录build/official-native-map-web-export-MbPiid：`build-config-red-receipt.json`、`current-export-process-receipt.json`、`local-build-receipt.json`、`actual-current-export-resource-read.json`、`web-host-handoff-receipt.json`。admissions里的web-host-ready.json及两个live-recovery.json已指向新宿主；原第一次HTTP及PNG证据保留为其原范围，不改名为新浏览器证据。

本轮CUA库存仍apps[]/browsers[]；此前替代本地自动化浏览器选择尚未答复，未擅自启用。下一实际交付：获准浏览器中打开上述**同一Room**，经原席位恢复/ClientDomain执行、核对美术与规则边界/重叠/覆盖并截图；不重建Room或重复当前包资源绿。首图收口后其余五非庙台/三庙台→两优先经典→对局/写表/复盘，其他十八经典后置。磁盘现实测约6.5GB，不再以旧ENOSPC阻塞。0Provider/token/¥、无代理K3/源更新/新依赖/提交推送，Slice未关闭。

本次源diff只涉及已有builder的本地独立输出/阶段复用及既有admission host的web-root选择；其余为恢复文档/生成回执。Harness按fact_probe_prompt记录：actual static read与同Room恢复真实，browser render/UI操作/策略记忆/训练候选均未新增；旧Rooms/核心规则保留，未取得真实Web证据不作formal/training promotion。

## 历史恢复：2026-10-07首图真实网页入口已接通

### 最新网页宿主与实际HTTP读取

T24/S254-R8-16仍OPEN。正式地图0/9、完整三链0/3，T23 33/36余3、T27 5/6余1，T24余Slice未冻结。首图规则/几何旧绿继续复用，其他八官方图、两经典优先图及后置十八图没有被本次网页接入替代。

新增 `scripts/serve-official-premade-admission-web-v1.mjs` 是可复用的**既有地图验收Room网页宿主**，不是第二个规则器或新对局工厂。它读取原SQLite、原worker-private密钥及保存genesis，经原ProductRoomSetupPort恢复冻结依赖，再使用原HTTP Adapter和Expo静态页面；仅监听loopback，不创建替代Room、不启动Provider。新建Room入口在这个验收宿主中关闭，原产品建房接口未改。

实际宿主PID19105仍live，入口为 `http://127.0.0.1:57082/room/official-standard1-corrected-freeze-admission`，对应 `admissions/standard1-corrected-freeze-pVy9WS`。原命令行worker53960保留且无待执行命令；网页操作时使用该宿主，不同时向命令行worker投递独立动作。宿主启动恢复前后均revision0、stateHash f430e4bb6ad0c899db8de15ee20209e54c88a61496ff55f8d8e979310111e421、binding 2c238a9be5835c7a342aa0628a719ae2675671caae83c435fd64abf499c97843。原事实验证房间worker40568/revision47/round2 Cleanup/1–0保持，不重建、不写入。

**本次唯一新增入口核对：** PID24076 exit0，6.406s，5个实际socket HTTP请求均200：前后公开manifest、动态Room的Expo HTML、入口JS、原ClientDomain以既有player1席位bootstrap。真实数据库仍1804地形格/30组，revision/state/binding均不变，无Apply调用。这证明新宿主和原客户端读取，不证明浏览器渲染、用户点击、边界显示或策略效果。证据在该验收目录的 `actual-web-transport-verification.json`、`actual-web-transport-process-receipt.json`、`executed-web-transport-driver-transcript.json`；不含席位值/私钥。

另外只读取新宿主的地图资源一次：`/assets/client/battlefield/maps/standard-d6-1.png` HTTP200、1,892,975bytes，SHA256与冻结原图2819cbf3…19a1d6一致，73ms；`actual-web-art-resource-read.json`保存证据。不能把资源200当成图与规则边界在网页中的视觉验收。

**恢复记录不是权威门禁：** 新宿主源代码随后将文档revision/hash滞后改为 `RECOVERY_DOCUMENT_LAGS_ROOMSTORE` 提示，以实际RoomStore及保存冻结依赖为权威；其他授权客户端在启动读取期间推进状态只作观察记录，原不可变RoomBinding仍保护。PID28168 `node --check scripts/serve-official-premade-admission-web-v1.mjs`仅执行一次，exit0。未重跑绿色HTTP核对；当前live进程是提示修改前启动的版本，本次匹配检查点的成功路径未改变。新提示分支未作运行断言，不以语法绿包装成分支验收。

**仍缺真实Web准出：** CUA本轮库存apps[]/browsers[]，尝试内置iab打开上述确切入口返回 `Browser is not available: iab`。本地已有自动化浏览器的替代授权仍待用户决定，未擅自使用。服务提供的是2026-10-05T14:53:12Z已有Web包，包含当前页面但尚未证明包含10月6日预设编辑新改动；验收若涉及这些编辑需一次相关Web导出，不重跑后端旧绿。没有截图，所有回执均 `actualWebVerified:false`、`formalMapAcceptanceComplete:false`、`trainingTruth:false`。

下一步在授权浏览器中读取/操作这个**同一正确冻结Room**，核对背景、规则边界、重叠和覆盖，留下实际操作与截图；按涉及源码一次导出当前Web，不重复本次HTTP/资源绿。首图收口后才推进其余五非庙台布局和三庙台布局，再Lost Temple/Daybreak、T23/T27/复盘。Provider/token/¥均0，未安装/外部联网刷新/代理K3/提交/推送。Slice未关闭，不创建“已验收”提交。

Harness：`harnessLoopUsed:true`，`targetGames:StarCraft TMG`，`promptPackRoutes:fact_probe_prompt`（无模型调用），`harnessToolsCalled:original ProductRoomSetupPort frozen restore / HTTP Adapter / ClientDomain bootstrap / actual static art read`；`uiTraceEvidence:HTML/JS/art HTTP only, browser render and screenshots missing`；`agentDecisionEvidence/memoryTraceEvidence/trainingTraceCandidates:none`；`rollbackOrDemotionRules:original Rooms, keys and rules retained; no formal/training promotion without actual browser and map gate`；`userVisibleChecks:new local entry responds; interaction/display unverified`。

## 历史恢复：Standard1五部署几何齐备、同房计分到revision47

### 最新五部署与真实任务计分

T24/S254-R8-16仍OPEN。用户采用推荐电子预设，仅首图Standard1的可编辑非官方约定已批准。正式0/9、完整三链0/3；T23 33/36余S248–250，T27 5/6余S272，T24余Slice未冻结。顺序仍为9官方＋Lost Temple/Daybreak，再回对局/写表/复盘，其余18经典最后。

**原房间恢复：** admissions/standard1-electronic-preset-XIZ4ZI/live-recovery.json是当前状态入口。LATEST revision47、round2 Cleanup、activeSideKey=null、firstPlayerSideKey=player2、player1以1–0领先；stateHash为04382eef0fa8183d95a0df2e7e1373fe423bc0abd8ceb438a99ed3d363b65dc4，binding不变。7个新真实接受转换40→47完成双方Assault/Combat Pass、先手席选择、marker3控制及计分。Goliath Supply2是该点唯一合格争夺单位。Cleanup需读取真实firstPlayerSideKey，不从null activeSideKey默认player1；错误席位空菜单不是规则器缺口。新增动作未Replay认证，不重复旧六回执Replay。

**实际地形LOS：** revision40只读原Elevation/逻辑整件union工具读取真实Raynor位置和五个marker，marker2被wall-6-west的49原格遮挡，其余四点可见。证据actual-standard1-marker-sight-observation.json；这不是单位间遮挡射击或控制距离资格的证明。实际任务控制/计分及7条公开接受记录保存在actual-standard1-control-score-observation.json。均为fact-probe，不是AI策略对局或Web截图；0Provider/token/¥。

**冻结任务分母与首图覆盖：** 既有bug fixture扩展official_task_draft_binding阶段。初始PID28242 exit1实际已成功构造Divide and Conquer/Gauntlet，失败原因是新增断言误读selectedMission.recordKey；原合同是selectedMission.profile.recordKey。没有证据支持修改规则器。仅修正该断言及对应selectedDeployment字段，唯一修后PID33637 exit0/21.149s：50/50原任务/部署绑定（25 Standard＋25 Skirmish），输入未改、无源刷新、未创建Room。目录diagnostics/official-task-draft-binding-{red,green}-v1。

Standard1在五种Standard部署下的完整底盘几何现已齐备，覆盖五种任务所需的任务点和四象限：复用已通过Gauntlet审核，其余Proving Grounds、Acropolis、Breach、Typhoon各一次新原规则只读查询，分别9.832/9.655/12.930/13.240s，全部certified，双方进场边可用，无不可达必要目标。消费实际初态1804格、其中1146普通障碍格，五类底盘、整底盘象限见证；没有用bbox或新模板。证据diagnostics/standard1-official-task-deployment-scope-v1/task-deployment-scope.json及四份deployment记录。25对共享5个部署几何审核，不重复同几何25次。**几何覆盖不等于25个任务运行Room完整验收**；目前产品建房预设仍只有Hold Position对应两种规模，不能宣称其余任务运行链已验收。

**工具恢复与当前阻塞：** 首次在交互REPL内查询超过45s导致kernel reset，原worker90640退出。通过原SQLite/原密钥及保存genesis恢复worker40568，实际bootstrap前后revision47/stateHash/binding均不变，完整trace/actions保留；没有重建原房间或发新密钥。四新几何查询改用独立进程41607，terminal exit0/46.751s，回执以process-receipt.json为准。后续长查询使用独立进程，短交互只轮询句柄。

尝试为纠正后的冻结审核创建独立验收目录时，mkdtemp返回ENOSPC。之后容量回升、确认没有半建目录并保留至少256MiB余量后继续该新交付，实际worker53960成功创建official-standard1-corrected-freeze-admission，目录admissions/standard1-corrected-freeze-pVy9WS。当前revision0/stateHash f430e4bb6ad0c899db8de15ee20209e54c88a61496ff55f8d8e979310111e421，matchBindingHash 2c238a9be5835c7a342aa0628a719ae2675671caae83c435fd64abf499c97843；它是独立地图验收Room，不是重置原revision47对局。只读真实SQLite确认1804格/30组与原首图初态逐格属性/组ID完全相同；新的冻结审核实际包括1146障碍格、五底盘、40整底盘象限见证，spatialReachabilityCertified=true，roomFreezeHash afde6f377ebf2e36b959e0717ca6d2a2d42b26f5d5881219f5d57a407a2546f5。actual-corrected-freeze-admission.json、actual-frozen-task-audit.json及该目录live-recovery.json保存证据。原旧零障碍审核没有改写；未重复移动/攻击/旧Replay，未删除文件。磁盘仍仅约171MiB且波动，列为容量风险，不宣称清理已完成。

**首图唯一剩余正式准出项：真实Web操作与截图。** 内置浏览器不可用，本地自动化浏览器的授权问题尚未答复。网页验收使用新正确冻结Room；原fact-probe的revision47历史保留。新Room目前只有原Client→HTTP handler→SQLite建房/邀请/加入，未提供监听socket或浏览器操作，不能把“ready”当作Web通过。

**下一交付物：** (1) 获得本地浏览器授权后完成真实Web选图/建房/操作截图。(2) 首图四项全部齐备后才记正式1/9并覆盖另五张非坡台；三张坡台仍需真实表面/入口和双向通行。当前本次代码diff只涉及既有fixture，另更新本checkpoint/CURRENT_WORK/根TASKS及上述durable memory；无新测试文件、旧绿全量复跑、代理/K3/付费调用/联网刷新/安装/删除/提交推送。harnessLoopUsed=true，fact_probe_prompt，trainingTruth=false。

### 最新同房回合与真实射击

以下为revision40历史记录；当前入口见[最新五部署与真实任务计分](#最新五部署与真实任务计分)。

T24/S254-R8-16继续同一worker90640、SQLite和原密钥，未重建房间。前轮已实际修复两处任务审核缺口并执行Grass/绕行，是progress；本轮新增23个真实接受转换，revision17→40，也是progress。恢复目录仍为`build/ticket-24-official-premade-map-source-review-20261006-v1/admissions/standard1-electronic-preset-XIZ4ZI`，当前以其中`live-recovery.json`和实际进程为准。

**下一步恢复顺序：**

1. 确认现有worker90640句柄仍live，读取原房间当前state/合法菜单。LATEST为revision40、round2 Assault、player2、0–0，stateHash`8b2c7a4fbe9914da6c02f635ce53a67bd6f44ceb681a4f2e10ca6ea571972131`；binding仍`e6e749203044c240de5f2ca5ac2b28a4faae9eba509dc621b09b1ccec8fc7eac`。没有挂起命令。Goliath(31.3,21.9)、Queen(31.3,8.7)、Raynor(6.3,24.1)，Queen HP7/9、damage2，其余预备队。原Goliath射击序列及激活已经合法结束。
2. 首图仍缺实际合格遮挡案例、适用任务/部署范围、纠正审核进入正式Room冻结及真实Web。继续实际player2窗口或原只读规则工具取得对应证据；下一个回合任务控制可检验Goliath与marker3的实际资格。旧Room零障碍审核保持历史，不改写或重标为正确冻结。当前Room是fact-probe，不是AI策略对局。
3. 首图四项准出均完成才增加正式通过数；再覆盖其它五张无坡台图，三张坡台另补真实表面/入口/通行。9官方→Lost Temple/Daybreak共同流程→对局/写表/复盘→其余18图。保留完整范围，不把当前一个任务组合等同全部组合。

**本轮实际交付。** 原Pass/Combat/任务控制/计分/终局检查/回合末效果/清理刷新/下一回合先手/任务初始化全部沿Client→HTTP handler→SQLite→原Rules执行。第二回合Supply Pool为两席各8，onTable为3/1，available为5/7。Goliath原7寸Move实际6.7寸到(31.3,21.9)，32.505s；Queen原4寸Move实际3.922寸到(31.3,8.7)，31.590s；完整80mm底盘及地形检查通过，未跳置位置或阶段。

revision37原射击菜单允许Goliath的Autocannon/Scatter Missiles/Haywire Missiles打Queen，8寸Underbelly Machine Gun被`SELECTED_RANGED_NO_VISIBLE_TARGET_IN_RANGE`排除。原Autocannon实际Preview/Apply成功到revision38，63.951s：底盘最近边缘10.05寸、normal range、一个贡献模型、一个可见目标。原核分配18个骰位（9 hit、0 surge、9 armour、0 evade）；这是上限预分配，不是实际掷18次全部参与。原值为`[4,1,2,5,2,6,6,2,1,3,6,6,1,5,2,4,1,3]`，4hits、实际4颗armour/2saves、剩5颗预分配armour未用、2damage、Queen HP9→7，Supply仍1、未移除模型、无surge。随后原finish_ranged_attack_sequence到39，finish_activation到40/player2。

证据：`actual-standard1-ranged-attack-observation.json`保存原菜单、实际空间证据、骰子/伤害、23个公开接受转换及恢复摘要；`actual-standard1-autocannon-public-journal.json`保存真实公开接受记录。攻击为stateRevision38/publicJournalSequence39，二者不是同一计数；按payload.postStateRevision定位，不凭日志序号猜动作。第一次REPL观察变量未定义发生在发送命令之前，仅读回已有菜单继续，未重发攻击。

新攻击后的只读原Elevation→logicalGround LOS观察确实检查29个未移除物件组/1755实际格，使用`analytic_dual_line_rectangle_union_partition_v1`，结果visible，未用bbox替代轮廓。该观察读取的是damage后revision38，而真实攻击LOS哈希属于prestate37；原geometryAdapter哈希包含完整projected pieces，故伤害/行动状态变化后哈希不同是预期，不冒称精确攻击前态重现、不作为新的阻塞或再跑检查。实际攻击自身的modelPairEvidence/LOS哈希留在公开日志。真正qualifying blocked sight案例仍未完成。

本轮无源码修改、无新测试/构建/旧绿重跑/Replay重跑；只运行真实新动作及其一次只读观察，更新本checkpoint/CURRENT_WORK/根TASKS，PROJECT_MEMORY无新增durable项不改。原revision6六回执Replay证据保持，7–40未新Replay认证；后续只对新增受影响范围收口。63.951s射击为真实API性能优化项，不是模型决策耗时；不以预算删策略。0Provider/token/¥、trainingTruth=false，无代理/K3/源刷新/联网/安装/删除/提交推送。内置浏览器不可用和替代本地自动化选择仍未解决，不生成伪Web截图。

harnessLoopUsed=true，targetGames=[starcraft-tmg]，promptPackRoutes=[fact_probe_prompt]；工具为load_legal_space/preview_finite/preview_parameterized/confirm_and_apply_preview/state/read_only_sqlite；UI/Agent/记忆/训练证据为空。回退条件仍是源格或组身份丢失、静默覆盖属性、改写冻结旧Room。正式0/9、T23 33/36余3、T27 5/6余1、T24余片未冻结、完整三链0/3，SliceOPEN。

### 最新验收顺序与入口字段修复

以下为早期恢复记录，保留标题以维持已有历史链接；当前断点以[最新同房回合与真实射击](#最新同房回合与真实射击)为准。


T24/S254-R8-16仍开放。用户要求先完成地图验收，再回到对局；前一说明回合仅核对状态，为no progress。本轮有实际产品代码修改和一次修后门禁。优先范围是**官方九张（六Standard、三Skirmish）加Lost Temple/Daybreak两张，共十一张**，不是官方七张加两张；其余十八经典图最后扩展。T23 33/36余S248–250、T27 5/6余S272、T24余Slice未冻结，完整三链0/3；官方source9/9、正式0/9不变。

下一步先完成Standard1的完整闭环，再用同一流程覆盖其它五张无坡台布局，三张坡台随后处理；坡台工作不阻塞六张无坡台图。每张正式验收同时需要：

1. 原图与规则轮廓、属性覆盖/叠层、真实尺寸及完整底盘边界一致。
2. 适用冻结任务/部署实际加载，必要进场/控制目标可用，满足合理平衡；不要求全底盘通过全窄路或严格镜像。
3. 原Client→HTTP→SQLite→原Rules执行部署、移动、攻击及适用LOS/掩体/高差/坡道，Preview/Apply/Replay一致。
4. 真实Web选图、建房、操作及截图证据。源码/诊断通过不替代正式地图通过。

#### 已修的具体bug

既有native fixture的native_ramp_access_forwarding阶段已在上一开发回合完成红例：PID58609 exit1。Standard5、Standard6、Skirmish3传入显式accessPoints，但编辑器后端和属性约定丢掉该字段；编译器另拒绝ramp class。原诊断端口取自源轮廓极值附近，**不是经审核的真实坡口、可容纳完整底盘或高度分区证明**。

本轮只改三个产品文件：

- terrain-authoring-agreement：显式accessPoints编辑/接受/读取；1.1写入、兼容已有1.0约定；坐标拒绝null/字符串后使用原SpecialTerrain canonical normalizer。Ramp固定Size1/MID/可站，两个端口base ground-mid、top mid-high；端口ID归属物理组，跨组复用拒绝。未提供的新可选字段不写进旧定义。
- semantic-rules-adapter：ramp显示class可用ordinary_cover，但实际kind/size/height保持显式值；入口随源组件进入整件物理组并按ID归一，实际源格相交检查不用bbox替代。编译记录验证对照原约定端口；普通MID无入口继续为空，经典地图分支不改。
- premade-map-configurator：预览单独输出整件terrainAccessPoints，未把端口复制到每个rulesTerrain碰撞格。

修后仅一次原具体阶段：PID71453 exit0，1499ms，三图editedRetained/acceptedRetained/previewRetained及inputUnmodified均true，每个被选诊断坡台恰有两个端口。证据在diagnostics/native-ramp-access-green-v1/native-ramp-access-forwarding-fixture.json和真实process-receipt.json；红例在native-ramp-access-red-v1。既有fixture阶段保留，无新测试文件；本轮不重跑MID/High/Grass/容量/Replay旧绿或全量门禁。

#### 仍未完成与恢复限制

入口字段保留不代表正式Room已支持Ramp。原Room overlay仍显式拒绝native ramp/access，尚需真表面/入口分区、完整底盘双向通行/侧入拒绝与原SpecialTerrain运行接线；不绕过该High。UI入口编辑和实际Web也未证明；本轮内置控制入口实际返回apps[]/browsers[]。

用户本轮已明确答复“采用推荐电子预设”。共享authoring模块新增推荐电子约定，原preview和Expo地图编辑器提供同一份值；按钮保留手动编辑，重编译后才可创建。已知Head Statue官方Size1保留；Shrubs推荐选Grass后固定Size2；Shard推荐Size1，墙/气矿/旗帜推荐Size2，Obelisk推荐Size3。这些逐件选择、直立物件无可站顶部和分组均明确是可编辑电子约定，不宣称由图片推得官方值。完整Lost Temple Ramp装配保留待分区，未把整座庙台设为可走坡道。

#### 原生任务审核修复与真实草丛行动

本轮仍是T24/S254-R8-16、首图Standard1优先。前轮revision6/六回执通过后，本轮沿同一worker90640和SQLite继续实际行动，属于progress；旧诊断revision8及旧源不变。正式0/9、T23余3片、T27余1片、T24余片未冻结和完整三链0/3不变。

**具体High接线缺口一：原生Size≥2直立物件未进入任务审核。** 实际Room会拒绝80mm底盘压墙，但其冻结任务audit的blockingTerrainPieceIds是空数组。现有bug fixture增加native_ordinary_reachability阶段，消费实际保存的推荐预设与revision1只读SQLite配置，先由原configurator/compiler重建并逐格对照原1804格，再检查冻结前的可达性投影。PID38128 exit1：应传18物件组/1146普通Size≥2障碍格，实际0；属性/编译输入完整且未修改。仅修semantic-room-freeze中明确accepted_premade_per_group_v1/native-policy分支，转发原kind/Size和全部实际格，不用显示class默认、bbox或改成impassable。修后本阶段只跑一次，PID39141 exit0/12.177s，1146/1146；当前纯工厂审核实际消费了这些格，未改旧Room。

**具体High准入误判二：整个象限被当成中心点。** 上述39141真实工厂失败已是红证据：south_west和north_east的抽象中心落在wall-4轮廓，报告target_overlaps_blocking_terrain；五个官方Mission Marker仍可达，不能由中心点失败推成整个象限不可达。显式原生ground-only配置改用已有whole_base_area_v1和canonical_round_or_circumcircle_grid250_v1：完整底盘在四个象限中的真实可达见证、0.25寸导航步长和原精确扫掠距离；不移动任务点、不删墙、不改源像素，不把native MID/HIGH/ramp偷偷纳入旧栅格高地。此前classic/V2/V3路径不改。既有fixture的native_quarter_area_admission新变体只跑一次PID44848 exit0/34.465s，工厂准入成功、1146障碍格、五类底盘/两席/四象限40/40见证，五任务点可达。

三个进程的真实回执及结果分别位于diagnostics/native-ordinary-reachability-red-v1、native-ordinary-reachability-green-v1、native-quarter-area-green-v1；第三目录actual-current-map-task-audit.json保存完整纠正审核。第一次投影绿并不代表地图通过，其factoryAccepted=false；第三次是另一个已实际失败的象限语义缺口修复，不重跑旧绿。两项验证都只是纯工厂/投影，未建新持久房间或重放旧对局。

admissions/standard1-electronic-preset-XIZ4ZI/actual-standard1-task-audit-assessment.json将纠正审核与**相同原Room几何**绑定，明确旧冻结零障碍审核不再用于验收、旧Room不被改写。五类底盘各自比较原部署下成对任务1↔2、3↔4和中点5，双方可达，网格路线估计差最大0.25寸；这支持当前冻结配置的合理静态几何机会，不证明胜率或真实移动预算，也未覆盖全部官方任务/部署组合。

**真实地形交互已新增。** Raynor从red-entry-1合法进场至(6.8,29.9)，24.877s到revision7，结束激活25.687s到revision8；P2先Pass，P1旧finite key被UNCHECKED_ACTION_REJECTED且未执行，读取当前菜单后合法Pass到revision10/Assault，P2选择P1先行动到revision11。原Run7寸域实际执行(6.8,29.9)→(6.8,25.1)→(6.3,24.1)，路径5.918寸，Preview/Apply成功36.940s到revision12；结束激活到revision13。actual-native-grass-run-observation.json通过原codec只读SQLite证明shrubs-nw-1全49格移除，其余七组均保持，Raynor仍ground/40mm/Size2。

Queen按实际4寸Run域由(27,2.4)到(30,5)，31.340s成功至revision14，结束激活21.562s至revision15。Goliath80mm原Run7寸域沿(27,33)→(31.3,30)→(31.3,28.6)，路径6.643寸，实际绕北气矿源轮廓，33.618s成功至revision16；结束激活20.232s至revision17。不是改坐标/删地形/跳阶段，都是原Client→HTTP→SQLite→Rules的Preview/Apply回执。

**最新恢复点revision17/round1 Assault/player1/0–0**，stateHash330b35ef7df56401f9d1fc9e5b5afd2e524ff9b8821870c15c13f4b6e923a426；非空binding仍e6e749203044c240de5f2ca5ac2b28a4faae9eba509dc621b09b1ccec8fc7eac。当前Goliath(31.3,28.6)、Raynor(6.3,24.1)、Queen(30,5)，其余均预备队；这是地图fact-probe，不是完整AI策略对局。live-recovery.json已保存当前实际state、缺项及三回执引用；之前仅revision6六回执已Replay验证，新增动作尚未宣称Replay通过。继续worker90640同SQLite/原密钥，先查player1当前合法菜单，按原Pass/Combat/Cleanup阶段继续到下一回合，兑现实际攻击/LOS；不重新建房/发钥或跳置单位/阶段。

本轮只改semantic-room-freeze产品模块和既有具体bug fixture，未改规则原子、Prompt/Skill或Agent策略。更新唯一checkpoint/CURRENT、TASKS、durable memory。内置浏览器重新读文档/getState仍apps[]/browsers[]；本地自动化浏览器授权问题仍未答，不用绘图冒充Web截图。harnessLoopUsed=true、fact_probe_prompt、0Provider/token/¥、trainingTruth=false、UI/Agent/记忆证据为空；无代理/K3/网络刷新/安装/删除/全量或旧绿重跑/提交推送，SliceOPEN。回退条件：遗漏障碍/替换轮廓、错误象限语义或影响历史冻结Room，撤回对应Adapter增量，不改旧数据。正式准出还需攻击/LOS、适用任务范围与真实Web操作截图。

#### Standard1推荐预设已进入真实房间

新验收目录：admissions/standard1-electronic-preset-XIZ4ZI；Room ID official-standard1-electronic-preset-admission，worker PID90640，使用原Client→真实HTTP handler→文件SQLite→原Rules，不是浏览器或模型决策。这是用户采用推荐预设后的新验收房间，**不是重置原对局或原revision8诊断房间**。新密钥/两席凭据仅在0600 worker-private.json；可恢复时使用同一DB/密钥，不能重跑创建脚本。

当前已实际建房：双方2000、Standard54×36、15单位、5原任务点、1804原格/30物件组。只读SQLite通过原codec读取证明混合Size1/2/3与8组Grass确实加载，不是预览标签。agreed-electronic-preset.json保存用户决策引用及逐件来源；actual-runtime-map-configuration.json是revision1实际配置，source-art-visual-review.json记录原图/轮廓实际目检，复用旧native几何回执不重跑旧绿。已执行任务初始化23.187s到revision1、选择player1先行动16.847s到revision2；80mm Goliath中心y35在桌内但底盘越界候选拒绝PROPOSAL_INVALID，随后(27,33)合法进场27.684s到revision3。接续结束激活/第二席合法菜单已发送，完成状态以live句柄和trace实际回执为准。

后续实际回执：Goliath结束激活19.915s，到revision4/player2；Queen80mm底盘在(45.543,2.4)压真实south-east墙轮廓，Preview拒绝PROPOSAL_INVALID，7.047s且revision未变；Queen沿blue-entry-1从(27,-1.575)到(27,2.4)，实际3.975寸不超过4寸预算，合法进场23.893s到revision5；结束Queen激活29.628s到revision6/player1。双方旧菜单首次查询均发现版本陈旧并刷新，没有执行旧候选；接续当前菜单可用，这是交替行动后的菜单更新，不是重复已通过门禁。

最新恢复点为revision6、round1 Movement、player1、0–0；Goliath(27,33)、Queen(27,2.4)，其余单位仍在预备队。非空matchBindingHash e6e749203044c240de5f2ca5ac2b28a4faae9eba509dc621b09b1ccec8fc7eac；当前stateHash f5d7c4d8a9cbc6cb11f0093f503db2f66ee9af68b692adc673fc37b13f9f0f02。首次新Room Replay一次23.511s，matchesCurrent=true、receiptCount=6、replayedTailReceiptCount=6、checkpointUsedForVerification=false，与当前revision/state一致；它不重跑旧诊断房六回执。驱动已修正读取envelope.matchBindingHash，不使用旧错误嵌套字段。executed-driver-transcript.json及executed-command-transcript.json留存实际驱动/输入，trace.json持续记录实际回执/终态；live-recovery.json记录本次实际摘要。后续仍需真实移动地形交互、攻击/LOS、任务公平性与真实Web证据，未提升正式0/9。保持worker90640/同SQLite/同密钥，不重建。

新增预设按钮仅一次相关TSX语法检查PID90647 exit0/TS5.9.3/0诊断；它不是Web验收。内置浏览器实际尝试createBrowserTab返回Browser is not available: iab；已异步询问是否可用项目现有本地自动化浏览器，不安装新依赖，尚未答复。五个必要产品文件（其中两个与入口修复重叠）、既有bug fixture及四恢复记录；无新测试文件/旧绿全量重跑。下一步沿用90640同房推进，而不是从头建房或回性能支线。

原诊断SQLite/原密钥native-product-worker-fixed-Ch3IyV保持revision8/player2/round1Movement/0–0；入口字段阶段未创建/恢复/改写Room，71453修后验证已terminal；推荐预设阶段的新验收Room另记于上一段。harnessLoopUsed=true/fact_probe_prompt，检查包含配置无丢失及新Room实际任务/完整底盘部署，UI/Agent决策/记忆证据仍为空，trainingTruth=false，Provider/token/¥均0。无代理/K3/网络刷新/安装/删除/提交/推送。若端口丢失、跨组件复制或源格被改写，撤回本增量，保留旧房冻结版本。

## 历史恢复：原生 MID 表面接线完成

### 最新原生MID表面接线

T24/S254-R8-16仍开放。上一轮归一化/Grass修复及原房间revision8是progress；本轮未恢复任何房间、未做性能优化、未重复旧绿或调用Provider。源/便携/目录9/9、正式0/9；T23 33/36余S248–250，T27 5/6余S272，T24余片未冻结、完整三链0/3。官方9→Lost Temple/Daybreak共同流程→对局写表复盘→其余十八图最后不变。推荐电子属性约定问题尚无回复，不能默认为批准；先推进与该选择无关的原生高度接线。

#### 本次具体缺口与修复

冻结核心印刷57/PDF59规定水平Size1/2为MID GROUND，Size3+为HIGH GROUND。既有全底盘逻辑表面联合检查已支持mid，但native author→compiler→Room overlay只允许high；是接线缺口，不是缺少规则原子。

仅修改三个文件：

- `official-competitive-map-semantic-rules-adapter-v1.mjs`：显式ordinary/Size1或2/standable/mid属性能通过native profile分类；仍保留实际属性，不套class默认。所有native standable profile都显式保留空accessPoints；未凭空创建坡道或入口。High要求Size3+，与原overlay原有条件一致；经典图的high/access分支语义未变。
- `official-competitive-map-semantic-room-freeze-v1.mjs`：native普通可站表面支持mid/Size1或2，使用原整数边缘实际格及高度ledger。ramp/access仍拒绝，未以本次修复伪装成完整坡道支持。
- 既有 `official-premade-native-binding-actual-fixture-v1.mjs`：native_surface_author_overlay新增显式 `--surface-tier mid_ground`具体bug变体；旧high案例不执行。保存原author输入、当前编译结果和实际Rules同层Move；原输入不被修改。

| 实际进程与diagnostics目录 | 结果 |
| --- | --- |
| 46065 exit1 /native-mid-surface-red-v1 | actual author拒绝SEMANTIC_RULES_PREMADE_PROFILE_CLASS_SHAPE_UNSUPPORTED:geyser-south；不是导入/源准备失败 |
| 47186 exit0 /native-mid-surface-green-v1 | 修改后同一个新MID变体仅跑一次；1804原格、30逻辑组、选定表面48格；实际边界格完全相同，Size2/MID/可站属性保留 |

修后真实冻结数据工厂及SelectedRoster Rules执行：Raynor实际40mm圆底盘，从(26.8,9.15)移动到(27.25,9.15)寸；Preview→Rules Apply成功，后态mid，支撑ID为实际触碰记录，原state未改。由MID向ground候选无Access Point时拒绝 `SELECTED_SPATIAL_ACCESS_POINT_REQUIRED:0`。这是直接Rules seam诊断，不是HTTP/SQLite签名动作、合法部署历史、Agent决策或Web截图；没有宣称气矿在官方地图上本来就是MID，测试约定明确非官方/用户批准。

各目录保存native-surface-author-overlay-fixture.json及真实process-receipt.json；绿例另有compiled-native-surface-overlay.json。本次不重跑原High/Grass/归一化/六回执Replay/源码全量门。新门实际导入并执行三个改动文件及原Rules路径，没有另加无关语法/构建验证。

#### 下一交付与准出边界

1. 原生坡面和平台的显式表面定义、两个真实入口：base连接ground↔mid，top连接mid↔high，按原SpecialTerrain合同输入；入口还需与源轮廓/目标表面相符，不能每条细格复制同一个ID，不能用bbox冒充实际可走面。普通MID成功不代表Ramp成功。
2. 三个含Lost Temple Ramp装配布局（Standard5/6、Skirmish3）逐源完成该定义，实际双向进入/离开、侧入拒绝、完整底盘/支撑与高度验证，再正式Room动作/Replay。原装配轮廓是美术源，图像本身不证明每处高度；保留完整物件身份及独立表面/入口约定。
3. 六个无坡台布局先采用经用户选定的电子属性/实物组约定，实际冻结任务/底盘部署移动攻击LOS与Web准入。待用户选择的推荐约定明确非官方值、可编辑；未收到选择前不创建正式默认。
4. 官方两档分别验收，保持Skirmish≤1000/36×36、Standard≤2000/54×36、Grand≥2001/72×36（无官方Grand源）及按面积的地形建议；500/2000是预置预算，不缩放底盘/射程。

旧诊断SQLite恢复点仍revision8/player2/第1回合Movement/0–0，原DB/密钥位于native-product-worker-fixed-Ch3IyV，最新动作证据native-normalization-continuation-ssLBvK；没有新房间进程在后台。MID两进程terminal，0Provider/token/¥，trainingTruth=false，harnessLoopUsed=true/fact_probe_prompt；用户可见证据是actualRules同层移动/无入口下降拒绝，UI/Agent/记忆证据为空。若actual cells变化、错误高度或无入口下降被放行，应撤回此native MID Adapter增量，不改旧房间。三源码+四恢复文件，无新测试文件、代理/K3/网络刷新安装删除/提交推送；Slice开放，goal active。

## 历史恢复：归一化修复收尾，回到地图属性

### 最新归一化修复与地图属性

T24 / S254-R8-16 开放。上轮已确认 PID20366 存活，本轮沿用同一进程及原 SQLite/密钥，不重新建房。官方源/便携/目录9/9，正式电子地图0/9；T23 33/36余S248–250，T27 5/6余S272，T24余片未冻结，完整三链0/3。官方9→Lost Temple/Daybreak共同流程→对局/写表/复盘→其它十八图最后不变。用户质疑性能支线取代地图工作后，当前归一化修复只收尾一次新激活，不继续扩展性能支线。

#### 已收尾：同一个不可变 Envelope 的重复归一化

单次实际 Preview CPU采样指向 canonical normalize/hash及复制，而不是模型或主要空间求解：采样Preview7.189s，采样函数inclusive时间重叠，不能相加。既有具体bug夹具增加 native_preview_normalization 阶段；Inspector真实函数调用覆盖证实一次Preview归一化4次，其中同一前态重复处理。没有新测试文件或旧绿复跑。

- `transition-v1.mjs`：每个AuthorityEngine私有WeakMap，只复用完整、深冻结、无accessor/循环/特殊prototype/稀疏数组的JSON Envelope。schema、game/room/revision、MatchBinding/依赖/签名及hash形状检查仍在复用之前；命中后给Rules独立克隆。mutable/shallow-frozen输入仍走原验证，无客户端缓存真相或Hash豁免。
- `in-memory-room-v1.mjs`：从RoomStore读到的Envelope作为不可变快照深冻结；Apply替换Envelope，grants/previews/confirmations/leases仍分别可变。没有存储schema或历史Rules变更。
- 既有native fixture：同一个已保存房间恢复，单次真实Preview的normalizeAuthorityState调用计数，并将完整pendingPreview.core与红例逐字比对；不创建新房、不Apply。

| 一次针对性验证（diagnostics目录） | 结果 |
| --- | --- |
| native-preview-normalization-red-v1 / PID14458 exit1 | 归一化4次，14.323s；revision6未变，具体错误NATIVE_PREVIEW_REPEATS_PRESTATE_NORMALIZATION:4 |
| native-preview-normalization-green-v1 / PID18043 exit0 | 修后仅一次：归一化2次，10.815s；完整Preview core相等，revision6未变 |

时间是同精确覆盖工具下的Preview，不是整个Agent行动。旧Queen部署71.297s的全链一分钟目标仍未获普遍证明。

#### 已兑现：原房间的新激活，不重复六条旧回放

新证据目录：`build/ticket-24-official-premade-map-source-review-20261006-v1/diagnostics/native-normalization-continuation-ssLBvK/`。PID20366恢复原 `native-product-worker-fixed-Ch3IyV/room.sqlite` 和0600 `worker-private.json`，没有重放初始化、重新发密钥、触碰旧真实房间或重复已通过的六回执Replay。

| 实际新动作 | 结果 | 完整驱动时间 / HTTP Preview、Apply |
| --- | --- | --- |
| Goliath2 deploy | revision6→7，(34,33)寸、实际80mm完整底盘；后态与红/绿预览完全相等 | 47.620s /10.230s、11.232s |
| finish_activation | revision7→8，player2接下一激活 | 33.627s /5.672s、11.782s |

当前：第1回合Movement/activation_phases、player2、双方0分；Goliath1(27,33)、Goliath2(34,33)、Queen(27,2.4)，其余预备队。revision8/stateHash `da19f810d9d3245cab6b18bcaf9d590840642dfd4c5d6fd881959b5264d8b422`。revision7/stateHash `e18911b99c50c023a70018e8f825c7b38b16cf7bbb371ea146d81346fd36ed05`，与原Preview期待值一致。两条实际Receipt的非空matchBindingHash均为 `7489676e5f855b16c5980c999a641d383004feb9239b0ba8afc978f2705ea6c8`；不使用raw summary遗漏的binding字段证明一致。

保存trace.json、execution-summary.json、executed-driver-transcript.json、真实process-receipt.json；16次HTTP调用，公开材料对5个真实私钥/HMAC/加密密钥/席位字符串检查无泄漏。只关闭本诊断Store并结束stdin，20366 exit0。恢复时继续原DB/原密钥，不能运行创建初始化；当前新尾部尚未重放，新checkpoint未另认证。allSize2/ordinary诊断约定仍不升级为正式地图/策略/Web准入。

#### 回到地图：Grass固定Size错误已修

冻结原文印刷57/PDF59及印刷78/PDF80明确Grass为Size2，Ramp为Size1/MID GROUND；这些不是可由setup任意更改的数值。没有刷新规则或单位数据，也没有因为组件名就自动认定某物为Grass。

实际共用地图preview此前允许操作者指定grass/size1，并编译为49个Size1格。已有fixture新增native_grass_size阶段只复现这个具体bug：PID34457/red exit1证实Size1被接受；`official-premade-terrain-authoring-agreement-v1.mjs`增加Grass必须Size2的共用约束后，PID35324/green exit0一次验证，Size1拒绝、Size2原49格保留。证据：diagnostics/native-grass-size-red-v1及native-grass-size-green-v1，各含fixture/真实进程回执。不改原子、Rules内核或任何旧Room，不将测试属性当作正式约定。

#### 地图下一步：六张普通布局、三张坡台布局

| 布局 | 原物件实例 | 正式待验收的增量 |
| --- | --- | --- |
| Standard1–4 | 每张30 | 逐件电子属性/实物组约定→实际任务/底盘部署移动攻击LOS→Web |
| Skirmish1–2 | 每张15 | 同一流程，绑定36×36和对应冻结任务，不拉伸Standard图 |
| Standard5–6 | 每张32 | 上述流程，另需平台/坡道表面分区、入口、高度与支撑 |
| Skirmish3 | 16 | 上述坡台增量，保留Skirmish实际尺寸 |

共230个原物件实例，不等于230个开发Slice、规则原子或碰撞矩形。当前portable证据仅明确15个Head Statue为Size1；其余值不能从图色或旧allSize2诊断推成官方事实。完整Lost Temple Ramp装配对象的轮廓包含平台/坡面，不能把整块装配几何套成一个Size1可走坡道。原生authoring分类尚不支持mid/ramp配置，三坡台图必须补真表面/access接线，不得把null分类或整台替代成成功。

已提出非阻塞选择：未逐件官方规定的属性是否采用可编辑、明确标为电子桌面约定的推荐预设，或由用户逐件指定；尚未收到答复，不能宣称默认已批准。官方已固定的Grass/Ramp等语义必须遵守。内置Web及正式属性/任务准入仍未证明；不再以性能支线继续挤占地图工作。

本增量4个必要源码文件（其中fixture共用两bug阶段）及4个恢复文件；harnessLoopUsed=true/fact_probe_prompt，0Provider/token/¥，trainingTruth=false。无新测试文件、无旧绿/全量复跑、无代理K3/网络刷新安装删除/旧Room重启/提交推送；所有本轮子进程terminal，Slice仍开放，goal active。

## 历史恢复：原生 Standard2000 客户端容量修复、实际 SQLite 部署与恢复回放

### 最新原生地图容量与实际SQLite动作恢复

T24 / S254-R8-16 仍开放。上一段私有建房接线是 progress；网络恢复后确认原 PID28153 存活，继续同一个新诊断房间，不重新初始化或触碰旧真实 Room。官方源/便携/目录9/9、正式可玩0/9；T23 33/36余S248–250、T27 5/6余S272、T24余片未冻结、完整三链0/3。官方9→Lost Temple/Daybreak共同流程→对局/写表/复盘→其它十八图最后，目标范围保持。

#### 容量 bug 与一次针对性修复

真实 Standard2000 客户端建房 POST200，但 GET 的合法投影是4,651,972bytes，超过旧4MiB上限，报 TRANSPORT_RESPONSE_TOO_LARGE。冻结初态不是空军表：双方2000、54×36寸、15单位、5原任务点、1804原生矩形/30实物组。没有删除地形或缩小军表。

- `authoritative-transport-adapters-v1.mjs`：共享有界应用投影容量16MiB，保留显式覆盖；不是模型 prompt/叙事/策略长度限制。
- `projection-store-adapters-v1.mjs`：AsyncStorage 缓存使用同一容量，避免读取成功却缓存失败；无存储 schema/migration 改动。
- 既有 `official-premade-native-binding-actual-fixture-v1.mjs`：扩展同一个具体 bug 的客户端建房阶段，增加显式 Standard 输入、实际字节及真实 AsyncStorage Adapter/KV 写入证据。原 Skirmish 已过案例不重跑，没有新增测试文件。

| 进程 / 目录（diagnostics 下） | 实际结果 |
| --- | --- |
| 25258 exit1 / standard-native-payload-red-v1 | POST200/GET200，随后客户端因4,651,972bytes拒绝；缓存未写，原诊断 aggregate 不变 |
| 27136 exit0 / standard-native-payload-green-v1 | 修改后仅一次同 Standard 案例；POST/GET/LegalSpace均200，缓存4,652,278bytes/verified_write；返回、subscriber、KV无凭证，原 aggregate 不变 |

两次各保存 official-client-room-creation-fixture.json/真实 process-receipt.json。此前冷启动14803 exit0已证明当前冻结源+Standard工厂正常；持久 REPL 的旧 ESM 缓存导致一次准备错误，不是规则或源数据退化。以后修改模块后的运行证据使用新的 Node 子进程，REPL仅用于文件/句柄检查。另一次 worker19407 exit1保留真实容量失败；未在退出前保存其生成密钥，不能声称该失败诊断 DB 可恢复。正式宿主原有持久密钥路径不因此改动。

#### 实际 Client → HTTP → SQLite → 原 Rules 动作

证据目录：`build/ticket-24-official-premade-map-source-review-20261006-v1/diagnostics/native-product-worker-fixed-Ch3IyV/`。PID28153由当前模块冷启动，一次创建 `diagnostic-native-standard-sqlite`，真实 host 建房/第二人邀请加入。HTTP transport 调真实 handler（无监听 socket），实际文件 SQLite/WAL；不是内存 Room、浏览器或机器决策。服务端密钥/席位在发放时保存到0600 `worker-private.json`，不进入公开回执。

| 实际命令 | revision / 结果 | 墙钟时间 |
| --- | --- | --- |
| 任务开始、选择 player1 先行动 | 0→1→2 | 59.176s /24.410s |
| Goliath 完整底盘越界候选 | 仍2；Preview拒绝 | 6.111s |
| Goliath deploy / finish_activation | 2→3→4；(27,33)寸 | 21.769s /18.665s |
| 同 SQLite 文件关闭/重开、双方 bootstrap | 仍4；状态 hash及实际绑定相等 | 16.763s |
| Queen 原生东南墙重叠候选 | 仍4；Preview拒绝 | 16.825s |
| Queen deploy / finish_activation | 4→5→6；(27,2.4)寸 | 71.297s /33.739s |
| 当前 Replay | 全6回执重执行，matchesCurrent=true | 31.972s |

两单位均实际80mm圆底盘/3.15寸。Goliath从top外侧入口走4.575寸，7寸预算；Queen从bottom外侧入口走3.975寸，4寸预算。两个终点完整底盘均在54×36桌内。越界候选中心y35在桌内但底盘超出；墙候选x45.543/y2.4全底盘在桌内，距实际墙最底格1.448寸小于底盘半径1.575；同y/预算的x27候选成功。接口只捕获 PROPOSAL_INVALID，未另认证内部细分错误码。

P2旧revision0投影读取菜单得到LEGAL_SPACE_STALE/refreshed=true，未执行任何旧菜单；恢复后的真实revision4菜单成功。恢复诊断 raw summary 漏 binding 字段，不能信任 undefined===undefined 的布尔值。`execution-summary.json.recoveryEvidence`改用恢复前客户端实际回执和恢复后实际LegalSpace，两个非空 matchBindingHash 与 stateHash 均相等，不重跑恢复来制造结论。

终态：第1回合Movement/activation_phases、player1、双方0分、两个在场单位，其余保留预备队。revision6/stateHash `eb828480bbb66e37fd5bf4c031641b9d53158099252646b133fe1bae49eeb0f4`；实际matchBindingHash `7489676e5f855b16c5980c999a641d383004feb9239b0ba8afc978f2705ea6c8`；journalHead `ab39523f1aa979eb2c68d3016d7c3c8437f255538d30195762f7b82d82e335a0`。回放不使用checkpoint、replayedTailReceiptCount6，当前状态相等。保存 trace.json、execution-summary.json、geometry-inputs.json（两对实际请求参数/墙格见证）、executed-driver-transcript.json及真实 process-receipt.json；61次HTTP调用。关闭仅本诊断存储并结束stdin，28153 exit0，WAL正常落盘；所有本批句柄terminal。公开证据不含生成密钥/席位。

**仍是allSize2/ordinary/ground/不可站面/阻挡摆放的显式诊断属性，不是实际官方属性批准或地图验收。** 没有上台/坡道、后续Move/attack/LOS、全回合/完整2000分对局、Agent挂席或Web截图证据。SQLite health里的productionReady只表示适配器配置，不是产品完成。

#### 下一交付与未完成项

1. 首个无坡道源的实际逐件属性约定/source-art归属审核，再真实部署、后续Move/attack/LOS及冻结任务准入；官方两档分别验收。属性可编辑的建议默认问题仍待答，不把诊断值提升为默认。
2. 新High：零模型Queen部署71.297s，尚未满足单行动一分钟目标。当前分段 preview16.307s/apply17.874s、confirm4.628s/control3.623s，驱动总时包含额外refresh/LegalSpace、客户端验证/cache和摘要。先隔离重算/序列化/驱动额外读取，保留完整底盘/规则事实，再只验证相关性能改动；不能归因于Flash或Planner，本次0模型调用。
3. 本轮重新读取内置浏览器inventory仍apps0/browsers0；实际Web地形编辑/建房/操作未验收，未启动其它浏览器。替代浏览器选择仍待答。三含庙台源的真实高度/access/支撑/LOS及新Room Agent/Provider/记忆隔离保持开放。
4. 更广分数/任意builder军表工厂与两经典共同流程，随后原固定表无/有plan同军表完整对照、从头稳定2000+地图计划及复盘；十八图最后。500/2000只是工厂示例预算，Skirmish≤1000/36×36、Standard≤2000/54×36、Grand≥2001/72×36及实际面积地形建议不变，不缩放底盘/射程/地形。

本批必要源码3及恢复文件4；harnessLoopUsed=true/fact_probe_prompt，真实工具与隐私/回退边界见execution-summary。0Provider/token/¥，trainingTruth=false；无新测试文件、旧绿/全量复跑、代理K3、网络刷新安装删除、旧真实Room重启、提交推送。Slice未收口，goal active。

## 历史恢复：前端地形编辑与私有建房命令已接，正式地图验收仍未完成

### 最新地形编辑与客户端私有建房

T24 / S254-R8-16 开放。官方源/便携/目录9/9，正式可玩0/9；T23 33/36余S248–250，T27 5/6余S272，T24剩余片数未冻结；完整三链0/3。范围保持官方9→Lost Temple/Daybreak共同流程→对局/写表/复盘→其余十八图最后。本轮继续上一回合产品接线，不重建旧Room。

#### 实际交付

1. **冻结证据目录分离**：demo fixture支持显式evidenceRoot；正式/便携Skill、source lock、旧rule report只读此根。serve20/23接受--evidence-root=绝对目录，代码/资产/新实验目录仍使用工作树ROOT；learning console也只读既有证据。当前证据根为主项目starcraft-tmg-level3。默认仍ROOT，不搜索其它目录，不复制或重新生产旧Skill。
2. **共用客户端建房**：保留bootstrap/read/dispatch/subscribe四方法，新增create_room intent→HTTP POST rooms→内部performBootstrap。服务端席位凭证仅留客户端内存，不交给页面、subscriber或projection cache；旧席位不随建房请求发送。建房超时不自动重试；已创建而读取失败返回roomCreated/roomId，普通refresh可重新读取。HTTP创建有独立120s超时预算，不是Agent策略时间预算；内存客户端明确要求产品HTTP宿主，不能用任意初态建权威房间。
3. **原Web/App地图页**：逐实例Size/种类/高度/可站面/摆放阻挡/开口/实物group编辑，未知保持null；选中件高亮原整数像素轮廓，属性变化隐藏旧编译格并要求新预览。读取room-setups；必须显式选择与官方源档位及物理桌面宽高一致的profile，展示预算/任务/双方军表refs。确认配置后调用同Client Domain、更新roomAccess，成功进入battle面。没有默选固定军表/属性；新房自动Agent挂席尚未接。
4. **规模边界**：500/2000为当前两工厂示例预算，不是全部规模能力。Skirmish≤1000/36×36，Standard≤2000/54×36，Grand≥2001/72×36的冻结合同保留；九源仅前两档，没有官方Grand源。物理底盘、地形及射程不随分数或界面缩放；通用地形建议仍按实际桌面面积，不按碰撞矩形计件。

#### 只运行与改动直接相关的门禁

既有具体bug夹具新增两个独立stage；没有新测试文件、已通过旧门复跑或全量验证。

| 进程 | diagnostics目录 | 实际结果 |
| --- | --- | --- |
| 91933 exit1 /2.054s | host-evidence-root-red-v1 | 显式传了evidenceRoot但旧fixture忽略它，读取工作树不存在的final-general-skill.json；bugReproduced=true |
| 92531 exit0 /24.612s | host-evidence-root-green-v1 | 一次修后使用当前代码及主项目原证据初始化诊断Standard2000房间/两个setup profiles；没有Web宿主启动 |
| 94879 exit1 /23.826s | official-client-room-creation-red-v1 | 客户端create_room不支持；trace空，原诊断房间未变 |
| 99616 exit0 /44.807s | official-client-room-creation-green-v1 | 一次修后真实客户端→真实HTTP handler→原Skirmish工厂/原Rules创建内存新房；POST rooms、私有GET room、POST legal-space三请求200，有限合法动作可读，原诊断aggregate不变；返回/view/subscriber/cache均不含创建凭证，拒客户端state |
| 99623 exit0 | green-v1/changed-ui-host-syntax-receipt.json | 三个改动TSX语法及两个改动宿主Node语法各一次；这些路径不在客户端fixture内。非typecheck、全量构建或视觉认证 |

四阶段各保存fixture.json和真实process-receipt.json；语法另存真实回执。所有进程terminal。诊断allSize2不是实际属性批准，内存Room不是SQLite/正式地图认证。没有Provider/模型/费用/Agent策略、记忆或训练候选，trainingTruth=false。

#### 下一步与阻塞边界

1. 首张无坡道源的实际属性约定与source/art实例归属审核，实际冻结任务/完整底盘部署、移动、攻击准入；保持两档独立验收，不等其它地图坡道再推进首图。
2. 相同SQLite存储下创建、保存初态恢复、Replay及实际Web编辑/建房/操作截图。前端本轮只有代码/语法，尚未证明可操作。当前内置浏览器inventory仍apps0/browsers0，未启动其它浏览器；此前实际属性默认和替代浏览器选择待答，不将自动继续视为批准。
3. 含庙台三源补真实坡道高度/access/支撑/LOS；更广分数、任意builder军表工厂，以及新Room Agent/Provider/记忆隔离挂席仍需单独接线，不据两个预置预算宣称全规模产品完成。
4. 上述官方有限范围后两经典共同流程，再恢复同军表无/有plan完整对照、从头稳定2000+地图计划及复盘，十八图最后。旧房和过去证据保持。

必要源码11：demo fixture、两serve宿主、既有bug fixture、Client Domain、HTTP transport、两份Expo声明、provider、地图组件、match入口。恢复文件4：本checkpoint/CURRENT_WORK/根TASKS/PM当前指针。无代理/K3、网络刷新、安装删除、旧Room初始化/重启、提交推送；Slice未收口，goal active。

## 历史恢复：产品建房与按房间规则隔离已接，Web 与正式地图验收未完成

### 最新产品建房与按房间规则隔离

上一 goal 回合只确认规模提醒、未修改权威状态，分类为 no progress。本轮推进实际服务接线，不重建旧房间。T24 / S254-R8-16 开放；官方源/便携/目录9/9、正式可玩0/9；T23 33/36余S248–250，T27 5/6余S272，T24余片数未冻结；完整三链0/3。官方9→Lost Temple/Daybreak共同流程→对局/写表/复盘→其余十八张最后，范围不缩小。

#### 已完成的必要差异

- 新 `official-product-room-setup-port-v1.mjs`把显式setup/roster/scenario refs解析至已有Standard2000、Skirmish500工厂，不把未知引用丢弃后用默认表。公开`GET room-setups`给出目前两个工厂预算配置，明确不是全部官方规模/分数能力。检查官方seed档位和实际绑定桌面尺寸；不拉伸地形、底盘或射程。Grand没有官方premade源，不编造来源。
- HTTP和serve20/23接同一个`roomSetupPort`。每个新Room使用自己初态组合出的现有CurrentProductMatchRuntime、Authority和同一RoomStore；原房间请求仍交原Runtime。新房只发行host/player1，第二个人可用原邀请/加入流程，不再预占guest后丢其凭证。新房间自动Agent挂席/Provider能力并未因此完成。
- 恢复按已保存genesis state和binding重建对应规则实例，复用已有依赖恢复函数，不生成新Room、match identity或用今天默认军表。将原fixture里的恢复函数原样移到`restore-frozen-match-dependencies-v1.mjs`供两个路径调用；旧错误码保留。冻结源/数据不符明确拒绝，不静默换规则。
- 当前fixture暴露上述port，两种实验宿主通过相同HTTP组合使用它。既有具体bug夹具新增独立`official_product_host_creation`阶段，没有新测试文件、重跑旧绿或全量门。

#### 本轮真实执行与证据边界

所有目录均在本证据根`diagnostics/`下：

| 进程 | 证据目录 | 实际结果 |
| --- | --- | --- |
| PID63010 exit1 | official-product-host-creation-red-v1 | 准备阶段缺工作树历史Skill report；不是目标红。主项目该原文件存在；保留失败，不复制/生成旧Skill |
| PID65060 exit1 | official-product-host-creation-red-v2 | 夹具只读主项目已有冻结证据后，真实HTTP503 INITIAL_STATE_FACTORY_UNAVAILABLE；originalUnchanged=true |
| PID71491 exit0 | official-product-host-creation-green-v1 | 一次修后passed=true，真实耗时91.404秒，16次HTTP请求；两种建房/LegalSpace/preview/confirm/control/apply均200 |
| PID72308、72315各exit0 | green-v1/changed-host-syntax-20/23-receipt.json | 两个刚修改且未在夹具执行的宿主仅Node --check一次；没有启动服务或Provider |

绿保存`official-product-host-creation-fixture.json`和真实`process-receipt.json`。Standard：54×36、双方2000、15单位、5冻结任务点、1804地形矩形；Skirmish：36×36、双方500、5单位、3点、1031矩形。两者各实际Apply一条`resolve_mission_start_of_round`，revision0→1，各自runtimeHash不同；重新组合port后从原保存genesis恢复、继续读取LegalSpace，一动作Replay与当前hash完全相等。未知军表/任务、跨规模seed三请求400且对应明确错误。原诊断房间完整aggregate未变化，原真实房间不涉及。

**这些都是诊断内存Room，allSize2配置不是官方属性或实际setup默认批准；没有SQLite/Web/用户验收，也没有实际部署、移动、攻击或全图地形可玩认证。** 不把初始化动作证明外推到完整地图/对局或全军表/全规模。门禁没有Provider/Agent决策、记忆或训练产出；trainingTruth=false。

#### 下一交付与尚未收口

1. 原前端地图属性编辑、明确新建命令、同Client Domain席位bootstrap，读取新的setup目录，不默选用户军表或重启旧Room。
2. 工作树本地缺上述历史Skill report，而serve脚本的ROOT目前指向工作树：实际启动需明确服务端冻结证据根和当前代码/资产根。夹具读取主项目原证据不等于Web宿主启动已通过；这是启动前仍需解决的High接线项，不重新生成已经有的Skill。
3. 实际属性/首图source-art归属、冻结任务与完整底盘准入，实际部署/移动/攻击、同SQLite恢复/Replay/Web截图。属性默认与替代浏览器选择仍待答；本轮未启动任何浏览器，最后inventory0/0不是本轮新观察。
4. 含庙台的三张地图还需实际上下/中层、access、支撑与LOS；首张无坡道可先完成。500是实验预算，不是Skirmish上限；非500/2000及任意军表还没有本轮工厂证明。
5. 官方有限范围后两经典共同自动化流程，再恢复原固定表有/无计划同军表完整对照、从头写表稳定合法2000+地图计划、策略复盘；十八图最后。

必要源码7：新setup port、共享恢复函数、HTTP、两个宿主、demo fixture、既有bug fixture。另更新本checkpoint/CURRENT_WORK/根TASKS；PM更新入口持久知识而非重复追加。0Provider/token/¥，没有安装、删除、网络刷新、子代理/K3、旧房重启、提交或推送。两个宿主的逻辑未实际启动；Slice未收口，goal active。Harness验证的实际链是HTTP→原factory→独立Room规则→LegalSpace→preview→confirm→Apply→保存初态恢复→Replay；没有Web/Agent策略证据，回退条件为引用/规模漂移、跨房间变化或冻结回放不匹配。

下节保留前一桥接阶段历史，当前恢复以上节为准。

## 历史恢复：官方新房间属性已接至工厂，产品建房与正式 Room 未收口

### 最新官方新房间属性到工厂桥接

上一goal回合是progress：官方目录/预览真实HTTP接线、九份便携源候选及原UI候选显示。本轮实现下一段，不重跑上一段绿门、不初始化或重启旧房间。当前T24/S254-R8-16开放；官方源/便携/目录9/9，正式可玩0/9；T23 33/36余S248–250、T27 5/6余S272、T24余片数未冻结，完整三链0/3。

#### 本轮具体缺口、修复和真实回执

`POST rooms`原样把客户端`terrainSetup`传给工厂；工厂需要服务端组合出的`semanticTerrain`。不是新规则、模型、单位数据或客户端必须上传大几何的问题。在既有bug夹具增加独立`official_room_setup_http`阶段，消费已保存Standard1源/实际格；用真实HTTP handler和现有冻结2000分Standard工厂，在保存任何Room之前显式停止。

- 首次PID32874 exit1，`diagnostics/official-room-setup-http-red-v1/`：`PREMADE_ROOM_EXPLICIT_SEMANTIC_TERRAIN_REQUIRED:standard-d6-1`，真实工厂调用1次/未产出，空RoomStore前后不变。按diagnose区分HTTP未组合、端口无准备方法、工厂不识别官方源；真实错误和代码支持前两项，既有工厂未修改。
- 修改共同官方配置器，预览和新房setup共享同一草案编辑/作者组合；新增`prepareRoomConfiguration`只接完整显式属性/分组，用HTTP的server-owned roomId/请求时间登记setup，不导入客户端binding、接受证明或状态。既有竞争配置端口和类型转交方法；HTTP在调用initialStateFactory前使用该方法。经典/default路径继续透传，未宣称本轮重新验证它们。
- 修后只一次PID35363 exit0，`diagnostics/official-room-setup-http-green-v1/`：约7047bytes的真实POST进入同一工厂，双方各2000分、15单位、54×36寸、5冻结任务点和1804真实矩形与保存输入一致；未完整配置、客户端替换源几何的请求均在工厂前拒绝。仅1次完整工厂调用，无先预览再重建的重复编译链。

红/绿各有`official-room-setup-http-fixture.json`及真实`process-receipt.json`；绿另存`diagnostic-factory-authority-before-room-admission.json`。**该检查主动在真实工厂产出之后、`runtime.createRoom`之前抛`DIAGNOSTIC_FACTORY_PROBE_STOP_BEFORE_ROOM_ADMISSION`。记录HTTP400是此主动停止，不是实际用户建房成功，也不是假称HTTP200。** allSize2仅诊断配置，不是官方属性或用户默认值批准；无真实/诊断Room创建、SQLite、动作、Replay或Web认证。两个进程均terminal，未重复源、预览、旧工厂或规则门，没有新测试文件。

#### 本轮新确认的产品缺口（未修复）

当前`serve-ticket-20-human-agent-web-v1.mjs`和`serve-ticket-23-slice-248-agent-agent-web-v1.mjs`的roomAdapter只注入runtime/assetRoot/map port，没有initialStateFactory。地图组件和`match.tsx`只有预览/绑定房间入口，客户端域/provider没有创建房间命令。不能据独立HTTP诊断把当前网页称作可新建官方地图房间；这是High产品接线缺口，下一交付要解决。

1. 明确并注册真实宿主的server-owned setup/roster/scenario factory（不能静默丢弃军表/任务refs或退回固定默认表），补前端属性编辑、明确提交新房及席位绑定能力；source轮廓仍由服务端持有，旧Room不重建。
2. 实际属性选择、首图source/art归属与冻结任务/全底盘准入，再真实Room动作、同SQLite恢复/Replay/Web。属性/默认约定和替代浏览器选择尚未得到答复；上轮内置inventory0/0，本轮未复查/开其它浏览器。可以继续上述安全产品接线及显式坡道工程，不视自动继续为批准。
3. 三张含庙台源仍待上下/中层、显式access、支撑及完整底盘移动/LOS。首图无坡道不等待它们。逐档按真实规模/预算/任务验收；500非Skirmish上限，九布局无Grand来源，物理尺寸和距离不按分数/UI缩放。
4. 官方有限范围后Lost Temple/Daybreak共同流程→无计划数据/工程纠错→同军表两类带计划实验→复盘；其余十八图最后，全长目标保留。

必要diff：共同官方配置器、原竞争配置器及类型、HTTP、既有具体bug夹具共5源码文件；另本checkpoint/CURRENT_WORK/根TASKS，PM更新上一入口知识而非重复追加。源候选/源图、工厂/规则、任务数据、Prompt/Skill、旧Room和UI未改。0Provider/token/¥，无新测试文件/旧绿或全量门复跑/代理K3/安装删除/网络数据刷新/提交推送；Slice未收口，目标active。Harness沿真实HTTP→共同setup作者→既有2000工厂/冻结任务，到保存前停止；无Agent决策、记忆、训练候选或Web截图，`trainingTruth:false`。

下节为上一目录/预览阶段历史，当前产品待办和证据边界以上节为准。

## 历史恢复：官方地图配置端口已接入

### 最新官方地图配置服务接线

上一 goal 回合完成最后两张源候选及接触分隔修复，属于 progress。本轮针对实际入口缺口继续：Standard/Skirmish 工厂已经认识官方来源，但网页共用的 `map-configurator` 端口只列出20张经典 RTS 图。源候选9/9、正式官方地图0/9不变；本轮新增的是实际HTTP目录/预览链路，不是再次生成源轮廓。

#### 实现与边界

- `content/official-premade-native-source-candidates-v1.mjs`发布九份已保存候选的便携副本：保留原整数像素环、来源/尺寸和声明源覆盖关系；省去派生英寸坐标/离线mask日志。没有重新分区、读图推断或修改旧候选。草案只复用冻结Head Statue Size1示例证据；其余未知值仍未知。便携包是候选，不授予美术归属、坡道/支撑、任务或Room批准。
- 新共同`official-premade-map-configurator-v1.mjs`接入既有草案编辑、正式作者组合及同一semantic Rules compiler。客户端只发`terrainSetup.valuesByInstance`（属性和分组）；源几何留在服务端。未知/部分定义可查看但不会生成规则地形；完整定义可预览编译，仍明确`roomCertificationEligible:false`、`rulesAuthorityGranted:false`、`previewMayMutateRoom:false`。
- 既有竞争地图配置器加入官方九图并保留20经典图，目录版本1.1；HTTP预览允许上述显式配置，仍拒绝客户端`semanticTerrain`/binding。现有房间创建路径、两类工厂、冻结任务和规则原子未改。`POST rooms`的官方属性到server-owned semanticTerrain桥接仍须完成；不能称整个地图选择→创建房间产品已经收口。
- 前端同一地图组件增加TMG分类、原尺寸、原像素SVG轮廓、待配置计数及候选标识；未配置地形不显示成已生效规则。TSX语法已验证，实际浏览器显示/操作尚未验证。属性编辑控件及正式Room动作是后续交付，不用候选预览冒充可玩。

#### 具体反馈及仅相关验证

在既有具体bug夹具增加独立`--stage official_map_configurator_service`，不新增测试文件、不运行其它stage。

| 真实执行 | 回执目录（本证据根下） | 结果 |
| --- | --- | --- |
| PID16232 exit1 | `diagnostics/official-map-configurator-service-red-v1/` | HTTP目录20经典/0官方，明确复现`OFFICIAL_PREMADE_MAPS_MISSING_FROM_HTTP_CATALOGUE` |
| PID20522 exit1 | `diagnostics/official-map-configurator-service-green-v1/` | 目录已29/官方9，未知/部分草案正常；完整诊断输入错误地给grass设standable高台表面，被既有`SEMANTIC_RULES_PREMADE_PROFILE_CLASS_SHAPE_UNSUPPORTED`拒绝。不是绿，不放宽规则 |
| PID21915 exit0 | `diagnostics/official-map-configurator-service-green-v2/` | 只改诊断草丛standable=false后一次通过：首图原轮廓及1804实际矩形与已保存实际格一致；不同Size/kind/placement属性保留；请求6960bytes；raw binding拒绝；真实空RoomStore前后不变 |
| PID24519 exit0 | 同green-v2的`changed-ui-tsx-*-receipt.json` | TypeScript5.9.3只解析本次改动TSX，错误0；非全量构建/typecheck、非视觉验收 |

四进程terminal，实际close回执保留。首次服务错误按diagnose区分配置器漏源、HTTP漏字段、尺寸排除，目录输出及现有工厂/端口代码支持漏源；本次同一真实handler验证官方6 Standard/3 Skirmish和属性传输。诊断属性不是实际setup批准，没有创建真实或诊断Room。REPL尝试受禁`node:process`及CJS空namespace时未启动/执行相关命令；随后用直接Node子进程取得真实回执，未重跑已通过命令。命令收敛于三轮，无旧源、旧工厂、旧规则或全量门重跑。

本轮再次读取内置浏览器inventory仍apps0/browsers0，没有启动替代浏览器，没有新Web截图。修改源候选/数据、端口和UI不自动授权实际属性默认值或替代浏览器；此前两选择仍未回答。

#### 下一交付与进度

1. 从同一端口接通显式新房间setup→服务端作者输入→现有工厂/任务冻结；完整属性与source/art归属需真实准入，不用`all Size2`诊断约定替代。
2. 首张Standard1实际任务/军表完整底盘、真实动作、同SQLite恢复/Replay和授权Web；其无坡道，不等另三张坡道才继续。
3. 三张含庙台的上下层/中层、显式access和完整底盘移动/LOS/支撑；然后同入口逐图/逐档正式验收。500不是Skirmish上限，九布局无Grand来源，物理尺寸/底盘/距离不随UI或分数缩放；推荐密度按面积合同。
4. 官方有限范围后Lost Temple/Daybreak共同流程→原军表无计划数据与工程纠错→同军表两类带计划实验→复盘。其余十八张最后，长目标全范围保留。

当前T24/S254-R8-16仍开放，余Slice未冻结；T23 33/36余S248–250，T27 5/6余S272，完整三链0/3。官方源/便携候选/服务登记9/9，正式可玩0/9。必要diff：1候选数据包、1共同配置模块、原配置器及类型、HTTP、原UI、既有bug夹具共7源码/数据文件；另本checkpoint/CURRENT_WORK/根TASKS和PM新持久入口知识。0Provider/token/¥；无新测试文件、代理/K3、安装删除、联网/数据刷新、旧Room初始化/重启、提交/推送。Slice未收口，目标active。

Harness：真实HTTP handler→既有map port→已存native source→草案/作者→同一Rules compiler；用户可见检查只到接口/TSX，不含Web。没有Agent决策/记忆或训练候选，`trainingTruth:false`。下节是上一源生产阶段历史，不覆盖本节当前入口/待办。

## 历史恢复：九张源候选齐备

官方原图、来源登记、本地原图发布各9/9；原生源候选9/9（Standard1–6、Skirmish1–3），源候选剩0张。**9/9只统计已保存的作者候选与实际格核对，不是完整美术、地形属性或正式Room准入；正式可玩仍0/9。** T24/S254-R8-16开放，剩余Slice未冻结；T23 33/36余S248–250、T27 5/6余S272，完整三链0/3。用户新顺序仍是官方布局→Lost Temple/Daybreak及共同自动流程→对局/写表/复盘→其余十八图最后。

### 最新九张源齐备与接触分隔修复

上一goal回合交付Standard5数据及源叠层合同/实际格，分类progress。本轮完成最后两张新源：Standard6原1261×842→54×36寸，32实例、11独立landmarks、两完整庙台；Skirmish3原835×836→36×36寸，16实例、11landmarks、完整庙台及西侧红墙/东侧草丛裁边。各自查看原图、八/六实际对象和接触裁片、输出叠图，不复用通用地图模板、不猜Size/高度/坡口、不强配Shrubs A/B。两图方尖碑都在台面外，不凭上一图关系制造叠层。

#### 本轮具体bug：接触线不能移交远处非共享像素

Standard6首次作者生产PID40072 exit0，但实际checks=false：32实例/11landmarks完整，一对墙意外交叠3原像素。输入红墙`wall-6-northeast`的x范围1011–1043，生成mask却扩至869；原输入另一墙x692–872，与红墙本应相离。旧`instanceSeparators`对整个两件union按无限线重新归属，台面斜边的远处像素被送给红墙，形成假接触；不是模型、网络或坐标舍入。

按`diagnose`区分整件重分配、输入轮廓错误、换算误差；实际原/生成bbox和整数像素证据支持第一项。读取一次REPL因条件块变量`std6Owner`不在持久顶层而失败，只重新从已保存文件读取；没有重启/重跑生产、伪造terminal或改失败结果。

仅作者工具增加明确`partitionScope:"shared_pixels_only"`：分隔线只分配原本属于双方的共享像素；两件非共享像素归属不变，pair union不变，检查失败即拒绝。Standard6的18处、Skirmish3的6处接触均显式选择此范围；共同作者回执对此输入版本1.2.0，未声明的旧范围仍`whole_union_legacy`/1.1.0，旧候选/回执不覆盖、不批量复跑。这里保留历史并非重新证明所有旧分隔的视觉归属；正式属性/准入时还需按实际source/art核对。源叠层与接触分隔仍是不同关系，前者保留上下件完整轮廓，不用共享像素分隔消灭真叠层。

#### 已执行的对应结果

| 新源及入口 | 本轮真实执行 | 结果范围 |
| --- | --- | --- |
| Standard6修后作者 | PID58941 exit0；`standard-d6-6-source-authored-v2/` | 32实例、11landmarks全通过、交叠0；18处nonshared变化0/union保留，红墙bbox回1011–1043 |
| Standard6首次native | PID70826 exit0；上述目录`native-verification/` | 32 masks整数原边缘/每轴坐标精确、连续交叠0 |
| Standard6首次actual | PID70833 exit0；`diagnostics/standard-d6-6-native-cells-v1/` | 33组件、1791真实矩形、186713源像素，漏/多/交叠0，BoardRows逐项一致 |
| Skirmish3首次作者 | PID67740 exit0；`skirmish-d3-3-source-authored-v1/` | 16实例、11landmarks全通过、交叠0，6处nonshared变化0/union保留 |
| Skirmish3首次native | PID78791 exit0；上述目录`native-verification/` | 16 masks整数原边缘/36×36坐标精确、连续交叠0 |
| Skirmish3首次actual | PID78798 exit0；`diagnostics/skirmish-d3-3-native-cells-v1/` | 17组件、959真实矩形、94294源像素，漏/多/交叠0，BoardRows逐项一致 |

目录相对本证据根`build/ticket-24-official-premade-map-source-review-20261006-v1/`。Standard6首次红在`standard-d6-6-source-authored-v1/`保留，不把exit0当通过；修改工具/数据后只一次对应作者验证，两个下游只首次检查新源。七进程全部terminal/close真实回执完整，三作者输出均保留实际输入快照；未重跑已绿门。1milli量化/最大0.5milli边缘舍入合同不变，实际fixture的普通cover属性不是官方坡道/实际setup约定。

#### 九张已保存候选的证据入口（只读汇总，非九张重新验收）

以下目录各有`native-cells-fixture.json`，实际seedId对应布局、保存passed=true/漏多0/BoardRows精确。本轮只读取先前文件确认路径和计数，未再执行旧命令，亦不声称全部经过当前新版作者重新认证。

| 官方源 | 已保存actual目录（在证据根下） | 组件 / 实际矩形 |
| --- | --- | --- |
| Standard1 | `diagnostics/native-cells-green-v1/` | 43 / 1804 |
| Standard2 | `diagnostics/standard-d6-2-native-cells-v1/` | 42 / 1775 |
| Standard3 | `diagnostics/standard-d6-3-native-cells-v1/` | 41 / 1657 |
| Standard4 | `diagnostics/standard-d6-4-native-cells-v1/` | 42 / 1885 |
| Standard5 | `diagnostics/standard-d6-5-native-cells-green-v1/` | 43 / 2235，保留两条已声明源覆盖 |
| Standard6 | `diagnostics/standard-d6-6-native-cells-v1/` | 33 / 1791 |
| Skirmish1 | `diagnostics/skirmish-d3-1-native-cells-v1/` | 19 / 1031 |
| Skirmish2 | `diagnostics/skirmish-d3-2-native-cells-v1/` | 16 / 932 |
| Skirmish3 | `diagnostics/skirmish-d3-3-native-cells-v1/` | 17 / 959 |

Standard2原PID95324的exit/stdout观测未知仍为历史Medium；其保存结果与观测恢复回执不重写。表的组件数、物理装配件数、碰撞矩形数不混为一个分母。

#### 下一交付：有限地图范围内推进实际可玩链路

源候选已齐备，不继续RTS十八图或重复核对原像素。优先首张无坡道Standard1：实际属性配置/确认→官方来源进入服务/地图选择→冻结任务/部署与真实军表完整底盘→真实动作→同SQLite恢复/Replay/Web证据。属性约定仍待答：可编辑、明确标注的电子setup默认值，或只使用官方明确数值；诊断全Size2不是批准。浏览器选择仍待答；上次内置inventory为apps0/browsers0，本轮没有复查或启动替代浏览器。可以继续未依赖这两选择的服务/设置入口和显式坡道规则接线，不视自动继续为批准。

三张含庙台源另须明确上下层/中层和真实access，验证完整底盘移动/LOS/支撑/任务；源外轮廓和源覆盖关系不授予这些行为。旧分隔可能影响对象归属的风险记录于正式source/art准入，不通过已保存binary-mask精确结果自动批准。所有档位继续用冻结规模/军表/任务部署绑定及面积推荐，底盘/地形/距离不随UI或分数拉伸；九布局没有Grand来源。

官方有限范围→Lost Temple/Daybreak共同流程→无计划局数据与工程纠错→同军表两类带计划实验→复盘，十八图最后。T24本Slice仍开放、余片数未冻结；T23 33/36余248–250、T27 5/6余272、完整三链0/3。本轮必要diff为2新作者JSON和1作者工具，共同编译/冻结规则/产品工厂/Prompt/Skill/旧Room未改；另本checkpoint/CURRENT_WORK/根TASKS，PM新增接触范围持久知识。0Provider/token/¥，无新测试文件/旧绿或全量门复跑/代理K3/网络刷新安装删除/旧房初始化/提交推送；长目标active。Harness复用作者/native/实际compiler；两张源叠图不是Web截图，无Agent决策/记忆或训练候选，`trainingTruth:false`。

下节及更早段落为各自阶段历史；计数和待办以本节为准，三档规模合同保留。

### 最新 Standard5 真实源叠层与实际格

上一goal回合有两份新源作者数据/实际格及规模验收记录，是progress，不是待进程或原地状态重述。当前只继续官方来源，不重启旧Room、十八图批次或K3。本轮新增`content/official-premade-layout-authoring/standard-d6-5-source-outlines-v1.json`；冻结原图1261×842按自身54×36寸换算，32实例含两庙台坡道，查看原图、十二对象/接触裁片、已冻结官方图例及输出叠图。Shrubs A/B不靠配额指派，未赋Size/高度/进出口或游戏权威。

#### 实际缺口及统一修复

图上两个方尖碑确实位于两个完整台面上，平面轮廓必须重叠。作者输入已显式记录两条`observed_source_overlay`，但旧作者丢掉字段，所有三个检查入口都只认“重叠0”。挖掉台面对应像素、合并两个物理件、伪造通行洞或把退出0当成功都会掩盖问题。

使用`diagnose`以新源的首次实际生产为反馈：①层字段漏传；②轮廓错误；③舍入假重叠。字段在输入存在、输出不存在；32实例/10landmarks完整，原像素检查重叠正好620/552像素，native及实际格都重现同两对，从而支持①。遵守用户收敛规则，不为可复现性重跑未修改命令，不创建新测试文件。

新增共同`official-premade-source-layering-v1.mjs`：只接受有来源说明的有向源覆盖关系，实例必须存在、关系无重复/循环、上件轮廓完全包含于所声明下件；其它重叠仍失败。作者转发字段，原像素归属、native几何和实际格共用这一个判断。该关系是原图对象覆盖，不是游戏高度/支撑/合法setup；实际规则原子、产品工厂/冻结、Prompt、Skill和旧Room均未改。

#### 每个受影响入口只一次修后验证

| 入口 | 首次目标红 | 修改后一次结果 |
| --- | --- | --- |
| 作者/原像素 | PID1450 exit0，但checks=false；32完整、两对620/552像素 | PID12465 exit0，32实例、10landmarks、两条声明完全包含，非声明重叠0 |
| native源几何 | PID4557 exit1；binary精确但重叠导致passed=false | PID15594 exit0；32 masks、整数边缘/坐标核对通过，原生两个台面/方尖碑轮廓原样 |
| 真compiler/BoardRows | PID4564 exit1；43组件2235矩形、漏多0，但重叠导致passed=false | PID15601 exit0；同43组件2235矩形180696按件累计源像素、漏多0、BoardRows逐项一致；两条真实覆盖均完整 |

修前输入/结果在`standard-d6-5-source-authored-v1/`及`diagnostics/standard-d6-5-native-cells-red-v1/`；修后在`standard-d6-5-source-authored-v2/`、其`native-verification/`及`diagnostics/standard-d6-5-native-cells-green-v1/`。目录相对本证据根`build/ticket-24-official-premade-map-source-review-20261006-v1/`。六进程全部terminal、真实close回执完整；作者两版各有实际输入快照，不覆盖红证据。已保存对照证明所有32份`sourcePixelGeometry`前后逐项相同，不删除下层几何。

**`sourcePixelOwnershipOverlapFree`及`continuousOverlapFree`仍为false，正确保留真实重叠，不伪装为0。** 两个原native覆盖面积约1.135169/1.010667平方寸；实际milli格约1.135141/1.010696平方寸，是已声明1milli/最大0.5milli边缘舍入，不是删除轮廓。1e-8平方寸只用于浮点累加比较，既不拓宽通道，也不移动坐标。180696是各独立件像素之和，叠层像素有重复，不能当地图独占面积或地形件数。

对应既有具体bug夹具只增加此丢层合同的定向断言，在同一次实际绿命令确认：去掉声明不放行，伪造未完全包含的上件不放行，源覆盖不晋升为runtime/规则真值。未新建测试文件、未重跑六张既有源/旧工厂/全量门；无其它门禁认证或完整跨图兼容性宣称。

#### 当前交付与继续顺序

1. 剩两份新源：Standard6（32实例）和Skirmish3（16实例），按各自原英寸/冻结图例/完整对象录入；共用源层合同仅在实际存在并明确记录时使用，不从颜色猜规则。
2. 首张无坡道Standard1的实际属性选择、服务地图选择、真实任务/完整底盘、动作/SQLite同状态恢复/Replay/Web仍待完成；属性约定及替代浏览器选择待答。旧内置inventory为apps0/browsers0，本轮未复查或启动其它浏览器。其它图坡道不阻塞首图入口接线。
3. 实际庙台坡道/叠层仍须独立完成：明确高度/上下可站立面、真实两端access及中层、上件的支撑和遮挡、完整底盘移动/LOS/任务及Room。源叠层声明不替代这一交付；不得把几何fixture的`ordinary_cover`视为官方坡道属性或以原图红标记推导柱高。
4. 规模适配继续按下节已冻结三档与面积推荐准出：500仅实验预算，九布局没有Grand来源；实际规模/预算/任务部署一致，实物尺寸不随UI或分数缩放。有限官方范围后进入Lost Temple/Daybreak共同流程→无计划数据/工程纠错→同军表两类带计划实验→复盘；其余十八图最后扩展。

本轮具体diff：1作者JSON、1共同源层模块、作者/归属检查/native核对/既有actual bug夹具4文件；另本checkpoint/CURRENT_WORK/根TASKS及PM新增持久源层知识。无生产规则核改动、新测试文件、Provider调用/token/费用、网络刷新安装删除、代理K3、旧房初始化/提交推送。本Slice仍开放，完整长目标active、三链0/3。Harness沿共同作者/native/实际compiler，未调用Agent或产生决策/记忆；叠图非Web、`trainingTruth:false`、训练候选0。下节及更早内容为相应阶段的历史证据和规模合同，旧计数不覆盖本节。

### 最新 Standard4 与 Skirmish2 源及规模适配

本轮新增两份源作者数据，没有改运行时、冻结规则、Prompt、Skill或旧Room。Standard4原图1261×842→54×36寸，30明确实例、16处接触分隔、12独立landmarks；Skirmish2原图835×836→36×36寸，15明确实例、6处接触分隔、8独立landmarks。均查看原图、实际对象/接触裁片及输出叠图；不靠Shrubs A/B配额、强制镜像或通用模板造地图，不赋Size/高度/坡口等权威属性。

| 新交付 | 首次对应执行 | 保存结果 |
| --- | --- | --- |
| Standard4作者 | PID27824 exit0，`standard-d6-4-source-authored-v1/` | 30实例、交叠0、12landmarks通过 |
| Standard4 native | PID29492 exit0，同目录`native-verification/` | 30 masks，binary边缘精确、连续交叠0 |
| Standard4实际格 | PID29499 exit0，`diagnostics/standard-d6-4-native-cells-v1/` | 42组件、1885实际矩形、73251源像素；漏/多/交叠0，BoardRows逐项一致 |
| Skirmish2作者 | PID52297 exit0，`skirmish-d3-2-source-authored-v1/` | 15实例、交叠0、8landmarks通过 |
| Skirmish2 native | PID58043 exit0，同目录`native-verification/` | 15 masks，binary边缘精确、连续交叠0 |
| Skirmish2实际格 | PID58050 exit0，`diagnostics/skirmish-d3-2-native-cells-v1/` | 16组件、932实际矩形、36980源像素；漏/多/交叠0，BoardRows逐项一致 |

上述目录相对本证据根`build/ticket-24-official-premade-map-source-review-20261006-v1/`；六个进程均terminal/exit0，真实close回执已落盘。每份作者输入有`input-authoring-at-run.json`，源叠图是`source-footprint-overlay.png`。只首次检查本次新增数据，未重跑已通过的源、工厂或旧门。实际格保留原像素→共享全局milli轴，1milli量化/最大0.5milli边缘舍入；诊断属性不是实际setup批准。两图尚无任务/完整底盘/实际动作/Room/SQLite/Replay/Web验收，不可用于训练。

#### 用户补充：官方地形必须按游戏规模适配

2026-10-06用户明确提醒不同规模适配。本轮只读核对已冻结官方数据与规则器，没有联网刷新、执行未改规则门或新增测试。`official-faction-army-eligibility-data-bundle-v1.mjs`的`ENGAGEMENT_SCALES`来自`core:9.1.4:engagement-scale-table`，对应上述冻结PDF：

| 官方规模 | 分数规则 | 电子桌面（长×宽） | 当前官方布局来源 |
| --- | --- | --- | --- |
| Skirmish | 上限1000 | 36×36寸 | 三张D3布局；500是实验预算，不是规模上限 |
| Standard | 上限2000 | 54×36寸 | 六张D6布局；2000是当前实验预算 |
| Grand Offensive | 2001起，无此表定义的上限 | 72×36寸 | 本次九布局没有该档，不虚构官方来源或拉伸冒充 |

复用已有`deriveOfficialTerrainGuidelineEnvelopeV1`（`official-balanced-terrain-rules-kernel-v1.mjs`）：按实际任务/部署绑定的桌面面积，相对54×36=1944平方寸参考面积推导地形推荐范围；Skirmish面积比例2/3，Grand Offensive比例4/3。数量类别是独立约束而非可相加的配额，官方装配组件数、约定物理地形组数、编译碰撞矩形数不能混为一谈。这里记录现有实现，并未重新证明所有规模准入或用人为分组使布局通过。

正式统一验收必须逐档检查：

1. 玩家约定的规模、合法军表预算、实际桌面、所选官方布局规模、任务/部署绑定一致；不能把固定500/2000工厂的诊断绿当成所有预算/第三档的覆盖。
2. 源图每轴按原始像素与该布局的英寸尺寸换算；不按分数比例或前端缩放放大棋子底盘、实物地形、射程/距离。另一档布局需独立合规布置，不直接拉伸既有官方布局。
3. 推荐数量密度使用实际桌面面积；完整底盘边界、允许通行/支撑、任务进场和得分区域按该档实际军表/任务检查。公平不要求所有底盘穿过所有窄路，也不要求严格镜像。
4. Room状态、Rules查询、ART叠线、Replay均使用同一规模/几何真值。Grand Offensive来源及正式房间覆盖仍未完成，必须如实显示，不静默降为Standard。

当前实际证明只到Standard1/2000、Skirmish1/500两个诊断工厂分支；完整规模功能没有因源登记或本次只读核对而完成。两个新源使用各自原尺寸，不伸缩地形实物。下一交付仍为其余三份源/真实坡道属性，以及首张无坡道Standard1的实际setup、服务选择、任务/底盘、真实Room恢复/Replay/Web；不因其它图坡道等待而阻塞首图入口工作。

内置浏览器本轮只读inventory返回apps0/browsers0，无实际Web截图；属性约定、替代浏览器选择仍待答，不视自动继续为批准。本轮2作者JSON+本checkpoint/CURRENT_WORK/根TASKS，以及新增规模持久知识的PROJECT_MEMORY更新；0Provider/token/¥，无新测试文件/旧绿或全量门复跑/代理K3/网络刷新安装删除/旧房初始化/提交推送。本Slice和长目标仍active；Harness复用共同作者/native/实际compiler，不存在Agent决策/记忆证据或训练候选，`trainingTruth:false`。

下节及更早段落是其各自阶段的历史证据，旧计数和待办不覆盖本节当前状态。

### 最新 Standard3 源轮廓与实际格

本轮完成新第四张源候选，上一轮只更新恢复记录的进展已保留；没有重跑前三张绿门、重启旧Room或恢复十八图批次。新增唯一作者数据`content/official-premade-layout-authoring/standard-d6-3-source-outlines-v1.json`：冻结Standard3原图1261×842、54×36寸，30明确实例，观察原图及十处对象/接触区；Shrubs A/B仍保留候选，不靠配额强制分类，不赋Size/高度/开口/规则权威。

| 本轮交付 | 真实执行证据 | 结论边界 |
| --- | --- | --- |
| 首次作者生产 | PID11802 exit0，`standard-d6-3-source-authored-v1/` | 30实例/8landmarks完整，但checks=false，两处墙端/草丛重叠58和60像素；不是绿 |
| 改两处可见接触分隔后的生产 | PID13815 exit0，`standard-d6-3-source-authored-v2/` | 原件联合轮廓保留，30实例、交叠0、8landmarks全通过；两版实际输入快照均保留 |
| 新源首次native核对 | PID15938 exit0，`standard-d6-3-source-authored-v2/native-verification/` | 30 masks整数边缘精确、连续交叠0；只证明记录的binary masks |
| 新源首次实际compiler核对 | PID15945 exit0，`diagnostics/standard-d6-3-native-cells-v1/` | 41源组件、1657实际矩形、70080源像素，漏/多/交叠0，BoardRows逐项一致 |

上述每个目录有保存的真实结果/`process-receipt.json`；此次监督变量均顶层保留，close监听落盘，四个进程均terminal/回执完整。曾读取结果的REPL表达式语法错误未执行任何生产命令，随后只重新观察原句柄；没有重新启动检查。前一轮PID95324的观测缺口仍是历史Medium，不回写其未知exit为0。

已查看`standard-d6-3-source-authored-v2/source-footprint-overlay.png`；其青线是源候选轮廓，不是Web截图或最终地形效果。实际compiler仍沿共用原像素→全局milli格→真实BoardRows入口，未新增规则实现。属性是无权威的几何fixture；该图尚未进行实际setup、任务/完整底盘准入、Room/SQLite/Replay/Web验收，不可用于训练。

下一具体交付：其余五份官方源作者数据（Standard4–6、Skirmish2–3）；首图实际属性选择仍待答，可继续服务/来源选择的安全接线，不把诊断全Size2当批准。正式首图仍需官方任务和完整底盘、真实动作/持久化恢复/Replay/授权Web；浏览器选择待答。完成有限官方范围后再Lost Temple/Daybreak与统一流程→对局写表复盘→十八图最后，下方「下一步交付与统一流程准出」的共同检查标准不变。Standard4原图已看，但尚未作者生产，不能计数。

本轮变更为1作者JSON+本checkpoint/CURRENT_WORK/根TASKS；没有新持久知识，PROJECT_MEMORY不追加同义段落。0Provider/token/¥，无新测试文件/旧绿或全量门复跑/代理K3/网络刷新安装删除/旧Room初始化/提交推送。本Slice未收口、长目标active。Harness使用同作者/native/实际compiler工具；无Agent调用或决策/记忆证据，源叠图非Web，训练候选0、`trainingTruth:false`。下节为上一阶段真实历史证据。

### 最新 Skirmish 共同工厂与第三张官方源

#### 36×36实际工厂：目标红后一次绿

既有具体bug夹具只新增`official_skirmish_room_factory_admission`阶段，消费已保存Skirmish1原生源和实际格；不重跑Standard1或源/属性/Grass/LOS/占点/台面旧绿。PID80226目标红exit1：真实Skirmish工厂拒绝`COMPETITIVE_MAP_TABLETOP_ADAPTER_UNKNOWN:skirmish-d3-1`。原因是仅Standard工厂接了官方来源，Skirmish仍只查经典目录，不是Agent、模型请求或新规则问题。

`official-skirmish-500-room-factory-v1.mjs`按官方ID转入已有共同来源编译，随后保持同一semantic freeze、尺寸守卫、状态/规则组合；经典路径保留。修改后只一次PID81721 exit0：36×36寸、双方各500分、5单位、3官方任务点，15逻辑组/1031原生实际矩形和显式Size保留、0虚构RTS通道。对应红/绿各存于`diagnostics/official-skirmish-factory-{red,green}-v1/`，有真实结果与进程回执，绿另有诊断初态。

这只是第二种尺寸的真实工厂接线证明。诊断约定为`diagnostic_fixture_not_user_or_official_approval`、全Size2；没有实际Room/HTTP/SQLite/Replay/Web，没有实际属性批准，不能计作正式地图。原Standard诊断保持，不重跑。

#### Standard2：独立源轮廓修正，不强制对称

新增`content/official-premade-layout-authoring/standard-d6-2-source-outlines-v1.json`，30件独立实例，使用冻结1261×842原图和真实54×36比例；保留接触件分隔与15个边界像素的明确归属，不用配额强制识别草丛类型，不赋Size/高度/坡口或规则权威。

同一已有作者生产入口第一次PID88662 exit0，但实际检查为false：15像素归属冲突，东南旗帜沿半转初值错位约18px。**退出0不等于检查通过。** 原输入与输出保存于`standard-d6-2-source-authored-v1/`；根据实际原图单独修旗帜和六处共享像素归属，没有以对称性替代观察。

修改后的新输入仅生产一次PID92938 exit0，`standard-d6-2-source-authored-v2/`保存30件、交叠0、5独立landmark通过的结果、实际输入快照及源轮廓叠图。该新数据首次native核对PID94358 exit0：30 masks、整数原边缘精确、连续交叠0；范围仍是记录的binary masks，不是完整视觉批准。

该新数据首次实际compiler检查保存于`diagnostics/standard-d6-2-native-cells-v1/`：42源组件、1775实际矩形、74063源像素，漏/多/交叠均0，实际BoardRows逐项相等；1milli量化、边缘舍入上限0.5milli。`native-cells-fixture.json`明确passed=true，但PID95324的REPL监督句柄未保留，原exit/stdout/stderr未知。非写入PID核对确认已不存在，`observation-recovery-receipt.json`如实记录Medium观测缺口；不伪造exit0、不为补回执重跑已通过命令。后续启动采用顶层持久监督变量并在close时保存回执。

已查看`standard-d6-2-source-authored-v2/source-footprint-overlay.png`，这是源候选叠图，**不是Web截图、规则属性叠图或正式地图验收图**。所有当前生产进程terminal；0Provider/token/¥，旧Room、Prompt、Skill、冻结规则数据均未改。

#### 下一步交付与统一流程准出

1. 首张实际地形setup属性：仍待用户选择“明确标注可编辑电子约定”或“只用官方数值”，不把诊断Size2视为批准；Standard1没有坡道，其他地图坡道不阻塞其入口工作。
2. 首张服务/选择入口→官方任务与完整底盘→真实动作→同SQLite恢复→Replay→授权Web证据；浏览器选择仍待答，不自行改用Playwright。
3. 六份未完成的官方源作者数据：Standard3–6、Skirmish2–3。含坡道的图单独保留真实两端access、中层、有效高度/视线交付，不以普通墙或虚构开口代替。
4. Lost Temple与Daybreak各一张，复用共同管线。共同标准为：冻结来源/比例→完整实例与像素归属→显式属性→同一编译及源/实际格对照→官方任务部署、完整底盘与合理双侧拓扑→真实Room/恢复/Replay/Web。检查已变化输入，不重跑旧绿；公平性不要求所有底盘穿过所有区域或严格镜像。后续十八张只扩展数据，不能另开一套规则实现。
5. 前述有限地图范围收口后回主线：无计划对局数据→工程纠错→同军表的成表计划/从头写表计划实验→复盘；十八图最后扩展。

本轮必要代码/数据3文件：Skirmish工厂、既有bug夹具阶段、Standard2作者JSON；另有版本化生成证据与恢复记录。无新测试文件、旧绿复跑、全量门、代理/K3、安装/删除、网络刷新、旧房初始化、提交推送。本Slice仍开放，长目标active。Harness沿用共同作者/compiler/factory，无Agent调用、无决策/记忆证据、无训练候选，`trainingTruth:false`；实际用户可见地图尚待上述Room/Web验收。下方为历史阶段证据，不是当前可用性结论。

### 最新官方来源登记、共同房间工厂与原图发布

本轮只推进官方地图，不恢复十八图扩展、旧对局或K3。当前T24/S254-R8-16开放，剩余Slice未冻结；T23 33/36余S248–250、T27 5/6余S272，完整三链0/3。原生源候选仍2/9余7，正式可玩0/9；本次新增的是来源登记9/9、原图本地发布9/9、首张共同房间工厂诊断1/1，不把它们混算为地图验收。

#### 具体bug与一次对应验证

既有具体bug脚本`official-premade-native-binding-actual-fixture-v1.mjs`只增加`official_seed_room_factory_admission`阶段，消费已保存的`common-author-producer-v1/authored-map.json`及`room-terrain-overlay.json`。真实调用`createOfficialStandardRoomInitialStateAuthorityV1`，固定冻结数据/2000军表/原任务部署；不重新执行已绿源边缘、作者、Grass、LOS、占点或台面验证。

66777在00:27:39 UTC正常退出1，实际拒绝`COMPETITIVE_MAP_TABLETOP_ADAPTER_UNKNOWN:standard-d6-1`。源码按经典目录→清单RTS通道要求→地形转发三项排序定位；第一项为当前失败，第二项为必要后继约束，第三项已有修复保留。证据`diagnostics/official-seed-factory-red-v1/{official-premade-factory-fixture.json,process-receipt.json}`。这是目标红，不是请求模型失败。

新增`official-premade-map-room-source-v1.mjs`登记冻结PDF的9张官方布局、页码/真实尺寸/原图SHA/装配件数，与经典20目录分开。它只登记来源，不宣称全部已转换或准入。源编译要求已保存的完整源实例映射与显式属性约定，提供类型明确的原生来源编译和尺寸Adapter；底盘清册由既有Adapter新增共用只读入口提供，不编造RTS拓扑、通道、任务或地形。`official-standard-room-factory-v1.mjs`按已知官方ID进入这个来源入口，随后仍调用同一semantic freeze、同一状态/规则组合与原有验证，经典路径保持原分支。

`official-battlefield-map-manifest-v1.mjs`新增明确的`official_tmg_premade`来源族、`official_tmg_premade_source_art_v1`视觉ID，官方分支版本1.2.0，合法通道计数为0；经典分支保持1.1.0及原要求。不是填一个假通道来绕门禁，也不改变冻结规则原子。新可选字段缺省不加入旧清单；旧全量/经典图绿门未重跑，不宣称已经重新完成字节差分认证。

修后本阶段只一次70285于00:31:59 UTC正常退出0，39秒左右：实际工厂生成54×36寸、15个单位、全部5官方任务点，30地形组/1804实际行及原Size/footprint保留，通道0。证据`diagnostics/official-seed-factory-green-v1/`的回执、结果及`diagnostic-initial-state-authority.json`。仍使用`diagnostic_fixture_not_user_or_official_approval`约定，**不是用户/官方实际属性批准、实际Room创建、HTTP、SQLite、Replay、Web截图或完整策略对局**；不能导入训练。冻结规则/旧Room/Prompt/Skill未改，0 Provider调用/token/¥。

#### 九张原图的统一本地发布

实际只读核对发现九个产品资产路径均不存在。新增生产脚本`official-premade-map-source-art-publisher-v1.mjs`读取既有源清单，整批先核对冻结来源/已知九ID/页码/英寸/PNG真实像素尺寸/源字节，再原样复制到`assets/client/battlefield/maps/<mapId>.png`。无重画、缩放或在线刷新；已有不同字节资产拒绝覆盖，匹配字节可复用。源图片保留，非删除/移动。

一次生产73246正常退出0，9张共15,565,247 bytes，实际目标字节均与冻结原图相同。证据`diagnostics/official-source-art-publication-v1/{source-art-publication.json,process-receipt.json}`。这证明本地资产发布，不证明HTTP交付或Web截图；不要重跑已成功生产。已保存的先前工厂回执仍如实标记当时未发布，不改写历史。

可复用生产入口（本次已执行，后续源/资产有相关变化才调用）：

```text
node scripts/support/official-premade-map-source-art-publisher-v1.mjs --manifest <已有electronic-source/source-manifest.json> --out <本次发布回执目录>
```

#### 下一步的具体交付与边界

1. 首张实际地形属性约定及完整原件行为：待答的“明确标注可编辑电子setup约定”与“只用官方数字”选择仍未得到答案，自动继续不视为批准；当前診断全Size2不是实际地图。首张Standard1没有庙台坡道，不因其他三张坡道等待而拖住其入口/房间工作。
2. 实际房间服务/来源选择接线、任务和底盘准入、同状态动作→持久化恢复→Replay→Web证据：本次纯factory诊断不能替代此交付。客户端已有manifest原图路径优先读取，但图库选择/实际交付尚未验收；浏览器或Playwright选择仍待答，无私自启用。
3. 其余7官方布局完整源实例作者数据；含坡道的地图另做真实坡口/中层/高度视线，不用简单圆或虚构开口代替。已绿的2源保留，不重做。
4. Lost Temple与Daybreak各一张，经同一明确的源/属性/编译/ART边界/官方任务/底盘/房间检查；归纳成统一自动流程，然后回到无计划数据→工程纠错→两类带计划→复盘。其余18图最后。

本轮源码交付6文件：来源模块、共用底盘入口、标准房间工厂、清单、既有具体bug阶段、原图发布脚本；新增9个原图资产及恢复记录。无新测试文件/旧绿复跑/全量门/代理K3/安装/删除/网络刷新/旧房改写/提交推送。三个本轮进程均terminal，Slice仍开放，不伪造原子Slice提交。

### 历史原生台面：整件支撑与正式作者展开

本轮是实际源码和执行证据进展；上一恢复回合仅核对状态，没有新增交付。优先级不变：官方布局→Lost Temple/Daybreak及共用流程→对局/写表/复盘→十八经典图最后。源准备9/9、原生源候选2/9余7、正式可玩0/9；T24/S254-R8-16开放/余Slice未冻结，T23 33/36余248–250，T27 5/6余272，完整三链0/3。

#### 实际移动：内部接缝不是障碍，完整底盘不能越界

既有bug脚本只增加`logical_piece_surface_move`阶段，消费已保存Standard1实际48矩形的一整件轮廓、冻结数据/固定2000军表和真实雷诺40mm底盘。Size3/high/standable是明确诊断约定，**不是官方气矿属性或用户接受的实际地图约定**；从假设已经在台面上的局面检查移动，不冒称合法部署/上台历史。初次准备42016 exit1因夹具把全部48成员错误当成模型接触支撑记录；只改夹具使用已有`deriveOfficialModelSurfacePlacementV2`生成真实接触记录，错误stderr单独保留，不称目标红。

目标红43692 exit1：26.8,9.15寸→27.25,9.15寸（0.45寸）在台面内部移动，被一个内部条带报`SELECTED_SPATIAL_TERRAIN_PATH_BLOCKED`。排名假设是独立条带判阻挡、单条带支撑、属性/底盘错误；实际来源/底盘保持不变，接触支撑由原核产生，源码定位前两项。新`official-logical-terrain-surface-geometry-v1.mjs`按完整setup组核对实际成员和一致属性，用实际矩形union的精确补集检查完整圆/恒定旋转矩形底盘及刚性扫掠；边缘/孔洞保留，不改原格、不用包围盒替代占用、不展开1milli导航网格。规则Size/高度/坡口授权仍由原动作入口处理，不是新的移动规则器。

`official-selected-roster-spatial-action-runtime-v1.mjs`在原特殊地形检查内使用整件覆盖：同一高度、完整扫掠留在台面内时忽略内部条带；终点整底盘受整件支撑后，支撑ID仍取原实际接触条带，而不是虚构“所有成员都在底盘下”。预览/Apply/事件保存覆盖回执。无profile可站立组时新查询返回null，旧结果字段不增加。

修后该阶段仅一次47167 exit0：真实枚举/实例化/预览/Apply使雷诺到27.25,9.15寸、保持high；底盘越出外缘仍拒绝；原输入位置/激活标记未改。第三对照29,9.15寸仍与台面有底盘重叠，因placement overlap被拒绝，**它本身不是坡口条件的独立证明**。证据在`diagnostics/logical-surface-move-red-v1`（准备）、`red-v2`（目标）和`green-v1`；各有真实process receipt，目标/绿有`logical-surface-move-fixture.json`。已查看绿目录的`actual-native-surface-move-state-plot-v2.png`：88px/寸、40mm底盘/788milli规则半径/48实际条带，非Web、非地图ART；v1缺字标签保留，v2仅补标签，没有重跑动作。

#### 正式作者/编译/展开：保留显式台面，不编造坡口

同一既有bug入口新增`native_surface_author_overlay`，读取真实首图源几何和已存诊断约定，仅把一件设为Size3/high/standable。50520 exit1是夹具素材路径不符合正式接口；改为此前作者已用的`/assets/client/battlefield/maps/standard-d6-1.png`，不发布图片或注册seed。目标红51196 exit1发生在正式作者→compile→overlay：`SEMANTIC_RULES_HIGH_GROUND_ACCESS_MISSING`，源自沿用经典RTS景观高地的强制坡口假设。

`official-competitive-map-semantic-rules-adapter-v1.mjs`只对明确premade普通台面保留无坡口的约定；旧经典景观仍强制自己的入口。`official-competitive-map-semantic-room-freeze-v1.mjs`仅允许明确premade普通Size≥3/high/standable、无坡口/开口的实际格展开，不进入旧rim grid。所有30组/1804矩形逐件保留；新增台面receipt注明完整union支撑、没有授予ground access、整组高地视线未认证。非profile原生高地仍拒绝`SEMANTIC_ROOM_NATIVE_HIGH_PRECISION_NOT_IMPLEMENTED`；坡道/明确access仍拒绝`SEMANTIC_ROOM_PREMADE_PROFILE_HEIGHT_ACCESS_UNSUPPORTED`，没有把未完成路径放开。

该受影响阶段修后仅一次51926 exit0：30组/1804实际行；目标48格与先前逐项完全相同，Size/high/standable/elevationSurface保留，1milli精度未变，没有编造坡口。用此**实际新编译overlay**和完整军表形成诊断局面，真实移动请求到30,9.15寸（终点完全离开台面，3.2寸）明确被`SELECTED_SPATIAL_ACCESS_POINT_REQUIRED:0`拒绝。证据`diagnostics/native-surface-author-overlay-red-v1`（准备）、`red-v2`（目标）、`green-v1`；绿有`compiled-native-surface-overlay.json`、`native-surface-author-overlay-fixture.json`及真实process receipt。这不是资产发布、官方属性批准、正式Room freeze/SQLite/Replay/Web或完整任务认证。

#### 剩余交付与本轮边界

1. 继续坡道/中层的明确两端access与真实动作；整组高地视线/有效Size支撑查询仍需接线。恒定旋转矩形几何有实现但本门仅真实圆底盘实测；变旋转明确不认证，Flying/多模型/全native性能不由本门证明。
2. 实际地形属性约定和官方seed/资产注册→冻结任务/完整军表底盘准入→首图正式Room动作、同SQLite恢复、Replay和授权Web。未知属性选择与浏览器选择仍无答复，不视作自动批准；余7源标注可安全继续。
3. 同入口余官方图→两经典图及标准流程→T23/T27/复盘；十八图最后。正式地图仍0/9，不因局部台面通过提升计数。

本轮5必要源文件：新整件台面几何、空间runtime、正式Rules adapter、Room overlay、既有bug脚本；唯一恢复/CURRENT_WORK/根TASKS/一条持久知识另更新。两次准备错误、两次目标红、两次一次绿均如实保留，六进程terminal。0新测试文件/旧绿重跑/全局门/Provider/token/¥/PromptSkill/代理K3/网络刷新安装删除/旧Room写入重启/提交推送；本片未收口，长目标active。

Harness记录：`harnessLoopUsed:true`；targetGames=starcraft-tmg；promptPackRoutes/agentDecisionEvidence/memoryTraceEvidence=none（没有调用Agent）；harnessToolsCalled=selected-roster枚举/实例化/预览/Apply及正式作者/compile/overlay；uiTraceEvidence=实际状态数据图、非Web；trainingTraceCandidates=0/trainingTruth=false。用户可见结果是台面内移动成功、完整底盘越界拒绝、正式新overlay无坡口降层拒绝。回退/降级边界：未证明的坡道/原生非profile高地继续显式拒绝，不据本门接入实际Room或训练；后续如发现扫掠/支撑泄漏，隔离该新profile台面路径而不改写历史核/Room。下节保留此前任务控制的历史时点和可恢复证据。

### 最新任务接线：整件地形占点与实际清理动作

本轮延续官方布局→Lost Temple/Daybreak及共用流程→对局/写表/复盘→十八经典图最后。上一轮是实际代码/证据进展，不是等待或状态复述；本轮修的是已找到的**任务控制仍绕过整件地形视线**。官方源9/9、原生候选2/9余7、正式可玩0/9；T24/S254-R8-16开放、余Slice未冻结，T23 33/36余248–250、T27 5/6余272，完整三链0/3。

#### 实际红绿：控制权，不只是字段

既有具体bug入口只增加`--stage logical_piece_marker_control`，无新测试文件。读取已有冻结官方数据、固定2000分双军表，纯初态工厂和产品Match runtime构造器，不创建/改写任何HTTPRoom、SQLite或席位。保留全部5个官方任务点原坐标；选`mission-marker-1`（12,24寸/32mm/ground），将真实雷诺40mm圆底盘局部诊断放在9,24寸，前控制者设为player2。只比较同一诊断Size9整件地形的整块、接缝拆分、1寸真实通道；Size9不是官方/用户地形值，这不是合法部署历史或整场任务验收。

首次准备PID16108 exit1：把冻结authority.state直接交给需要可写state的composition，发生readonly assignment；单独保存stderr回执，**不是主bug红**。只改夹具传入其mutable clone，没有修改生产constructor。PID17712 exit1完成目标复现：真实清理`enumerate→Apply`中整块保持player2/双方供给0；拆分错误变player1/供给2；通道player1/供给2。来源不是Agent猜测或Prompt，是旧kernel各格用了不同可见线。三条排名假设为独立witness、投影丢组关系、供给/控制计算；同军表/同任务/同位置的拆分对照及源码调用证实前两项。

修改后此受影响阶段只一次PID22162 exit0：整块和拆分均保持player2/供给0，真实通道player1/供给2；5任务点坐标全部未变、Apply后控制者与候选决议一致、原输入未改。真实供给是`baseSupply:1,currentSupply:2`（含原上下文修正），不是硬写2。证据`diagnostics/logical-marker-control-red-v2`及`logical-marker-control-green-v1`的`logical-marker-control-fixture.json`、真实`process-receipt.json`；red-v1保存失败准备，旧绿不覆盖。绿目录另有已实际查看的`actual-marker-control-state-plot.png`与`marker-state-plot-receipt.json`：55px/寸、40mm模型/32mm任务点、实际共同segment，**只是执行状态局部数据图，不是Web截图、背景地图或真实对局**。

#### 共用接线及完整局面依赖

新`packages/product-composition/official-current-product-mission-marker-control-v1.mjs`是唯一产品控制入口。无active profile直接原样返回冻结V2结果；有明确ground组时，先用原核取得不含组遮挡的资格超集，保留完整真实军表、模型、位置、状态、连续性、上下文能力及所有供给来源，legacy地形仍参与。资格超集的控制结果**不是最终控制真值**。随后对每个合资格模型/点，在完整地形上做冻结真实marker查询，并共用上一轮ground union Adapter修正组遮挡，再计算原sticky/control供给比较。不能为排除被遮挡者删单位、改状态或缩减供给来源，因为附近单位仍可能提供供给floor/修正；已完整读取现有上下文供给依赖后采用此接线。每个模型effectiveSize只在本次同版请求缓存，不跨局/状态复用。

`official-logical-ground-terrain-los-adapter-v1.mjs`只新增明确marker subject分支：实际32mm点的底盘，不伪装成单位或编造单位profile；其余单位target原分支保持。整件Size不相加，底盘距离/ground/supply仍读真实核；native高地/支撑/坡口/明确开口、Flying矩阵和全native性能未由本门认证。

`official-current-product-match-runtime-v1.mjs`的清理枚举和Apply重验，以及`official-selected-roster-ranged-action-runtime-v1.mjs`的伤亡前后预计占点，都转到新产品入口。一次只读扫描packages全部源文件：活跃产品直接旧V2消费者归零；旧V2/marker函数仅留在冻结核及新Adapter的明确调用中，不删历史核。**伤亡预测的调用接线完成，不等于本轮实际又执行了伤亡动作**；旧Ranged/Grass/几何等已通过门均未重复。

#### 下一交付，不提前算地图通过

先继续原生台面/高地边缘及坡口/明确开口的正式查询和执行；当前Room overlay仍明确拒绝`SEMANTIC_ROOM_NATIVE_HIGH_PRECISION_NOT_IMPLEMENTED`与profile height/access，不撤保护或以250milli网格扩宽原轮廓。再贯通实际属性约定、官方seed/资产注册、冻结任务/完整军表底盘准入和首图Room动作/同SQLite恢复/Replay/授权Web，然后同入口余官方图→Lost Temple/Daybreak及标准流程→T23/T27/复盘。剩7官方源标注仍可安全独立推进；未知属性及浏览器选择没有答复，不当自动批准。本门保留5官方任务坐标，不是所有任务/部署组合、公平性、全图或正式Map准入。

本轮5必要源文件（新产品control Module、marker subject Adapter、Match runtime、Ranged占点投影、既有bug脚本）和唯一恢复/CURRENT_WORK/根TASKS/一条持久知识。0新测试文件/旧绿重复/全局门/Provider/token/¥/PromptSkill/代理K3/网络刷新安装删除/旧Room写入重启/提交推送；三真实进程均terminal，本片未收口，长目标active。下节为此前草丛和攻击接线的历史时点。

### 最新实际接线：整件草丛移除与攻击视线

本轮解决的是**物理地形件与其精确矩形碰撞记录不是一回事**，不是重新筛规则。官方优先顺序未变：九官方布局→Lost Temple/Daybreak及共用流程→对局/写表/复盘→十八经典图最后。源准备9/9、原生源候选2/9余7、正式可玩0/9；T24/S254-R8-16开放、余Slice未冻结，T23 33/36余248–250，T27 5/6余272，完整三链0/3。

**整件Grass生命周期已接入共用空间动作。** 新`official-logical-terrain-groups-v1.mjs`只按freeze保存的完整setup组成员扩展移除，不从名字、相邻距离或bbox猜组。`official-selected-roster-spatial-action-runtime-v1.mjs`在计划hash之前把Grass接触记录闭合为整件成员，预览、Apply和事件用同一列表；实际Move还保存组/规则/演员/回合/阶段的`removedBy`。非profile旧记录保持原列表/回执形状。正式freeze生成terrainArtifacts时也保留group/instance/source/overlay元数据，避免工厂展开再次丢组；该完整freeze/Room交接尚未实际运行验收。

具体实际Move：已有冻结真实军表/数据bundle的纯初态工厂（不是RoomRuntime、HTTP、SQLite或旧房重建）；雷诺40mm圆底盘（1.575寸）移动2寸接触官方Standard1已存草丛组。第一准备PID73479失败是夹具残留无关坡口，另存回执；清理仅本诊断board的accessPoints后PID74952实际红：接触5记录、整件49只移除5、残留44，另一件50仍在。生产修复后仅一次PID77416 exit0：整件49全移除、残留0，另一件50全保留；预览/计划/事件均49且源状态未被修改。证据`diagnostics/logical-grass-removal-red-v2`、`logical-grass-removal-green-v1`；后者的`actual-selected-move-evidence.json`保留动作与地形前后。`actual-grass-removal-before-bug-after.png`已查看：执行状态数据图、50px/寸、真实40mm底盘，**不是Web截图、原地图ART或部署历史**。Deploy/Run/Charge/Close-ranks复用代码不等于这些动作已实际逐一验收；其中melee额外组注记尚待核对。

**整件地形的共同视线已接入共用攻击枚举/预览。** PID82536实际红：同一Size2矩形，在冻结kernel中整块遮挡、拆两相邻矩形却可见，因为两条独立witness没有同时避开整件地形。冻结原子保持原版本；新`official-logical-terrain-sight-geometry-v1.mjs`以双方真实圆/凸矩形底盘和完整矩形union为Interface，在解析投影端点交换角度/offset的连续直线域中检查共同segment，不用固定ray采样或地形bbox。数值边界、底盘与地形内部相交明确unknown，不当合法/非法证明。PID95335改后一次exit0：整块、拆分和反序都blocked，保留1寸真实通道时clear，输出共同segment；证据`diagnostics/logical-partition-sight-geometry-green-v1`。此门只证明具体几何bug，不重复草丛/旧源/编译绿门，冻结kernel的旧按格错误仍原样保留。

新`official-logical-ground-terrain-los-adapter-v1.mjs`在原冻结elevation/Size查询之后，只合并明确ground profile组的评估粒度；每组成员/来源/属性完整，nearest-edge近距用成员union，Size继承整件值不相加，不同地形仍独立；原普通地图无profile直接返回原结果。`official-selected-roster-ranged-action-runtime-v1.mjs`的`lineOfSightFor`调用此Adapter，故人机/机机的LegalSpace枚举、预览和后续相同context重新核对均通过这个入口。特殊高地/支撑/开口未做默认替换，遇到未证明形状明确保留缺口；Flying分类调用已有规则核复算，**未实际认证Flying矩阵**。

真实攻击入口阶段`logical_piece_ranged_sight`复用同一既有bug脚本，没有新测试文件。前两准备失败分别为诊断回合账本不匹配/地形表面错误类型（PID98293、99370），不是主bug红；按真实合同改夹具（实际回合、boolean surface、空支撑约定，targetUnitId）后PID1495完成主bug复现：雷诺对凯瑞甘，未拆分0允许武器/拆分2/真实通道2。显式Size9只用于隔离单位Size，**不是官方/用户地形约定**。生产接线后仅一次PID4399 exit0：0/0/2；真通道两武器都有正式攻击预览。证据`diagnostics/logical-ranged-sight-red-v3`与`logical-ranged-sight-green-v1`的`logical-ranged-sight-fixture.json`/真实`process-receipt.json`，两个失败准备也保留。未掷骰、Apply攻击或声称完整Room/Replay/Web通过。

**仍须继续的实际消费者与地图交付**：任务控制kernel仍直接调用冻结`evaluateOfficialTerrainLineOfSightToMissionMarkerV1`（本轮只读发现），尚未接整件视线；其他特殊地形查询也不能借本攻击门称全通。先补这些共同消费者及native high/ramp/mid/明确开口→明确实际属性/资产、冻结任务和完整军表底盘准入→首张实际Room动作/同SQLite恢复/Replay/授权Web→共用入口其余官方图（余7源标注仍可独立推进）→两经典图/流程收口→T23/T27/复盘。未知属性约定和浏览器选择尚无答复，不视作自动批准。当前几何和攻击仅小型明确诊断形状通过，全native union性能/多模型组合/高差未认证，地图可玩仍0/9。

本轮7必要源文件（组生命周期Module、空间runtime、freeze元数据、共用视线geometry、ground LoS Adapter、ranged runtime、既有bug脚本），外加此唯一恢复/CURRENT_WORK/根TASKS/一条持久知识。没有新无关测试、已绿门重跑、全量构建、Provider/token/¥、Prompt/Skill改动、子代理/K3、网络/源刷新/安装/删除、旧Room写入/重启、提交推送。本轮真实验证进程均已终端退出；本片不冒称收口，长目标保持active。下节是此前作者接线的版本化历史。

### 最新共同入口：源轮廓与属性约定进入正式冻结

本轮完成共同作者组合及正式freeze属性转交。`official-premade-map-authoring-v1.mjs`的单一Interface消费完整原生源几何、明确接受的地形约定、ART资源路径及作者记录，返回可直接交给房间的`semanticTerrain`。组件→实例映射自动产生；显示分类只从明确属性推导，并复用正式adapter的同一分类检查。浏览器安全的geometry模块没有导入Rules、作者或server模块。

正式`certifyAndFreezeOfficialCompetitiveMapSemanticRoomV1`原来只调用`compile({binding})`，忽略传入约定和组件映射。既有具体bug脚本增加`freeze_profile_forwarding`阶段：消费已存源/profile，复用冻结官方任务草案和GAUNTLET部署几何工厂，不创建Room；把一件诊断Size改为null后，原入口没有检查它，最终报`COMPETITIVE_MAP_TABLETOP_ADAPTER_UNKNOWN:standard-d6-1`。PID58672退出1保存这个实际漏传红。修复后的共享`compileOfficialSemanticRoomTerrainInputV1`由正式freeze和作者生产入口共同调用，转交完整profile及映射，接受原始或已正规化binding。

首次修后尝试PID60562退出1：新作者入口错误地把`partialSelection:true`当成整图缺件。两个真实源包的这个字段描述增量编辑，`completeInstanceSelection:true`才描述合并后的完整分母。只修这一错误判断，保留源/约定实例一对一核对；没有改变已有源文件。修改后PID61717退出0：实际freeze拒绝未知Size；新作者→freeze准备入口保持43原轮廓、30组、1804原Rules矩形和逐组属性。三次实际进程回执分别保留在`diagnostics/freeze-profile-forwarding-red-v1`、`green-v1`（失败尝试）和`green-v2`（最终通过），不覆盖或把中间失败说成通过。旧绑定、像素、格、overlay或底盘绿门没有重跑。

新增生产CLI `scripts/support/official-premade-map-authoring-v1.mjs`：`--source`、`--agreement`、`--asset-path`、`--author`、`--authored-at`、`--out`为明确输入，输出作者包、直接Room输入、实际编译几何、overlay及生产回执。工作树内路径限定；不读原图像素、不填未知值、不发布素材、不注册地图、不初始化/写Room、不更新源数据。首次生产PID63387退出0，目录`diagnostics/common-author-producer-v1`，属性仍是已存`diagnostic_fixture_not_user_or_official_approval`，不是正式官方/用户约定。可恢复输入在`semantic-room-input.json`；候选状态、地形组生命周期未认证、任务/军表准入未执行和`roomAdmitted:false`均保留。

本轮必要源改5文件：新增共同作者Module及生产CLI；修改正式adapter的作者分类导出、正式freeze的共享准备入口及既有bug脚本阶段。Standard/Skirmish两工厂均直接转交`semanticTerrain`，只读确认，无改动或测试。没有新测试文件、全局门、构建、旧绿重复、Provider/token/费用、代理/K3、网络/安装/刷新/删除、旧房写入/重启或提交。所有本轮进程已terminal。本片开放；官方源9/9、原生候选2/9余7、正式电子地图0/9，T23 33/36余248–250、T27 5/6余272、T24剩余Slice未冻结、三链0/3不增。

下一交付顺序：地形组整组grass移除/LoS及native特殊高度、坡口/开口行为 → 明确实际属性/资产与冻结任务、军表底盘准入 → 实际Room动作、同SQLite恢复/Replay和真实Web → 同入口其余官方布局 → Lost Temple/Daybreak和流程收口 → 对局/写表/复盘。尚未回答的实际地形约定/授权浏览器选择不视为自动批准；安全的规则接线和余7源标注仍可继续。作者或准备入口通过不冒充正式地图通过。

### 最新Room交接：二次覆盖修复与完整底盘局部核对

直接消费上一节**已存**profile编译结果，没有重跑其接受/分组/源格门。正式 `buildOfficialSemanticRoomTerrainOverlayV1` 把ordinary_cover的Size重新硬写1、grass写2、impassable取max2，丢失显式profile；本轮独立 `room_profile_overlay` 阶段PID41423退出1，具体错误 `ROOM_OVERLAY_OVERWRITES_ACCEPTED_TERRAIN_PROFILE`。确认不是模型、源图或上一层编译错误。

本轮2必要源修改：`official-competitive-map-semantic-room-freeze-v1.mjs` 的**既有overlay构造入口**增加显式profile分支；`official-premade-native-binding-actual-fixture-v1.mjs` 扩展上述具体bug阶段，无新测试文件。Native ground profile直接展开已经编译的实际矩形，保留Size/kind/height/placement和地形组/实例/源ID；新的profile overlay回执区分30逻辑组与1804矩形Rules记录，并保存每组成员ID、原ART元数据和1milli坐标量子。冻结规则核只消费矩形、不认识 `footprintCells`；不能直接把复合组的bbox交给它作为真实碰撞面。

不得用250网格拓宽原生high边缘：目前所有native standable high overlay明确 `SEMANTIC_ROOM_NATIVE_HIGH_PRECISION_NOT_IMPLEMENTED`，非native旧高地路径未改。Profile ramp/mid/access/opening和违反已冻结grass2/impassable最低Size的值明确拒绝，不静默换成类默认值。草丛整组移除和整组LoS仍未认证，回执明确 `groupLifecycleAndWholeGroupSightNotCertified:true`；成员记录不是生命周期已经接通。

修改后只执行一次同一受影响阶段，PID44560退出0。1804实际矩形与已存compiled逐组精确一致、30组成员完整、每行属性一致、坐标精度正确。同一命令在原边缘 `fixture:wall-1-nw:profile-cell-4`（x11948–11990/y27021–27064 milli-inch）上，用既有冻结Marine/底盘资料及真实 `evaluateOfficialLeadingModelTerrainV1` 做三个只读局部查询：

- 横穿Size2原实际矩形：拒绝 `TERRAIN_LOS_LARGE_TERRAIN_MOVEMENT_BLOCKED`。
- 终点中心x11648在矩形外300milli，但1.26寸底盘半径630milli与其相交：拒绝 `TERRAIN_LOS_MOVEMENT_ENDPOINT_OVERLAP`；不是只查中心。
- 离地形纵向2000milli的平行路径：通过，结果hash `7f4b09e4f8c4994143b5795e448ff48bd7402bc390f70918422860098b19ecb8`。

这些输入只含选定实际矩形，**不是完整地图、合法初始部署、行动预算、完整Move executor、生产HTTP房间或Replay证明**；探测不改变任何旧房。资料只读冻结lock、不刷新、不另跑其验证脚本。核对底盘查询与本次Size传递/精确矩形交接直接相关；源轮廓、原格覆盖、profile接受和全局绿门没有重复。

证据根下 `diagnostics/profile-room-overlay-{red,green}-v1/` 保存 `profile-room-overlay-fixture.json`、真实 `process-receipt.json`；绿目录另有 `profile-room-overlay.json`、`profile-real-kernel-probes.json`（精确矩形/路径/底盘/结果）。本轮实际几何无变，不重画旧叠图、不冒称有新Web截图。诊断profile仍不是官方属性或用户约定，`actualRoomAdmitted:false`/training false。

**下一恢复点**：统一source+accepted-profile正式作者组合，正式freeze编译调用也须转交同一profile而非仅binding；再接grass组生命周期/整组LoS、native high/ramp/mid/明确开口，以及冻结任务/完整军表底盘→真实Room持久恢复/Replay/Web。Unknown属性约定和浏览器选择尚无答复；其余7源标注可继续。源2/9余7、正式0/9；T23 33/36余248–250、T27 5/6余272、T24余片未冻结、完整三链0/3不变。0Provider/token/费用/代理/K3/网络/刷新/安装/旧Room写入/初始化/提交/推送，全部句柄terminal，长目标active。

### 最新逐件接线：显式属性和地形组进入编译及地形行

本轮实际复现另一个主流程缺口：首图已存43组件绑定输入明确的Size2/分组诊断约定，正式compiler仍输出类默认Size1，PID27025退出1，错误 `ACCEPTED_TERRAIN_PROFILE_IGNORED`。只用明确标注的fixture约定，没有给真实地图接受属性；前轮绑定/源轮廓/实际格绿不重跑。

修改三个必要源文件：

- `official-premade-terrain-authoring-agreement-v1.mjs`：新增既有接受记录核对，查状态、来源图/map、完整实例/组分母与同组属性一致。它不是认证，实际Room仍需授权setup caller。
- `official-competitive-map-semantic-rules-adapter-v1.mjs`：显式 `terrainAgreement` + `terrainRegionInstances` 输入仅对native源启用；从同一逐件约定取得Size/kind/height/表面/摆放/开口策略，compiled记录 `classificationPolicy:accepted_premade_per_group_v1` 与来源映射。组件按地形组成为运行时piece，保留每个sourceRegionId/instanceId及**所有原实际矩形**，不再采样/合并。BoardRows通过既有Size护栏建piece、保留同版属性与组/组件追踪；无profile旧路径未改。
- 既有具体bug脚本 `official-premade-native-binding-actual-fixture-v1.mjs` 只增加独立 `accepted_terrain_profile` 阶段，无新测试文件。旧class-only点效果/路径/LoS建议缺少模型Size、Flying、完整底盘等上下文：新profile输入明确要求实际Room Rules查询，不再让这些建议返回错误的默认结论；这三条实际Room查询的接线仍是下一交付。

修改后该阶段只执行一次，PID30761退出0；保存的43组件→30诊断组，Size2/blocksPlacement传入实际BoardRows，全部原ID保留。**直接比较前轮已存格**与各组的实际矩形及BoardRows，完全一致；没有重新执行原像素覆盖门。三个不适用旧建议查询均明确隔离、未接受草案拒绝。红/绿回执为证据根下 `diagnostics/accepted-profile-{red,green}-v1/{accepted-profile-fixture.json,process-receipt.json}`；绿目录另有 `profile-fixture-compiled.json`、`profile-fixture-board-rows.json`。

本次fixture所有组件设为ordinary/ground/Size2只是具体忽略bug的诊断，不是官方数值或用户选择，不能导入Room/计划/训练；本轮不产新图，因为实际矩形与前轮叠图完全一致。新profile支持与现有polygon类一致的ground ordinary/grass/impassable及high surface字段，但**只实测本次ordinary ground路径**。Ramp/mid-ground尚无对应正式形状映射，明确 `PROFILE_CLASS_SHAPE_UNSUPPORTED`；`explicit_openings_agreed`缺独立开口几何明确拒绝，不把源孔洞当开口。Native高地/坡口/草丛生命周期、地形组的真实LoS/底盘执行、证书/Room准入/SQLite恢复/Replay/Web未验收。

下一具体交付：官方源/接受profile的正式作者组合入口和真实Room查询桥接 → ramp/mid-ground/明确开口及native精度消费者 → 冻结任务/军表完整底盘与Room恢复/Replay/Web。真实未知属性约定、浏览器选择仍无答复；其余7官方图源标注可继续，不伪造默认。源2/9余7、正式0/9、T23 33/36余248–250、T27 5/6余272、T24余片未冻结、完整三链0/3不变。0Provider/token/费用/代理/K3/网络/刷新/安装/旧房写入/重启/提交/推送，红绿句柄terminal，长目标active。旧恢复段均按其时点保留。

### 最新正式编译修复：共享原像素边缘到实际格，两种桌面尺寸通过

前节绑定绿后首次下游红不是坐标或组件归属故障：默认250 milli-inch采样在真实`wall-1-se-source-component-2`的1px范围内没有一个样点，矩形合并器因此根本未收到输入。已保存具体红，未重跑绑定、源mask、原生轮廓或属性绿门。

修改 `packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs`：仅在显式 `original_art_integer_pixel_edges_v1` 输入下，直接扫描已存整数源环的每行奇偶区间，保留孔洞和所有细小组件，再经原图同一横/纵轴转换到实际milli-inch矩形，复用原矩形合并及正式BoardRows消费者。该模式为1.7.0；声明坐标量子1 milli-inch、边缘取整误差最多0.5 milli-inch，保留原图SHA/像素尺寸/变换依据，运行时不读图像。旧无native模式的采样/版本路径未改；native不能同时挂旧125格policy，低于milli坐标精度的组件明确拒绝，不删小件或扩轮廓。证书输出读实际精度而非一律声称250。**坐标量子不等于高地导航步长，native高地/坡口/Room精度消费者仍未验收。**

现有具体bug脚本 `scripts/support/official-premade-native-binding-actual-fixture-v1.mjs` 增加独立 `--stage compiled_native_cells`，消费上一轮已存绑定，不重新执行已绿绑定挑战。另有 `--geometry` 输入用于不同原图/尺寸的首轮编译。两条执行都是仅几何fixture，ordinary_cover并非真实属性或用户约定，ART未发布，禁止导入实际Room、军表计划或训练。

| 本次受影响输入 | 真实进程结果 | 组件 / 实际矩形 | 源前景像素 | 漏 / 多 / 连续交叠 | 范围 |
| --- | --- | --- | --- | --- | --- |
| Standard1真实1px组件，修改前 | PID3124，exit1 | 编译拒绝 | — | CELL_DENOMINATOR_INVALID | 具体bug红 |
| Standard1，54×36寸/1261×842px，修改后 | PID8279，exit0 | 43 / 1804 | 78,908 | 0 / 0 / 0 | 全组件实际格和BoardRows传递 |
| Skirmish1，36×36寸/836×836px，新输入 | PID14322，exit0 | 19 / 1031 | 37,912 | 0 / 0 / 0 | 第二尺寸实际格和BoardRows传递 |

Standard1修改后命令只执行一次，Skirmish1是另一张图/另一个输入入口的第一次执行，均未重复任何已过命令。核对实际输出与原整数环在源像素中心的覆盖、全组件实际矩形的正面积交叠、边缘取整误差以及BoardRows所带实际格精确相等；最大取整误差分别0.499604/0.497608 milli-inch，局部门耗时436/375ms。**这不是Agent行动速度、最终美术审定、逐件地形语义、高差/坡道生命周期、任务公平性或真实Room/Replay/Web通过。** 没有新测试文件或全局门禁。

当前证据目录（相对于本证据根 `build/ticket-24-official-premade-map-source-review-20261006-v1/`）：

- `diagnostics/native-cells-red-v1/native-cells-fixture.json` 和真实 `process-receipt.json`：修改前失败原样保留。
- `diagnostics/native-cells-green-v1/`：`native-cells-fixture.json`、`geometry-only-compiled-cells.json`、真实 `process-receipt.json`；输入明确是上一轮 `diagnostics/native-binding-green-v1/geometry-only-binding.json`。
- `diagnostics/skirmish-d3-1-native-cells-v1/`：对应报告、真实回执、源输入派生的 `geometry-only-binding.json` 和实际格文件。
- 两个绿目录的 `actual-cells-source-contour-overlay.png`：直接渲染**已存实际格union**（淡琥珀）和源边缘（青），无内部矩形网格线，均已查看；不是Web截图。渲染不重跑任何核对命令，说明在 `diagnostics/native-cells-overlay-manifest.json`。

本轮2必要源修改（正式adapter/既有bug fixture扩展），更新同一恢复和根TASKS/PM/CURRENT_WORK。几何绑定和实际格编译两个具体bug已收口；下一正式逐件profile/组件分组与开口→native Room精度/冻结任务底盘→真实执行/恢复/Replay/Web。缺官方逐件值的电子约定、浏览器选择尚无答复，不伪造接受。源2/9余7、正式0/9、T23 33/36余3、T27 5/6余1、T24余Slice未冻结、完整三链0/3不变；0Provider/token/费用/代理/K3/网络/刷新/安装/旧房写入/重启/提交/推送，各句柄terminal，长目标active。

### 最新正式接线修复：原像素小组件能进入绑定，格编译仍阻塞

本标题保留原历史引用；本段是上一轮恢复，格编译故障已由上节修复，后续以该节为准。

本轮先查正式接线而非继续堆源轮廓。现有绑定normalizer要求每环至少1归一化面积，实际首图`wall-1-se`的第二组件是1源像素（826,643）–（827,644），在1261×842图中约0.941831归一化面积。真实工厂拒绝`SEMANTIC_GEOMETRY_RING_DEGENERATE`；取整后仍有4不同点/面积0.942084、坐标合法，排除坐标错误/取整压扁，确认旧面积下限不适合原像素输入。

修改 `packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs`：新增显式 `original_art_integer_pixel_edges_v1` 模式，要求原图SHA/像素尺寸与整数、轴向、非零源环，原像素环统一派生归一化环，若同时提供两组坐标则核对相等。绑定1.1保留原图SHA和原始像素边缘；无该模式的旧绑定仍1.0、原面积门槛不变。不删碎片、不扩轮廓、不放宽旧地图阈值，不填任何地形属性。

为此具体bug新增 `scripts/support/official-premade-native-binding-actual-fixture-v1.mjs`：先真实失败PID87575退出1，红回执在 `diagnostics/native-binding-red-v1/`；修改后同一门禁只执行一次PID90205退出0，绿回执在 `diagnostics/native-binding-green-v1/`。最小真实1px组件进入绑定、原图SHA保留；同一原图的43组件/全部原边缘和重建验证通过，旧非native面积门槛在这一受影响路径保持。没有重跑已绿的mask、轮廓、属性或全局门。两个目录各有真实 `process-receipt.json`。

绿目录 `geometry-only-binding.json`是**仅几何诊断fixture**，其中ordinary_cover仅用于触发既有合同/编译接口，不代表用户地形约定，ART路径未发布；不得导入实际Room、军表计划或训练。本轮也没有把首图真实地形属性改成ordinary_cover。

同一次fixture对最小组件的下游观察捕获真实阻塞：`SEMANTIC_RULES_CELL_DENOMINATOR_INVALID:wall-1-se-source-component-2`。正式adapter仍按默认250 milli-inch采样，当前1px范围内无采样格；新绑定成功**不是**格编译/地图通过。已读现有raster/矩形合并以及Room精度消费接口，下一应将已存整数原像素行段转换为同一全局milli-inch实际格，复用矩形/正式消费者；不能再局部重采样或删小组件。声明格精度和Room高差/坡口消费者也必须一致，不把未经实测的native高地宣称可用。

本轮1正式合同修改/1具体失败复现脚本新增，随后更新唯一恢复、TASKS/CURRENT_WORK/一条持久知识。几何绑定bug已收口；格编译、逐件profile、分组/开口、任务、真实Room/Replay/Web仍开放。未知属性约定/浏览器选择尚未得到答复；仍可推进格编译等无猜值的工程工作。源2/9、正式0/9、T23 33/36、T27 5/6、T24余Slice未冻结、三链0/3不变。0Provider/token/费用/代理/K3/网络/刷新/安装/旧房写入/重启/提交/推送；句柄全部terminal、长目标active。

### 当前输入和可查看证据

- Standard1沿用下节已有native目录/30mask及绿报告，本次没有重跑。
- Skirmish1原图：`build/ticket-24-official-premade-map-source-review-20261006-v1/electronic-source/skirmish-d3-1-source-board.png`，36×36寸、836×836px、PDF124/印刷122，原图SHA `96116ac46786cfbbd259055e811687d51f3df30a6095876b7f67c2505318cc80`。
- 新完整源标注：`content/official-premade-layout-authoring/skirmish-d3-1-source-outlines-v1.json`；增量单像素归属：`skirmish-d3-1-junction-owner-v1.json`。15装配标签齐，四Shrubs A/B仍不强配2/2；颜色不提供Size/关键词，高度/规则开口/地形组均未推断。
- **最终本次源候选**：`build/ticket-24-official-premade-map-source-review-20261006-v1/skirmish-d3-1-source-authored-v2/`中的 `source-geometry-proposals.json`、`source-mask-manifest.json`、`source-footprint-overlay.png`。叠图和放大原图均实际查看，不是Web截图。
- 原生核对：同目录 `native-verification/native-source-geometry-verification.json`；真实退出记录为 `process-receipt.json`、`verification-process-receipt.json`。初次源候选v1及其1像素红报告原样保留。

### 共用入口改动与单次核对范围

`scripts/support/official-premade-source-authoring-v1.mjs`新增明确 `--source-manifest` 模式：完整源图实例/轮廓标注直接生成mask，复用既有cell-edge、源所有权和英寸转换，不要求先跑GrabCut、空mask伪输入或图例姿态拟合。校验原图版本、完整实例ID/装配数量/候选类型；数量只查漏件，不分配A/B。此模式缺省采用native像素；旧已存mask增量入口保持原缺省，增量接续native输入时明确传 `--measurement-policy native_source_pixels_v1`。轮廓仍是离线作者候选，全部authority/training字段false。

本次实际顺序：

1. 新图完整生产PID73792退出0；15实例/面积核对齐，但源所有权报告红：南侧草丛和橙墙共享1px。退出0没有包装成通过。
2. 明确增量只把该像素归橙墙，PID75049退出0：只改`shrubs-south-1`，其他14条native几何原样复用，源所有权0对，完整实例齐。不是第四轮自动分区。
3. 现有原生坐标核对入口只对这个新图执行一次，PID75575退出0、`passed:true`：15mask/37,912前景像素/19组件1孔，漏0、多0、连续正面积重叠0，最大英寸转换误差4.9761×10⁻⁷。没有重复旧首图、Head点、属性护栏或全局门禁。此命令与新增直接源图入口/本次原生mask输出直接相关；它不提供属性/最终Rules栅格/Room证明。

核对CLI的`--out`实际是目录；最初用`.json`作为目录名，观察读取发生EISDIR。生产与核对已真实完成，不重跑；仅将本次生成目录无覆盖移动为`native-verification`，回执保留原请求路径和实际报告路径。无证据删除。

### 剩余交付及当前决策边界

1. **官方布局属性与正式接线**：仍需缺失逐件属性的明确约定选择（本次再次以异步问题提出，尚无答复），然后同一profile贯通正式compiler、Room行/height、可达性和查询。已有首图草案2已知Size/28未知未接受；本次未设默认值或改冻结Rules。
2. **首张真实电子地图验收及其余八张**：同版实际任务/部署/军表底盘、Room移动/遮挡/任务查询、SQLite恢复/Replay、授权Web边界对照。源几何2/9不是这一项的2/9；其余7张的源标注仍可在属性选择前继续。
3. **两经典图和自动化流程**：Lost Temple/Daybreak各一张；统一来源→作者→属性→正式规则→任务/完整底盘→真实房间/网页的流程，再返回T23/T27/复盘。十八张最后，不删旧候选，不缩小长任务总目标。

本次1脚本修改/2源数据新增，更新此唯一恢复文档和根TASKS/CURRENT_WORK；没有新测试文件、已绿门重跑、模型调用/token/费用、代理/K3、安装/网络/规则数据刷新/旧Room写入/初始化/提交/推送。各生产句柄terminal，长目标保持active。

## 最新恢复：首图源所有权清零，正式属性与运行验收待完成

本节保留首图的历史恢复标题和已有引用；两张源候选的全局当前状态以上节“当前恢复”为准。

当前首图几何在 `build/ticket-24-official-premade-map-source-review-20261006-v1/standard-d6-1-native-source-geometry-v1/`：`source-geometry-proposals.json`、`native-source-geometry-verification.json` 和 `source-footprint-overlay.png`。原始mask路径仍取同一证据根目录下 `standard-d6-1-source-authored-v2/source-mask-manifest.json`；mask和已审接缝标签未变。原图SHA仍为 `2819cbf3a2bee2b8ca440fcfe615e942236fa5e0a1440add604b080eaf19a1d6`，54×36寸、30实例。保存的源像素归属0交叠/0重复，连续英寸轮廓0交叠；**并非正式规则/Room/Web批准**。最新逐件属性草案在 `standard-d6-1-terrain-agreement-draft-v1/`，2件Size有依据/28未知，全部未约定/未接正式编译。`fullVisualOutlineApproval:false`、正式电子地图仍 **0/9**。作者v2/旧分区v3与失败证据保留，作者v2的局部200格几何被本段native几何替代。

### 最新接线准备：未知属性草案与null Size护栏

本轮发现现有`official-competitive-map-semantic-rules-adapter-v1.mjs`只按语义类读取固定分类值；还不能把本次逐件约定直接传入。不能只加一个Size字段就宣称接线完成：Room行/可达性读`rulesClassification`，而部分只读空间查询仍按类名解释阻挡；比如ordinary_cover约定为Size2后若还套Size1旧查询会不一致。下一正式集成应同版贯通compiler、BoardRows/height/special agreement、reachability与查询，或将不支持的旧建议查询明确隔离；不得用上述建议代替真实Rules。

另一个具体入口风险已直接复现：`createOfficialTerrainPieceV1({size:null,...})`经`Number(null)`接受为Size0，见 `diagnostics/null-terrain-size-coercion-red.json`。这是诊断fixture，不证明现有固定图或Room实际使用了null。冻结Rules原子未改，本轮新作者交接预检严格要求数值0–9，不允许null/空串/布尔隐式转换。原始内核的其他直接调用方**没有被本轮全局修复**；新官方布局正式接线必须使用该预检。

新增 `packages/product-composition/official-premade-terrain-authoring-agreement-v1.mjs`：原生源几何→逐件草案、保留未知值的编辑、明确接受/同组一致性检查和现有内核Size护栏。字段为Size/kind/height/可站立表面/摆放阻挡/开口约定及独立地形组，官方示例证据和操作者改值分开；草丛A/B未强行识别，图像孔洞未自动当规则开口。接受函数是作者流程声明，不是认证边界，未来Room须从授权setup调用方获得选择；目前没有用户接受记录，草案不可执行。

`content/official-premade-layout-authoring/official-terrain-size-evidence-v1.json`只转录已读冻结PDF的Head1、Ramp1，Grass2另记为尚未映射的kind事实。没有网络/规则数据刷新，没有给28未知件猜值。新增生产入口 `scripts/support/official-premade-terrain-agreement-draft-v1.mjs` 产JSON及可读表 `terrain-agreement-review.md`，首图30件/2已知Size/28未知/完整约定0。当前**不是正式compiler消费该新合同的版本**，`semanticCompilerIntegrationComplete:false`。

PID57206实际退出0，对具体null bug一次核对通过：新Size护栏拒绝null，合法显式Size0仍通过原内核；`null-size-guard-verification.json`/`process-receipt.json`保存结果。只有此新交接点的空值问题及草案生成已验证；编辑/完整接受、正式compiler/Room接线没有全量验收。旧轮廓/源归属/旧Class地图/核对门均未重跑；没有新测试文件、Prompt/Skill改动、Provider/费用、子代理/K3、网络/安装/删除/提交。源Size约定选择仍待用户答复，旧Rooms未改；T24本片开放，T23 33/36、T27 5/6、正式地图0/9、三链0/3不变。

### 本轮具体工程修复：局部采样造成接缝漂移

在已绿源mask上首次检查连续轮廓，实际发现13对重叠，最大约0.0106046平方寸；`diagnostics/continuous-source-geometry-red.json`保存具体对象、面积及横纵带。这不是属性选择或真源重叠，而是每件局部窗口分别采样200格，转回原图后共享边缘不能对齐；不能通过放宽重叠阈值、裁去碰撞面积或合并地形来掩盖。

修复保持同一cell-edge算法：`ticket-24-slice-254r8-2-measure-kit-v1.mjs`的4连通/边缘追踪增加显式width/height原生mask入口，保留整数像素边缘、所有组件/孔洞且像素面积严格守恒，旧200格默认不改。`official-premade-source-mask-geometry-v1.mjs`新增可选 `--measurement-policy native_source_pixels_v1` 与 `--mask-manifest`；本次逐件读取已存30mask，不再局部重采样，直接由全图同一整数边缘转换英寸。输出明确 `sourcePixelGeometry` 与 `sharedCoordinateGrid:original_art_integer_pixel_edges`，旧局部网格结果不能当native复用。

为已捕获的13接缝bug新增针对性 `official-premade-source-geometry-verifier-v1.mjs`：全mask像素漏/多覆盖、整数/范围、英寸坐标及连续正面积接缝；不重复源mask所有权绿门、原Head/弯墙点门或赋地形语义。Native转换PID42145真实退出0；对应核对PID42629只执行一次，报告 `passed:true`：30件/78,908前景像素、43组件/1孔，漏0/多0，连续13对→0，最大英寸转换误差4.9882×10⁻⁷。新叠图已实际查看。精确范围是**输入二值mask**，不是所有美术语义或未来Rules栅格；正式编译的采样/类别/生命周期仍须验证。

执行观察：核对子进程变量在REPL条件块中声明，随后未在持久上下文找到日志句柄；已生成核对报告可读且通过，退出码没有独立捕获，不能补造exit0或称仍在后台。`verification-observation-receipt.json`记录这一Medium观察限制，未重新启动/执行；转换有真实 `production-process-receipt.json`。本轮2源修改/1针对性bug验证入口、0新规则/属性/Prompt/模型调用/费用；已绿源分区和旧地图默认未重跑。

新增共用 `scripts/support/official-premade-source-authoring-v1.mjs`，消费既有geometry/mask清单、明确源像素作者标注和预期实例清单。它只执行显式完整轮廓替换、接缝分界线、指定共享像素归属；分界线重新分配已有两件union的像素，逐件标签仍独立，不合并运行时地形组、不按配额识别A/B、不推断Size/孔洞规则。写出受影响mask，未改变的几何直接复用；调用既有cell-edge测量及所有权入口一次，没有另造规则器。

本轮具体捕获/修复和运行证据：

- 弯墙实际独立源点红为1/6覆盖，背景4/4排除，见 `diagnostics/nw-wall-source-coverage-red.json`。完整外轮廓作者标注后，一次核对6/6前景、4/4背景通过，原mask460→2854像素。标注不是GrabCut种子，三轮自动分区保持停止。
- 第一作者输入 `content/official-premade-layout-authoring/standard-d6-1-source-instance-labels-v1.json` 还处理原两组墙接头、四组草丛接缝及5个粉墙/绿枝共享像素；六组pair union面积分别6629/6654/1974/1800/1618/1590像素，全部保留。13件改动、17件几何精确缓存复用。实际PID31544退出0；本轮作者v1回执保留弯墙绿，但完整审核仍红：恢复弯墙后发现它与橙墙接头84像素交叠。
- 第二输入 `content/official-premade-layout-authoring/standard-d6-1-nw-junction-owner-v1.json` 只给这84个源像素指定橙墙所有权；以已存作者v1 geometry/mask为输入，弯墙2854→2770像素，整体pair union仍保留，其余29件几何精确复用。实际PID33236退出0；最新所有权0对/0重复像素，完整30实例及采样面积守恒。没有重跑第一轮6/6点门、Head绿门或六组分配。两次源作者生产是明确数据变更后的不同增量输入，不是第四轮自动分区。

两作者目录均有 `process-receipt.json` 与 `source-authoring-receipt.json`，原始源mask路径全部可恢复；作者叠图实际查看。后续局部200格连续几何漂移已经上段具体复现/修复，未来正式Rules栅格仍须检查同版源/实际轮廓及规则层覆盖。八草丛A/B身份保持待定；图像内部孔洞没有被批准为通行/透视孔，组件和地形组仍不同。

下一交付按以下顺序，不重启旧房：

1. 在最新30件草案上明确逐件属性/地形组，再生成正式作者包。官方已确认Head1、Grass2、Ramp1；其余逐件Size缺完整官方依据，用户关于可编辑“电子桌面约定”的选择尚未答复。新Size护栏和源几何修复不构成授权。审定内部孔洞/草丛映射，并把同一已约定profile接通正式compiler/BoardRows/可达性/查询，最终图与实际编译边界应等价。
2. 首图正式compiler→冻结任务/部署/军表底盘→真实Room移动/遮挡/任务查询→同SQLite恢复/Replay→真实Web边界对照；浏览器替代方式仍待答复。来源检查、30实例或所有权绿都不能替代该交付。
3. 同一流程其余八官方布局→Lost Temple/Daybreak两经典图→T23/T27/复盘；十八图最后。当前T24本片仍开放/余Slice未冻结，T23 **33/36余248–250**、T27 **5/6余272**、三链 **0/3**。源9/9、地形图例轮廓14/14、首图源所有权1/9、正式地图0/9分别记，不互相代替。

本轮1新共用源入口/2作者数据文件，更新本检查点/根TASKS/一条持久记忆；0新测试文件/旧绿重复/全局门/构建/Provider费用/子代理/K3/安装/网络/刷新/删除/提交/推送。全部生产句柄terminal；长目标保持active，旧Rooms未写入或初始化。

## 历史：三轮源分区及首图归属失败

本段历史候选是 `build/ticket-24-official-premade-map-source-review-20261006-v1/standard-d6-1-source-geometry-v3/source-geometry-proposals.json`，同目录 `source-footprint-overlay.png` 是轮廓叠图。30个候选ID齐、采样面积守恒；**不是完整组件身份、正确实例所有权或正式电子地图通过**。源准备9/9、轮廓资产14/14、正式电子地图0/9；T23 33/36、T27 5/6、三链0/3不变。

原RGB图例匹配不再继续调参。东侧雕像的实际漏覆盖已复现：5个独立源图前景点仅覆盖1个。已安装OpenCV4.13/NumPy直接分区原布局，不安装依赖、不拉伸图例；一件源图分区＋共用cell-edge测量后，独立前景5/5、背景排除4/4通过，核对点未作为分区种子。红/绿证据为 `diagnostics/head-east-source-coverage-{red,green}.json`；雕像mask/geometry在 `standard-d6-1-head-source-mask-v1/`，这件之后始终缓存复用、未重跑已绿门。

新增三条共用离线入口：

- `scripts/support/official-premade-source-masks-v1.py`：已审搜索窗口＋绘图色族初始化GrabCut；只生成源图局部mask。`--instances`限定受影响ID；可接受显式前景/背景像素笔划。颜色仅用于图像分区，不给Size/关键词/高度。保持所有碎片和孔洞，不膨胀、合并或删小件。灰色庙台还没有已审色族，明确拒绝而非回填框。
- `scripts/support/official-premade-source-mask-geometry-v1.mjs`：复用原200格cell-edge轮廓测量与逐轴英寸变换；`--reuse`直接携带同源/同尺寸的已存几何，`--windows`核对预期ID。已存件不重新测量，重复ID拒绝；入口的输出字段拼写故障已复现并仅修该字段后一次退出0。
- `scripts/support/official-premade-source-mask-ownership-v1.mjs`：读取完整几何＋明确的mask文件清单，逐原图像素检查不同实例所有权，输出机器报告和粉色重叠图。只报告，不自动相减、合并或认证地形分组。

源图分区轮次和停止点：首批29件出现单前景种子退化，四草丛及东侧短墙只剩1–5像素；增强源色前景种子后退化项恢复到746–2227像素，但西南墙又吸入背景植物。第三轮仅替换西北弯墙/西南墙的显式源像素笔划，复用其余28件；西南背景误纳入移除，西北弯墙仍仅460像素/5组件，主要有效部分456像素。**此循环三轮未完全收敛，不执行第四轮自动分区或宣布通过。** 两处笔划在 `content/official-premade-layout-authoring/standard-d6-1-asset-search-windows-v1.json`；它们是分区标注，不是正式地形边界。其余第三轮首图数据没有新尺寸/规则属性。

所有权入口一次执行退出0，但结论为 `overlapFree:false`：30mask、7对、4531重复像素。左右Wall2/Wall6分别1747/1302像素（约3.199/2.384平方寸）；四草丛对584/525/198/170像素；草丛与东侧Wall2另5像素。不能用脚本退出0包装为验收绿。机器结论/可看图分别在最新候选的 `ownership/source-ownership-audit.json` 与 `ownership/source-overlap-review.png`；完整源mask路径清单在 `diagnostics/source-mask-ownership-v3.json`，便于复用混合版本而不再提取30件。

### 历史停止点的差距（最新交付以上段为准）

1. **完整首图作者输入**：西北弯墙按原图审定完整轮廓；两墙接缝、四草丛对明确组件边界/允许的已约定组合。保留整体原轮廓，不能按数量配额选类或为了零交叠自动裁掉实际地形。八草丛A/B仍显式待确定，未伪造4/4识别。
2. **明确地形属性/分组合同**：官方逐件Size全表未找到，电子地形约定问题仍待用户答复。部件装配数量不自动等价运行时地形组数量；是否合并、Size/坡面/台面/孔洞的规则含义必须明确后再进入正式编译。原始图像孔洞不自动成为可通行/透视孔。
3. **正式电子地图交付**：同版author/compiler→冻结任务/军表底盘→实际Room动作/恢复/Replay→真实Web证据。先首图收口，再复用相同流程处理其余八官方布局；随后Lost Temple/Daybreak各一张及完整标准流程，返回T23/T27/复盘。十八经典图最后，官方属性未知时不假装规则已接。

本轮三新源脚本、首图标注数据和同一检查点更新；无新测试文件/全局门/构建、旧绿重跑、Provider调用或费用、子代理/K3、安装/网络/规则数据刷新/删除/提交/推送。全部生产句柄有实际终端退出；所有旧Room与候选证据保留。自动分区停止不等于暂停/完成总长任务；手工审定输入与属性合同是接下来的工作，非重启旧房。

## 历史：组件轮廓与贴图匹配候选

新增 `scripts/support/official-premade-terrain-assets-v1.mjs`：逐一按已看过的官方图例关联14类独立顶视图及其soft mask，合成透明素材、提取真实alpha轮廓。复用cell-edge算法，200×200中心采样、零简化，保留小分支及孔洞。一次生产退出0，14/14生成且采样面积守恒；每类一个连通组件，碎片和庙台各有一个图像孔洞。这里只证明采样轮廓，不宣称原像素完全相等，也不自动把图像孔洞当可穿透视线。

证据为 `build/ticket-24-official-premade-map-source-review-20261006-v1/terrain-key-assets/terrain-assets.json` 及同目录14张透明顶视图。它们没有地形Size、运行时规则权威或房间准入。

新增 `scripts/support/official-premade-layout-asset-pose-v1.mjs` 与 `content/official-premade-layout-authoring/standard-d6-1-asset-search-windows-v1.json`：30个从源图定位的搜索窗口只限定候选搜索，**不是碰撞盒**；实际候选轮廓由组件mask经位置/旋转/缩放及公共英寸标定映射。草丛A/B分别拟合，最后才比较装配清单，未使用数量配额选类。

首轮退出0且产出30候选，但实际叠图显示部分缩小/偏移，草丛A/B为7/1而不是4/4。具体西北墙故障已定位为稀疏单候选粗搜选错缩放。改为多盆地128点粗搜、512点精化后，只重跑改变的姿态生产一次，退出0；同墙缩放0.56→0.66，RGB RMS37.5074→30.4452，叠图对应改善。这是局部修复证据，**不是整张图通过**：第二版仍有右侧轮廓偏差，草丛A/B仍为6/2；继续保持全部候选待审。不要补数量、放宽形状误差或把脚本exit0当作地图通过。

最新待审叠图/数据：`build/ticket-24-official-premade-map-source-review-20261006-v1/standard-d6-1-asset-poses-v2/asset-footprint-overlay.png` 和 `asset-pose-proposals.json`；第一版原样保留。下一按源图确认具体组件身份及完整边界，再进入属性和正式编译；当前两轮未收敛，不再盲目重复同算法。镜像假设在西北对应的东南墙原生只读诊断中未改善（RMS45.8939→49.4461），不增加镜像语义。先前隔离JS仪器超时并重置工具内核，不是生产入口异常；随后读取已有终端产物，原T23宿主HTTP200，不重启对局、不重复产出。

进一步完整读取同一冻结PDF（一次`pdftotext`退出0）找到：印刷17/PDF19教学例明确雕像头Size1、草地Size2；印刷57/PDF59给出坡道Size1 MID GROUND及两端ACCESS POINTS。普通断墙在教学例为Size2，但尚不能据此认定六类Wall Set及全部雕塑的逐件值。草丛模型与GRASS关键词的映射也应明确记录依据。尚未找到14类逐件Size表；有关“缺官方数值时是否采用可编辑电子地形约定”的用户问题待答复。来源核查不覆盖冻结规则/任务包。

本段新增三源/数据文件，更新同一检查点及根任务/记忆；0新测试文件、0旧绿门重跑、0AI动作或付费生成、0子代理/K3/安装/删除/提交/推送。正式电子地图仍0/9，T23 33/36、T27 5/6不增加。

## 接下来三个地图交付（不是新编号 Slice）

1. **官方电子地形包。** 以十四类图例组件为可复用资产，审定轮廓/孔洞、位置、方向、台面及坡面，产出九个布局。装配数量只查漏/多，不用于强制分类；不确定项保持显式待审。颜色说明组件身份，不说明高度或通行规则。核实官方资料；若规则要求双方约定属性，存独立、可查看的电子地形约定及依据，不伪装成官方物件数值。
2. **同版正式接线与验收。** 通过已有 author/compiler/Room 路径接入，实际冻结部署卡、任务点和军表底盘参与检查。保留官方布局位置；任务点被不可通行物件覆盖时，按真实官方规则记录允许的地形移位及显示变化，不能悄悄改任务坐标。先 Standard1 的真实执行收口，再复用资产/流程处理其余八张。最终清单逐张记录兼容部署，不宣称任意部署全通。
3. **两张经典图及流程收口。** Lost Temple 与 Daybreak 各一张；共用同一来源→轮廓→规则→任务→实际执行流程，只更换地图资产和已审语义。将完整流程接成可重复入口及机器报告，随后进入 T23/T27 和复盘；十八张留到最后。

### 自动化标准流程和准出

来源版本/尺寸登记 → 已审地形组件或图像分区/实例标签 → 共用原像素边缘几何与转换核对 → 固定语义属性 → 源轮廓与显示共同变换 → 正式几何编译 → 同版检查 → Room真实动作/恢复/Replay → Web叠层图。像素推断仅在离线作者阶段，运行时 UI/Agent 都读同一冻结地形。

- **图与规则：** 同一坐标；可达边界清晰；分别检查漏覆盖、多覆盖和双向边界；允许的叠层明确表达，禁止冲突有报告；坡面/台面/墙体分开，不用通用圈框代替真实轮廓。
- **桌面规则：** 完整底盘边缘出界/碰撞/距离；地面、遮挡、草丛、高地、坡口按现有规则真实执行；保留消失/状态变化生命周期。可达区域审核严格，不精修不可达装饰。
- **任务和机会：** 真实冻结任务/部署、双方入口/必需得分区及军表相关通路；合理平衡而非严格镜像；大底盘限制报告，不要求所有底盘进入所有区域。官方预制布局和交替地形摆放推荐是不同入口，不能用推荐密度直接判官方原图无效。
- **运行证据：** 房间保存显示/地形/任务版本；至少实际移动、遮挡/攻击相关查询和任务控制查询，并保存恢复/Replay及网页边界对照。来源清单/配置绿不当作实际执行绿；旧同版绿复用，变动范围才执行一次相关门禁。

## 现有房间和浏览器缺口

T23 Daybreak宿主PID38407、原r0房间保留，未热替换地图或重新初始化。旧固定表对照也保留；官方新地图实际验证使用明确独立、冻结的新实验输入，不将旧结果改名。当前内置浏览器库存为空，替代自动浏览器方式尚待答复；源提取不受影响。后续网页步骤必须实际取得可操作的授权浏览器后执行，不能以静态原图替代。

本轮0新AI动作/付费生成、0新测试文件、0旧绿重跑、0子代理/K3/安装/删除/提交/推送。官方资料在线查询不触发规则源更新。

### Harness使用范围

`harnessLoopUsed: true`；`targetGames: StarCraft TMG`；`promptPackRoutes: unchanged`；`harnessToolsCalled: actual current-product cleanup enumerate/Apply, official marker/effective-size queries, shared complete ground-group sight; old frozen kernels retained`；`uiTraceEvidence: actual marker-control state plot inspected; no new Web screenshot`；`agentDecisionEvidence/memoryTraceEvidence/trainingTraceCandidates: none added`；`rollbackOrDemotionRules: old Rooms/frozen Rules unchanged; diagnostic profile cannot admit maps/Room/training; native high/ramp/mid/openings, Flying/full-map performance and actual Room/Replay remain unproved`；`userVisibleChecks: actual whole/split/gap applied controllers player2/player2/player1 and player1 supply0/0/2; all5 official marker coordinates unchanged; source2/9/formal0/9`。
