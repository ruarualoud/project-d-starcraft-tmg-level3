# T24 / S254-R8-16：Ohana 岸线适配，4/5 候选与单环阻塞

## 当前结果与恢复入口

**最近可编译候选为 V6.1.0，冻结五部署几何 4/5；最新 V7.0.0 尚未通过编译。两者均未推广到图库、未创建正式 Room。** 本轮三个候选检查未收敛，停止继续同一调图循环；下一步针对已发现的源多边形自交做独立、短反馈修复，不做第四轮盲目改图或放宽面积阈值。

V6.1.0 原始输出目录：`build/ticket-24-ohana-v6-shore-adaptation-v2`。

- [五卡几何报告](../build/ticket-24-ohana-v6-shore-adaptation-v2/task-area-admission-report.json)：hash `78c277773b0af0fe6a4110cfbe0c6558f046c7840a05be556db5ee12ba4dc996`，binding `d7e250f1cbf97947f693de57466f72bbf3773a33ff80fa22e009be8447b16cc5`。FRONTIER、AGRIA VALLEY、ABANDONED CAMP、DIRT SIDE 通过；CHAR PLAINS 的 P2 北侧入口仍与主路不连通。25 mission/deployment 行是元数据，不是25场对局。
- [坡口提案报告](../build/ticket-24-ohana-v6-shore-adaptation-v2/ramp-clearance-report.json)：hash `73b9a6f23564094a646fbebb8e1d7f390c78a6acdc92a13d48abc9f8285254ed`，9/9 有32mm完整底盘候选路线。五卡正式几何工厂使用同源路线执行官方单 Marine 坡道准入；它不是本轮整队签名 Room 证据。
- [源—美术叠图](../build/ticket-24-ohana-v6-shore-adaptation-v2/source-art-rules-overlay.png)：蓝水、黄高地、绿植被、灰石墙、青坡道。已目视检查；仅说明候选边界可审阅，不是逐边正式美术验收或真实 Web 截图。

最新 V7 目录：`build/ticket-24-ohana-v7-shore-adaptation-v1`。独立新图[display-v4候选](../assets/client/battlefield/maps/starcraft-2/ohana-display-v4-candidate.png)补上真实北侧低地入口，[源叠图](../build/ticket-24-ohana-v7-shore-adaptation-v1/source-art-rules-overlay.png)亦保留。binding `cabc58cb7369486b4960361811e07f90a5c733eee588fd770d4a6144f362668f`，art SHA `f2a38dc01cca5a71c08190e46ee86892da30b8697d9edaec38e822e20d05eda6`，class separation 无重叠；[编译拒绝报告](../build/ticket-24-ohana-v7-shore-adaptation-v1/ramp-clearance-report.json) hash `4ff5777eb27c19e5effe05b488e1b72fa4d0e7f2e521390550e10650c98744c5`，错误 `SEMANTIC_RULES_CELL_COVERAGE_OUT_OF_BOUNDS:plateau_tr:1.017`。未得到覆盖层/坡道准入，也未运行 V7 五卡矩阵；不能称5/5。

旧 V5 的 ABANDONED CAMP r23/6-Marine 整队过坡/同房恢复证据仍按[原检查点](ticket-24-slice-254r8-16-ohana-signed-room-recovery-2026-10-03.md)恢复。它不被热换为新美术/源，也不能替代 V6/V7 Room 验收。恢复材料0600/ignored，读取时仍不得公开私密内容。

## 已定位的真实原因

1. 当前 V5 / FRONTIER 的 P2 左右官方进场段各为0个32mm整底盘落点；原美术确实是海水。诊断[报告](../build/ticket-24-ohana-v5-frontier-entry-diagnostic-v1/target-diagnostic.json) hash `6489013a4d2cbf27c69d8ddaac1e66c9487569c7faf1b3fe97e1d47fe9e0279d`，[P2入口叠图](../build/ticket-24-ohana-v5-frontier-entry-diagnostic-v1/target-geometry-overlay-player2.png)。西南固定任务点附近66个合法局部中心与主路隔离。问题不是 LLM 选错坐标，也不是控制距离被误读。
2. 第一张改图形成西/东低地海滩入口和西南连接主路的海滩。由实际新图重新测水域，不按任务点雕圆形孔；底部高台可见面积变小，必须重描，不能继承旧 footprint。新水分类还发现蓝色平台装饰误命中；按目视组件排除装饰。原四个沿海高台轮廓伸进新水域，已回收到实际内缘。16个实际水域组件采用已有125milli细栅格，不降低覆盖阈值。
3. V6.1 的 CHAR PLAINS P1 已有153个西南可达中心、全部目标通过；P2 仅2个孤立北侧落点，仍无法走进主路。[新源诊断](../build/ticket-24-ohana-v6-char-north-entry-diagnostic-v1/target-diagnostic.json) hash `98c3d23e060277534c5d7c34edaebb5a9b0164e4d55d88c3a34971bc56859c62`。因此第二张改图补真实北低地入口，保持官方边段/坐标不变。
4. V7 被覆盖面积门拒绝后，检查 `plateau_tr` 外环，**V5 父源和 V7 均有同一组非邻接边自交**：边4 `[[713,878],[738,860]]` 与边11 `[[740,864],[710,858]]` 严格交叉。这是可重复的源事实；尚未证明它是1.017的唯一原因。多边形面积和内部判定的语义必须先修一致，不能把1.7%差异当可放行的浮点噪声。当前源归一化检查外环面积及孔，却未对外环所有非邻接边提供简单环前置门。

## 本轮具体交付与验证边界

- `scripts/diagnose-ticket-24-ohana-char-plains-target-v1.mjs`：已有工具增加指定冻结 Skirmish 部署/目标、准确入口和五卡规划上下文；源读取仍绑定原报告。新增尺寸检查初次误比较显示参考元数据，修为仅比较 width/height；修后FRONTIER诊断一次通过。新V6 CHAR输入仅运行一次，没有重复旧V3 CHAR图查询。
- `scripts/render-ticket-24-ohana-task-diagnostic-v1.mjs`：选择双方视角、绘制官方入口段、标记入口无见证及当前部署/目标。渲染读保存诊断，不重跑图算法。
- `scripts/support/ticket-24-slice-254r8-4-map-authoring-v1.mjs`：沿用既有离线作者流程，新增受限`--spec-file/--output-dir/--candidate-export`、测量全组件选项、候选art SHA一致性，以及按源保留125milli字段和明确作者时间。旧默认保持；新候选输出只写build，未使用旧`--write-content`覆盖历史源。
- 新独立作者输入 `scripts/support/r8-4-map-specs/ohana-shore-candidate-v6.mjs` 与 `ohana-shore-candidate-v7.mjs`：所有五卡共同规划，美术实改、海水离线重测、可见高台回退/重描，官方部署/任务坐标、底盘/碰撞/坡道宽度不变。
- `scripts/audit-ticket-24-semantic-ramp-clearance-v1.mjs`：允许明确build内的静态生成候选，要求seed与所选地图相同；未改生产 Rules 或准出为绿色的条件。
- 两张1254×1254 PNG：`ohana-display-v3-candidate.png` SHA `3042d642a4fd7b6b6080e520fe8a119527eaf01e74786fd7708d02b8f8fbc19f`；`ohana-display-v4-candidate.png` SHA见上。均为内置imagegen结果，原图保留、非替换。两轮均有纹理重绘，因此没有像素级不变承诺。图像提示全文见本报告末尾。

三个候选检查分别为：V6.0 编译拒绝小水域粗采样（1.8），同时源类分离暴露旧轮廓/装饰误判；V6.1 修源后无重叠、9/9候选/五卡4/5；V7 北岸新图无重叠，但高台编译1.017拒绝。按三轮收敛约束停止调图循环。已过V5/FS Room、重启取证、季度合同、全量测试/构建均未重跑；没有新测试文件。

本轮未改变生产规则/Agent Prompt/Skill/军表/在途Room。无新Room、签名Apply或真实Web。本轮BYOK Provider调用0、已计费token0/¥0；两次内置imagegen不属于该Provider账本，其价格未由工具给出，不能声称生图免费。没有安装、联网刷新官方数据、子代理/K3、提交/推送。相关诊断/作者命令均已正常结束或退出失败，没有后台对局正在运行。

## 下一步：每步一个交付物

1. **简单环前置检查与当前TR修源**：在现有离线来源审核/作者入口用保存自交源复现具体bug，明确新候选所有外环/孔的非邻接交叉检查、有效几何输出与失败位置；保留旧源/Room不热改。按实际新图的东北岩舌/高台连接重描简单边界，处理自交而非降低面积阈值。交付简单环审核及一个可编译候选；不再重启同一盲目三轮美术循环。
2. **同源准入**：该候选仅一次对应坡口/五卡门，5/5才称该版几何全卡可用；若失败给真实入口/底盘/目标原因。交付固定来源的准入报告，与V6的4/5、旧V5的2/5分列。
3. **真实产品与美术准出**：至少补新侧岸入口的真实合法单位部署/移动→Preview/Apply/Replay/Web；明确仅单底盘还是整队/其它坡口覆盖。逐段审阅高台、植被和水岸与新图，合格后才静态产出新内容、准出图库。交付真实签名Room/截图，不用图查询代替。
4. **其余图与下游**：同流程其余图；五Grand仍缺冻结同规模官方任务来源，源未刷新。最终Standard地图后继续同军表2000有/无赛前计划终局A/B、T27从头/成表计划稳定性，最后复盘。保留原A/E房，费用分账，不重发歧义付费请求。

计数：T24/S254-R8-16开放；历史53/75、FS当前5/75、Ohana旧V5 2/5与本轮V6 4/5隔离版本独立；最新V7未编译。T23 **33/36**，余S248/249/250；T27 **5/6**，余S272。三链**0/3**；后续地图Slice精确数量未冻结。

Harness：`harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[]`；`harnessToolsCalled=[frozen-source loader, exact semantic source compiler, production spatial audit diagnostic, offline authoring, imagegen, source separation inspection, semantic ramp candidate finder, official geometry/ramp admission factory]`；`uiTraceEvidence=offline source/art/entry PNGs only, no real Web`；`agentDecisionEvidence=null`；`memoryTraceEvidence=this checkpoint plus root TASKS/PROJECT_MEMORY`；`trainingTraceCandidates=[]`；`trainingTruth=false`；`rollbackOrDemotionRules=failed source/compiler/task keeps candidate isolated; old Rooms remain frozen`；`userVisibleChecks=actual connected coast candidates, four exact-card successes, remaining north-entry failure and inherited self-crossing shown explicitly`。

## 图像提示与工具

使用内置imagegen，两个目标文件如上，均以已目视检查的上一版本地图为编辑输入；未使用CLI/API自建生图脚本。

第一轮（display-v2→display-v3-candidate）提示：

> Use case: precise-object-edit. Asset: square, strictly top-down StarCraft 2 Ohana tabletop battlefield texture. Image 1 is the EDIT TARGET, not a loose style reference. Preserve its entire framing, orientation, plateau positions, nine ramps, central walled grove, lighting, texture scale, and original RTS map identity. NO units, markers, lines, text, circles, grids, UI, borders or labels. Make only these three coherent coastal ground adaptations for tabletop use. Coordinates below are fractions of the original 1254x1254 image, with origin at TOP LEFT: (1) Western entry: at y=0.50, extend the existing low dirt road at x=0.10,y=0.50 horizontally through the water to the LEFT image boundary x=0.00. A natural tan sandy peninsula approximately 0.11 image-height wide, tapering only beyond y=0.445 to 0.555. Keep the adjacent west-middle and southwest raised platforms entirely raised. (2) Eastern entry: at y=0.51, extend the existing LOW sandy road at x=0.90,y=0.51 to the RIGHT image boundary x=1.00 with a matching natural sandy peninsula, approximately 0.11 image-height wide. It must connect to the existing low courtyard road below the east-middle high plateau, not to the top of that plateau. (3) Southwestern task access: replace the disconnected turquoise shallows/rock islands centred at x=0.167,y=0.833 with a broad continuous LOW tan coastal beach. The beach should stretch approximately x=0.06 to 0.28, y=0.78 to 0.91, continue toward x=0.35,y=0.79, and join the existing main low sandy road at x=0.36,y=0.77. Provide a visible continuous broad path around the southern rim of the southwest plateau, above the northwestern rim of the bottom-centre plateau. At the narrow junction widen the LOW road smoothly to at least 0.06 image width by minimally retreating the bottom-centre cliff's northwestern corner if necessary; keep the plateau body/grass/remaining cliff intact. These are connected coastal extensions, not isolated circular islands or hexagonal/rectangular patches. Retain blue sea outside these three local regions. Change only the described coastal regions and the smallest required junction rim; absolutely do not redesign the rest of the map. Match the original fine 2.5D isometric-texture rendered directly overhead, original sand palette and rocky shore transitions. Output one complete square map at high detail.

第二轮（display-v3-candidate→display-v4-candidate）提示：

> Use case: precise-object-edit. Image1 is the EDIT TARGET. Keep this exact square top-down Ohana map. SINGLE localized correction: make a wide LOW sand/dirt entrance continuous from the NORTH image edge to the existing central low-ground road immediately WEST of the top-right raised plateau. Coordinates are fractions of the square canvas, origin top-left. Replace the tiny turquoise inlet at x=0.47..0.525,y=0.00..0.03 and the adjacent coastal ground strip at x=0.50..0.555,y=0.00..0.085 with one natural sandy LOW apron connected to the road at x=0.50,y=0.14. The north-edge apron should be 0.09 image-width wide (approximately x=0.48..0.57), and the connecting low road west of the top-right plateau should be at least 0.065 image-width wide. It must have no detached islands, blocking rocks or cliff pinch in the walking surface. Keep the top-right plateau HIGH; if absolutely needed retreat ONLY its extreme northwestern cliff tip a tiny amount so the low road has real width. This is a low coastal entrance, not a ramp onto the raised platform. Preserve the other three newly added west/east/southwest coastal routes exactly. Preserve all nine existing ramps, all plateau bodies, centre grove, vegetation, terrain textures, frame, lighting and proportions elsewhere. No units, no markers, no labels, no graphic annotations, no grid. Keep the rest of the image unchanged; output the entire square map.
