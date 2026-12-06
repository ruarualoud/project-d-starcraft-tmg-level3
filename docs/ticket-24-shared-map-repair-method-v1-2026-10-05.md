# T24 / S254-R8-16：20图共用修图方法

## 最新执行优先级：先恢复一图，不等20图精修

2026-10-05 用户允许不可达区域装饰轮廓不精确，但可达边界要清楚。首图仍必须完成真实地形、固定官方任务/部署、完整底盘和合法Room/SQLite恢复/Replay/Web；完整ART精度批准与这个限定可玩组合分列。当前输入、失败和三项剩余交付只维护在[快速准出检查点](ticket-24-playable-map-fast-pass-2026-10-05.md)。本节优先于下文历史“先20家族再产品”的排程，20图总目标不取消，也不由一图通过自动批准其它图。

共用轮廓新增显式 `cell_edges_v1`：保存的真实mask格中心追踪会自交/回退，沿格边追踪保持全部占用面积/孔洞；仅opt-in、epsilon必须0，旧默认和历史输入保持。当前具体bug一次红→一次绿，没有重跑旧图门。颜色分区/源分类冲突/实际格/任务可达仍独立检查；不保证任意mask都能变成一张合法单环。

## 当前结论与范围

最新跨图实证只读[唯一家族检查点顶部](ticket-24-native-tiled-platform-family-batch-2026-10-05.md)：同一作者/保存实际格/完整底盘/正式terrain Rules用于五图，原生高地整类双向边界首次在Antiga/Andromeda两图通过。Andromeda只修四整边资产输入、公共代码0改动；增量影响比较发现邻面入口也受影响，五口新地形Apply、三口输入全等旧证据分开保存。当前20行V4仅换Andromeda一行，19行保留；注册源/默认图库/旧Rooms未修改，完整ART0/20。逐图数据继续按家族队列补齐，不把一图通过当其它19图批准。

共同修法已覆盖源高高漏检、paired测量重引入负体、测量丢精度、细化预算错量纲和细高面/粗路径网格索引不齐。每个bug仅具体红→对应修复→一次验证；完整台面/道具轮廓是资产数据，不在公共代码内加地图名分支。家族结果、版本限定入口执行和整图分类/任务/产品准出分开计数，具体当前数只维护在上述检查点。

最新输入与具体实证读[20图原生家族审查／唯一Xel候选](ticket-24-native-art-corpus-families-v1-2026-10-05.md)顶部：Xel V6加入四整棕岩，真实完整底盘旧四误允许→四拒绝；22旧源/11旧格及入口不变。现有共用家族检查的跨类负例漏检红→绿修复，所有负类均建立mask。20图原生对照已看，完整ART批准仍0/20；局部修复不覆盖下述上一批编译证据，也不晋级图库/Room。

公共 covering/格归属修法在20份冻结源上均可生成隔离候选；**不是20图正式准出**。完整美术解释、当前任务/部署公平、真实Rules动作、签名Room/Replay/Web仍未全部完成。Ohana是局部实际底盘红绿试点，不再作为其它19图适用性的唯一证据。

[20图机器索引](../build/ticket-24-map-compiler-corpus-combined-v1/report.json)与[逐图矩阵](../build/ticket-24-map-compiler-corpus-combined-v1/matrix.md)引用三份保存报告，没有重跑已绿图：

| 批次 | 输入/结果 | 范围与耗时 |
| --- | --- | --- |
| 首轮公共策略 | 20图，14可编译、6原覆盖比合同拒绝 | 公共编译改动直接影响的源，22.867秒；Ohana引用V21.2保存格，不重跑旧核 |
| 边界预算精度候选 | 只处理原6失败图，5可编译、1轻掩体仍拒绝 | 同一选择公式，3.907秒；无手写地图名/顶点/任务洞 |
| 细passable合同修复 | 只处理Fighting Spirit，1可编译 | 保存具体合同红例后修现有seam，0.701秒；不重跑其它19图 |

最后选择20个候选均无实际矩形禁止正面积重叠；高地/access对照对象全等。**比较口径**：首轮14图和最后1图对照原冻结源编译；中间5图对照已细化输入的旧采样编译，证明新覆盖/格归属不再改其高地/access，不能冒称已与原注册Room全等。精度候选保留全部轮廓、地形身份和非精度字段，但改变栅格元数据及其版本绑定；实际面积可减少粗格外扩，不代表削小底盘。覆盖比上/下限、原ART容差、物理规则均未放宽。

## 统一流程与完成条件

| 阶段 | 共用实现／输入 | 完成条件与失败去向 |
| --- | --- | --- |
| 冻结输入 | 20图注册清单、明确源文件、原生ART、同规模官方任务 | 每行留存源路径/文件摘要/版本；旧房不热换；Grand缺卡单列 |
| ART解释 | 每图多类参考mask与排除区，原生像素坐标、保留洞/公共边/连接身份 | 全地形家族覆盖并审核原图；颜色cue只是提案，装饰框不能删除真水；普通低地允许隐式存在 |
| 精确格编译 | 正面积polygon∩cell；实际cell union；源冲突先分离，合法高地/草丛叠层单列 | 覆盖、禁止重叠、高地/入口差异矩阵明确；细轮廓用以下统一精度提案，不能改源偷过任务 |
| 同版任务/物理 | 共用底盘净空、唯一坡道、冻结任务/部署/公平、真实Rules见证 | 完整底盘与最近边缘距离；只要求正式规则必须可达处，不强求每种底盘进每个区域 |
| 产品准出 | 同一源/格/任务版本的合法Room→SQLite恢复→签名Replay→Web | 原生ART、源边界、实际规则格和真实棋子截图一致，地图才进默认可玩集合 |

源生成与验收共用算法，**不共用一个形状模板或一套颜色阈值**。颜色、光影与素材变化是各图输入；边界误差、遗漏/多覆盖、禁止重叠、物理通道与任务公平算法才是跨图固定部分。新增`native-art-terrain-family-authoring-v1.mjs`共用原生环/洞/连接身份→现有作者spec转换，输入语义仍需逐图审查；高地暗纹不能变成洞，连接叶瓣不能按模板切开。低地无显式多边形不是缺规则；cyan不是水域真值。ART阶段尚未完成跨20图完整参考mask，不以编译矩阵或源/参考构造相等替代。

## 已落地的公共算法

入口：`scripts/audit-ticket-24-map-compiler-corpus-v1.mjs`。参数可选择源JSON、已保存几何和地图子集；默认读取20图最新非候选冻结源，先输出输入清单，逐图失败不阻断其它图，保留进度。未编辑注册源或房间。

覆盖格使用1.5 `positive_area_polygon_cell_v1`，在格内裁外环减洞、正面积填格，避免“中心+四角全未命中”的细面漏覆盖；显式格归属保留整块inscribed高地，实体优先、再水/void，移除不可通行与草丛/cover的保守格外扩冲突。真正源分类冲突仍拒绝，格归属不能掩盖它。

只在粗格覆盖合同失败的地图提案细化。对每个非高地polygon计算真实英寸面积A、含洞边长P，取粗格对角线d=√2×0.25in，以 `(P*d + π*d²)/A > 0.75` 选择已有125milli精度。这是保守边界带**提案**，不是准出判定或连续几何定理；真正编译覆盖界限仍为covering[0.6,1.75]、inscribed[0.55,1.0]。只细化被选多边形，高地/入口不自动改。选入大片、复杂洞或精度资源合同失败则保留失败原因，不循环加精度到“通过”。历史CLI `--refine-thin-blockers` 名称保留，现在候选覆盖非高地polygon，不仅blockers。

Fighting Spirit的`ordinary_cover/outcrop_west_south`粗格比1.793拒绝；既有源合同还禁止它使用125精度，保存红例`passable-fine-contract-red.json`。现有源合同/声明及编译验证同步扩展：**草丛/轻掩体细化必须显式正面积覆盖策略**，输出1.6；无此类字段仍输出原1.0–1.5。同轮候选比降到1.397，22实际对象变化，85旧禁止矩形对→0；并没有改轻掩体规则为不可通行。

## 执行与增量验证

### 批量单位是地形家族，不是逐图新写代码

当前20图输入由[增量保存源选择清单](../build/ticket-24-shared-family-corpus-selection-v4/index.json)承载：相对上一V3只换Andromeda一行，其它19图原证据复用。Antiga首次双向审核只增加参考范围，不改变源。现有编译/三层渲染入口都接受地图子集，家族门接受任意原生inventory和保存source/geometry，真实底盘诊断接受任意保存地图。共用代码里不新增`if (slug===...)`；坐标、洞、公共边、语义、光影cue属于资产数据。

每个家族分四种状态：`未审`、`确认源问题`、`确认公共算法问题`、`限定范围通过`。先沿20行同类队列处理输入问题；公共算法问题只复现一个最小具体bug，在共用seam修一次，再选择有影响的输入。`限定范围通过`保留范围，不能当整图批准。批量准出要求仍是每图完整ART及同版物理/任务/产品链；没有所谓用一张图通过就自动通过其它19张。

**整类双向审核**：逐图声明确实完整的`completeSemanticClasses`，使用同一`reviewCompleteArtClassesV1`检查该类原生参考并集↔作者源并集↔保存实际格；同时记录漏覆盖、多覆盖及两个方向的边界最大距离。保持原容差；部分正例或源/参考构造相等不能宣布整类完成。原生图推翻参考时，修整个可见边沿/语义分类并留存裁图依据，再查源是否也需改变，不能按失败像素画洞或从源自动减参考。其它类未声明完整，始终显式未审。当前两工业图使用完全同一函数，不使用共用轮廓模板。

**查询影响范围**：部分源变化后，先比较每个未选入口的源access、完整linked高面、编译gate，以及以完整底盘半径扩展的搜索域内physical rows。任一变化则选入对应物理/Rules门；没有变化则保留原证据和版本，不重新执行、不换签名。区域ID未改不证明其查询未受邻面变化影响。正式任务/Room在最终选定源上单独准出，不由这种局部复用认证。

共用负例门必须建立**正例类别∪全部禁止类别**，不因为某类没有正例而跳过它。具体水域9像素的旧0/新9红绿已保存，`inspectedSemanticClasses`记录实际检查范围。归一化距离原已按两个图像轴缩放，不改容差。现有源覆盖和mask/边界算法不是语义识图器：同色暗砖、装饰光缘和水可能不同类，仍需独立原图审核；不会承诺一套HSV阈值自动修完20图。

新增共用 `semantic-map-native-endpoint-probe-v1.mjs` 在一张保存地图上一次准备冻结夹具与地形层，多个坐标复用；每图只传source/geometry，不重编译或建Room。返回完整底盘正式terrain/GapPlace结果，单个点位结论不能替代路径、合法部署或整图验收。当前32mm Marine夹具不自动证明其它底盘。

后续顺序：整片台面/公共岸界→岩体岩墙→植被掩体→入口/高差；同家族跨20图共享方法，完成独立完整ART输入后才跑受影响的最终任务和合法Room链。未分类石台不能为了方便检测当作岩障碍，也不能凭空补坡口。

作者测量、实格编译、ART渲染、物理检查分为可恢复步骤。`--measurements-file`沿用同版本ART测量，整个V4作者输出相等已证明；源版本若仅改连接，可明确从保留测量用公共builder派生，不重新分类或篡改旧测量版本。显式入口的崖线提示来自真实path/ring交点，保持已有centre分支与path本身。岸界提案共享主体/洞/负类参数，不把资产颜色cue内置成地图模板。

### 部分家族、连通面与混合精度的共同合同

- **部分替换**：inventory的`sourceRegionIdsReplaced`明确选父版本对象；作者检查ID/类别、退休其关联孩子、保留其它对象。没有该字段时沿用显式整类替换；`--accesses-only`只换入口且不重测。新道具的负体轮廓先从同批proposed对象读取，再回退未修改父对象；旧轮廓不能切新版本台面。
- **连通身份**：经原图审核的同一高度铺装可用一完整外环/洞保存；真实墙/void分隔的面保持分别身份。是否同高度、如何桌面抽象必须在inventory解释，不能按离得近自动合并，也不能把暗纹自动掏成洞。局部桥或颈道仍做完整底盘检验，连通身份不是通行证明。
- **精度传递**：hand→measured转换保留显式125精度，测量快照不重写；精度变化是元数据而非重描源。对应红绿比较整测量快照和所有源对象，仅预期字段允许差异。
- **同面积采样预算**：公共编译按`(250/resolution)^2`缩放采样点预算，防止125密度4倍误当4倍物理面积。默认250、最终4000矩形上限、源面积覆盖合同、Rules和ART容差不变，不循环扩大空间/容差。
- **查询网格索引**：诊断索引按实际整数查询中心落在保存矩形并集内建key，不用细矩形原点除粗步长得到永远查不到的分数key。粗250源/250查询的中心集合不变；受影响输入按保存高面125元数据选择，不靠地图名。当前20行只读选择识别Daybreak/Ohana，0编译/门禁重跑。当前Ohana同版本受影响通行检查仍待做；旧版本Room绿不能移作该版本证明。
- **增量证据**：只替换故障一行，保存其新实现与原8行实现血缘，随后对新源首次执行实际地形Rules。已过Metal/Shak及Daybreak8条诊断原样复用，不为了整齐重跑。

上述共同交付的实际输入、红绿和当前文件只维护在[家族检查点](ticket-24-native-tiled-platform-family-batch-2026-10-05.md)。未来修图成本主要落在逐图语义标注；源生成、保存格、检查与渲染复用现有实现，批量化不能省略真实美术分类。

**采样后的入口合同**：原生环内的终点未必仍在测量轮廓内，尤其贴凹边。先读取保存测量比较终点/交点与原生像素；若确为入口数据问题，只把端点落到审核过的台面内，不放宽rim接触或坐标合同。明确证明主体/公共负界/ART测量输入没变时，可从原快照经同一公共builder恢复，只改入口；测量快照原样保留。Andromeda的七体恢复证明了这个流程，详情只在检查点维护。

**分层失败处理**：参考深漏mask分为源缺（红）与源有但实际格缺（黄），再对照原生墙脸/台面，不按源自动减参考。像素交叠0不能否定连续源交叉；Rules通过不能覆盖ART失败；有界格无路线也不直接断言连续不可达。该分类方法对所有地图相同，修的是输入类别或真实共同算法bug，不生成逐图特殊门禁。

已编译的source/geometry通过 `saved-semantic-map-input-v1.mjs` 按既有verifier检查同一身份，clearance/Rules两阶段都直接读取它。以下命令已在Xel V5执行通过一次；后续只换真正改变的输入，不重跑本例：

```sh
node scripts/audit-ticket-24-semantic-ramp-clearance-v1.mjs --map=xelnaga-caverns --saved-binding=build/ticket-24-xelnaga-native-access-source-v1/layer-b-binding.json --saved-geometry=build/ticket-24-xelnaga-native-access-source-v1/compiled-geometry.json --base-diameter-milli=1260 --output-dir=build/ticket-24-xelnaga-native-access-clearance-v1
node scripts/verify-ticket-24-semantic-ramp-rules-v1.mjs --clearance-report=build/ticket-24-xelnaga-native-access-clearance-v1/ramp-clearance-report.json --source-root=/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3 --map=xelnaga-caverns --printed-marine-speed --output-dir=build/ticket-24-xelnaga-native-access-rules-v1
```

参数无地图专属算法；地形变化才重新测量/编译对应源，入口变化只复用未改的面测量。物理5/5不自动晋级ART或任务；官方源目录通过显式参数读取，工作树缺文件不是下载新规则的理由。20图下一按台面/岸界/植被/岩墙/通道整类输入处理，逐图实际边界是数据，不新增逐图验收器。

首轮报告已保存，输入与公共算法没有变化时直接读索引。新图或改变公共覆盖算法才运行20图差异诊断；单图轮廓变化只选择该图及受影响任务/物理门。示例仅供新输入使用，不作为现在重跑命令：

```sh
node scripts/audit-ticket-24-map-compiler-corpus-v1.mjs --slugs=<changed-slugs> --output-dir=build/<new-evidence-directory>
node scripts/audit-ticket-24-map-compiler-corpus-v1.mjs --slugs=<coverage-failed-slugs> --refine-thin-blockers --output-dir=build/<new-precision-evidence-directory>
```

当前Ohana输入由[恢复节](ticket-24-slice-254r8-16-ohana-simple-ring-and-room-resume-2026-10-04.md)唯一维护。**下一步先批量补ART差异清单，再按公共类别修源；最终同版任务/物理→Room/Web**。已绿编译候选保留，没有完整源审核的图不晋级。不再围绕Ohana不断扩充孤立点位探针；源问题按整片地形家族修。三轮未收敛停止同一局部猜测，记录明确失败与下一不同诊断；Only Critical/High阻塞，Medium精度halo追踪。

## 变更与观察记录

本轮新增公共诊断入口，修改源合同/声明与现有编译器的细passable可选合同；无Prompt/Skill、游戏攻击原子、注册源或旧Room改动。相关门只执行上述三批及具体合同红例；其它已绿对战/全量门未重跑。报告合并只读保存产物，不是第四次全量执行。

`harnessLoopUsed=true; targetGames=[starcraft-tmg]; promptPackRoutes=[]; harnessToolsCalled=[source factory, public semantic compiler/verifier, exact actual-cell differential]; uiTraceEvidence=V21 native/source/actual diagnostic crops (not Web); agentDecisionEvidence=null; memoryTraceEvidence=null; trainingTraceCandidates=[]; rollbackOrDemotionRules=source/art/tasks/physical/Room inconsistency prevents promotion; userVisibleChecks=20-map matrix and native witness images; eligibleForTraining=false`。

0 Provider/token/人民币、0生图、0新Room、0代理/K3/网络/安装/源刷新；所有进程结束。T24本片开放、余片未冻结；T23 33/36余3、T27 5/6余1；三条完整链0/3。未闭合混合历史工作不假作原子提交。
