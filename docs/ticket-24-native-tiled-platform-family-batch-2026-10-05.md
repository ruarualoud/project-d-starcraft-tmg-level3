# T24 / S254-R8-16：跨图整台面家族与公共边修复

## 当前恢复：先让一张 Standard 地图回到对局

用户最新优先级、唯一Daybreak6.0.6输入、共用轮廓bug红绿、实际边界、正式任务失败及剩余三项交付，只读[首图快速准出检查点](ticket-24-playable-map-fast-pass-2026-10-05.md)。不可达装饰精度不挡这场实验，可达边界/真实地形/官方任务/Room仍须通过。新候选物理9/9，但GAUNTLET点4压熔岩、TYPHOON进场不通，尚未创建Room；先做双层朝向/任务适配→合法Room/恢复/Replay→Web，不等十九图精修。以下五图V5/20行V4与旧绿保留历史范围，未替换为新候选。所有句柄terminal，0付费；T23余3、T27余1、T24余Slice未冻结，三完整链0/3、完整图0/20。

## 历史：两图整类双向边界通过；五图共用方法，完整ART仍0/20

唯一当前五图输入：[V5 index.json](../build/ticket-24-native-tiled-platform-current-source-selection-v5/index.json)。20图共用清单：[V4 index.json](../build/ticket-24-shared-family-corpus-selection-v4/index.json)，只换Andromeda源/实际格一行，其余19行完全保留、没有重新编译/验证。Antiga只是增加首次整类双向参考审核，不换源。公共生产代码改动0；本轮新增五个原生参考/候选资产输入文件，无新测试。

### 当前限定结果

| 地图／范围 | 源、实际规则格对原生参考 | 正式地形执行与剩余 |
| --- | --- | --- |
| Antiga：全部9片高台 | 双向边界最大5.208/9.900，超原16容差漏/多覆盖均0 | 保留原13/14路线和13条Apply；southeast-west入口、其它家族、任务/Room仍开放 |
| Andromeda：全部7片高台 | 双向边界最大13.358/15.286，超原16容差漏/多覆盖均0；277391实际矩形跨区对，禁止正面积交叠0 | 新版本五个受影响入口路线及冻结Marine4in地形Apply5/5；另三口相关输入全等，保留旧版证据，不改成新版本执行回执 |

Andromeda当前5.2.0：源 `build/ticket-24-andromeda-native-four-rim-source-v5/layer-b-binding.json`，实际格同目录 `compiled-geometry.json`；binding **`d3653d6b16e65c131fe04be5684a0452f060bceadd76ad0ce51de3bb1db40d43`**，actual **`117d59c2d8409ea07528a5a4a4bdcdcc20b09b2415f6c81a940cccb7607f7b9c`**，15实际区域/799矩形/8入口。仅四整片内侧台沿及四派生崖线改变；23源对象、11实际对象与5.1.1逐项相等，八入口数据均相等。旧版和失败产物原样保留，未注册/更新图库/热换Room。

### 通用修法的跨图证据与增量选择

1. 原生10px网格裁图证明旧SW/SE/east-pod参考包含外墙脸，不按失败像素挖洞、不按源负体自动缩参考。V4三整边参考在旧保存源/格的聚焦漏检查中通过，但首次**整类双向**检查仍发现east-pod旧源多包110深像素、最大19.501；另NE参考伸入虚空，最大18.880。这说明正例漏覆盖绿不能代替多覆盖/双向边界。两个表示、原16容差都保留。
2. 原生NE网格见证明确虚空尖端，参考V5修其整凹边；公共部分家族作者只替换SW/SE/east-pod/NE四体与关联孩子，不改算法。新保存源/实际格首次整类双向审核通过；Antiga用**同一**`reviewCompleteArtClassesV1`首次核对九体也通过，不重跑其编译/入口已绿门。参考曾看过旧源，`sourceBlind=false`；这不是独立盲审或完整ART批准。
3. 先跑四受影响入口。随后比较旧四其它入口的源access、完整高面、gate及**底盘半径扩展搜索域**内所有physical rows：NW两口、south-pod完全相等；west-pod虽本身未改，域内十段SW崖边改变。因此只追加west-pod一次路线/Rules。不能按父区域ID相等就认定查询未受影响；也不重跑另外三口。

保存报告：[Andromeda当前双向/源格差异/精确交叠](../build/ticket-24-andromeda-native-complete-high-review-v5/report.json)、[Antiga整类双向](../build/ticket-24-antiga-native-complete-high-review-v3/report.json)、[四其它入口影响选择](../build/ticket-24-andromeda-native-four-rim-unaffected-impact-v5/report.json)。新四口的clearance/Rules在`build/ticket-24-andromeda-native-four-rim-{clearance,rules}-v5/`；追加一口在`native-adjacent-rim-{clearance,rules}-v5/`。原生裁图：[grid目录](../build/ticket-24-industrial-native-wall-top-review-v1)；已查看[Andromeda原尺寸实际差异图](../build/ticket-24-andromeda-native-complete-high-review-v5/standable_high_ground-compiled-boundary-difference.png)及[Antiga图](../build/ticket-24-antiga-native-complete-high-review-v3/standable_high_ground-compiled-boundary-difference.png)。这些是ART诊断图，不是Web截图。

五图仍37高面＋Daybreak1道具。旧54个不同入口的版本限定Apply保留；当前各自选定版本的新鲜Apply合计51，另3条输入全等旧证据分列，**不是58个新入口**。整类双向高地比对2图，不等于全地形/20图准出。下一步按[20图家族队列](ticket-24-native-art-corpus-families-v1-2026-10-05.md#20图批量家族分流)补完整台面/岸界/岩墙/植被/真实入口参考，然后仅变化源做完整底盘及冻结任务公平，最后同版合法Room→SQLite→Replay→Web。方法唯一在[共用流程](ticket-24-shared-map-repair-method-v1-2026-10-05.md)。Antiga未证入口、Ohana细高面受影响门、Grand冻结缺卡保持明示。

所有句柄terminal；0Provider/token/¥/生图/新Room/代理/K3/网络/安装/源刷新/提交；无删除。聚合清单草稿的未定义变量仅影响索引写出，使用已保存五图索引继续完成20行汇总，未重跑任何测量/编译/Rules。T24本片开放、余Slice未冻结，T23 **33/36余3**，T27 **5/6余1**，三完整链 **0/3**、完整ART **0/20**。

`harnessLoopUsed=true; targetGames=[starcraft-tmg]; harnessToolsCalled=[native partial author, saved public compiler, complete-class bidirectional review, exact cell overlap, local query-input impact selection, terrain Rules Apply]; uiTraceEvidence=native grid and class-difference images (not Web); agentDecisionEvidence=null; memoryTraceEvidence=null; trainingTraceCandidates=[]; eligibleForTraining=false; rollbackOrDemotionRules=incomplete ART/tasks/Room prevents gallery promotion`。

## 历史：五图37高面／54入口地形Apply；工业台面两图共用方法

唯一五图选择：[V4 index.json](../build/ticket-24-native-tiled-platform-current-source-selection-v4/index.json)。当前20行输入：[V3 index.json](../build/ticket-24-shared-family-corpus-selection-v3/index.json)，相对上一选择只换Antiga/Andromeda两行，其它18行逐行保留，未重编译或验证。此前Daybreak9、Metalopolis16、Shakuras8入口证据原样复用；本批新增21条，合计54条限定terrain Apply。37个高面＋此前Daybreak1个道具，不代表整图全类覆盖。

### 本批输入与结果（公共生产代码改动0）

| 图 | 源与实际格（路径在`build/ticket-24-`下） | 完整台面／保留无关源 | 源／实际格禁止冲突 | 完整32mm路线／冻结4in terrain Apply | 当前未通过 |
| --- | --- | ---: | ---: | ---: | --- |
| Antiga Shipyard | `industrial-native-family-source-v2/antiga-shipyard/layer-b-binding.json` / `industrial-native-family-compile-v2/antiga-shipyard-compiled-geometry.json` | 9／13 | 0／0 | 13/14／13/13 | 西侧southeast入口无有界格路线；全ART/任务/Room |
| Andromeda | `industrial-native-family-source-v3/andromeda/layer-b-binding.json` / `industrial-native-family-compile-v3/andromeda-compiled-geometry.json` | 7／8 | 0／0 | 8/8／8/8 | 源/实际家族参考门拒绝：263/599深漏像素；全ART/任务/Room |

Antiga5.1.0 binding **`019c48e3b6468f80be90a357892c33c0cb3c7174e0cf24d64b637cf90fb94dec`**，actual **`f947a9656cda54cfdcba8f6c23c747be4a9b28929d29d66137bfe295694ef337`**，22实际region/598矩形/14入口。Andromeda5.1.1 binding **`43d3d0cb9a8b7fe044efbd2e35c8963d8ad3b94f92841985debd4c5180c37299`**，actual **`7b05b831e7fd1326c9babf10170855dcec1a99c19b96a847d5b11c12dfc79a5b`**，15实际region/812矩形/8入口。实际162374/287023跨region矩形对禁止正面积重叠均0。

完整9/7台面原生输入在`native-industrial-deck-families-v1/v2.mjs`及地图包装文件。Andromeda四角台面各含其连接叶瓣，west/east/south pods保留独立；普通中央铺装不再当high，旧`central_temple`及其两个入口退役，四石道具/四void保留。Antiga九整面包含dark grate/同层pendant，而非按砖色掏洞。均明确桌面高度解释，精确自然坡道美术和其它家族未批准。

### 保存失败→因果定位→仅改变输入

1. 旧源/旧格完整家族门两图均拒绝，见[Antiga旧红](../build/ticket-24-industrial-native-family-red-v1/antiga-shipyard/report.json)、[Andromeda旧红](../build/ticket-24-industrial-native-family-red-v1/andromeda/report.json)。Andromeda普通中央负例误high为625像素。未重跑这两个旧命令。
2. V1新源Antiga1、Andromeda8个真实源交界冲突；[原生相交mask/crops](../build/ticket-24-industrial-common-boundary-diagnostic-v1/report.json)显示外墙/void面，不删负体。两图V2均用既有paired author、padding3/clean0/epsilon0；Antiga的交叉是连续几何细小冲突，像素交叠0不能推翻公开源分离。没有新增地图名分支、放宽Rules/尺寸/容差。
3. AndromedaV2保存七体测量后，作者拒绝`native_access_west_pod_east`无rim接触。[保存测量诊断](../build/ticket-24-industrial-common-boundary-diagnostic-v1/andromeda-west-pod-access-diagnosis.json)：原生环两端outside/inside、交点1；测量环两端outside/outside、交点0。坐标约定正确，是采样后终点在边缘外。V3仅把高端297,525→270,525放到可见台面内，七体输入/保存测量完全复用，公共builder→source factory/separation→compiler一次成功，不重测、不绕接触检查。入口仍是桌面提案，不自动称自然楼梯。
4. Antiga[新family门](../build/ticket-24-industrial-native-family-coverage-v2/antiga-shipyard/report.json)9体深漏/三负误覆盖0。Andromeda[新family门](../build/ticket-24-industrial-native-family-coverage-v3/andromeda/report.json)如实exit1：SW源239/actual490、SE源0/actual49、east pod源24/actual60，其它四体0；三个中央/void负例均0。**不因为物理8/8而覆盖ART失败，也不自动从源负区扣参考求绿。**
5. [Andromeda缺失原生裁图](../build/ticket-24-industrial-native-family-missing-review-v3/report.json)已看，红=参考深区源缺、黄=源有但inscribed实格缺，集中外墙脸/台面边沿。源263深缺均不在保留void内部；需要独立校准完整墙脸/台面参考及保守内缩影响，不能推成263个漏规则或改容差。本轮停在明确分类诊断，不做第四次盲调顶点/padding。

[Antiga13 terrain Apply](../build/ticket-24-industrial-native-family-rules-v2/antiga-shipyard/rules-witness-report.json)与[Andromeda8 terrain Apply](../build/ticket-24-industrial-native-family-rules-v3/andromeda/rules-witness-report.json)均为现有正式terrain kernel/executor，冻结Marine4in及完整规范32mm；无部署历史/整activation/Room证明。Antiga剩余`native_access_southeast_west`有9gate节点、5可达gate、533合法high落点但0可达high；最近真实rim距高端398/472milli小于630半径。仅说明当前有界格无路线，不是连续不可达证明；先对照真实入口/整边界再改资产数据。

已看[Antiga三层](../build/ticket-24-industrial-native-family-art-review-v1/antiga-shipyard-three-layer-review.png)、[Andromeda三层](../build/ticket-24-industrial-native-family-art-review-v1/andromeda-three-layer-review.png)及原生冲突/缺失裁图；native/source/saved actual分别展示，非Web截图。全部旧失败/测量/源/格/Rooms保留。

### 下一交付与准出边界

按[公共方法](ticket-24-shared-map-repair-method-v1-2026-10-05.md)沿20行台面、墙脸/岩墙、void/水岸、植被、真实入口家族处理资产输入；公共算法只修有具体红例的共同缺陷。当前两图剩余是参考/入口数据审查，没有证据要求地图专用编译器。修完整参考后仅对变化行做同版物理/冻结任务公平→合法Room/SQLite恢复/Replay/Web；不是五图绿后自动放行其它15图。Ohana当前细高面影响检查仍待做；Grand五图冻结同规模任务缺卡保留，不刷新数据或缩板求绿。

完整ART **0/20**、三完整链 **0/3**；T23 **33/36余3**、T27 **5/6余1**、T24余片未冻结。本批新增7个纯资产输入文件，生产Rules/compiler/Prompt/Skill不改，无新测试文件、旧绿门重复、Provider/token/¥/生图/新Room/代理/K3/网络/安装/刷新/提交。所有本批句柄terminal，磁盘约14GiB空余，无删除。diagnose区分保存源数据与工具调用失误；一次诊断错误使用缺SHA父ART、一次摘要误用`rows`字段均在调用层终止，不算地图bug。长期goal active。

`harnessLoopUsed=true; harnessToolsCalled=[shared native author, public source/semantic compiler, saved actual-cell overlap, canonical full-base clearance, frozen terrain Rules]; uiTraceEvidence=native/source/actual review (not Web); agentDecisionEvidence=null; trainingTraceCandidates=[]; eligibleForTraining=false; rollbackOrDemotionRules=full ART/tasks/product incomplete prevents promotion`。

## 前一步：三图保存实格／33入口地形Rules；共用细精度链修复

唯一当前三图候选索引：[V3 index.json](../build/ticket-24-native-tiled-platform-current-source-selection-v3/index.json)。对应20图增量输入：[index.json](../build/ticket-24-shared-family-corpus-selection-v2/index.json)，只替换三行、其它17行原样复制，无重新编译或重复门禁。这两个索引均不是默认图库、注册源或旧Room的更新。

| 图 | 当前源／实际格 | 入口／完整32mm底盘路线 | 冻结Marine4in地形Rules Apply | 未完成 |
| --- | --- | ---: | ---: | --- |
| Metalopolis | `native-access-two-map-source-v2/metalopolis/layer-b-binding.json`／`native-access-two-map-compile-v2/metalopolis-compiled-geometry.json` | 16/16 | 16/16 | 完整ART、任务/公平、合法Room/Web；Grand缺冻结卡 |
| Shakuras Plateau | `native-access-two-map-source-v2/shakuras-plateau/layer-b-binding.json`／`native-access-two-map-compile-v2/shakuras-plateau-compiled-geometry.json` | 8/8 | 8/8 | 完整ART、任务/公平、合法Room/Web；Grand缺冻结卡 |
| Daybreak | `daybreak-native-connected-paving-source-v5-1/layer-b-binding.json`／`daybreak-native-connected-paving-compile-v5-1/compiled-geometry.json` | 9/9 | 9/9 | 完整岩墙/中央道具/void等ART、任务/公平、合法Room/Web |

路径均在`build/ticket-24-`下。Metal/Shak的4.1.0、14主体/24入口证据保持原样，未重跑。Daybreak当前4.1.1：binding **`a269d8acb63c836a0f18a44091c530d0a68d241ff153de096df3cef74c805041`**，实际格 **`1e3e994b996b5c5fb12cf9eab87006891956eba617d9a0a2e11a78410bb338d1`**；25实际区域、926矩形、9入口。三图现为21个高地主体＋Daybreak一个重描道具；旧22→21是W/SW连通面合并，不是遗失地形。

### Daybreak资产输入：完整面身份而非探针补丁

原生NE与East-middle之间确有机械栏边/void，保留为不同面；W与SW由可见砖路连接，作为明确的一层桌面高地面，原图不变。整NW外缘、East-middle上缘、W/SW整连通轮廓和北中机械道具重描，使用native inventory V5；其它17源对象完全相等。中央六角道具、完整岩墙和void等未审内容仍开放，不能把源/参考构造相等冒称独立完整ART。

V4两真源冲突在[原生交点裁图](../build/ticket-24-daybreak-native-connected-paving-conflicts-v4/report.json)定位为墙面/机械道具边界；V5只修两整面边沿，不放宽容差。当前源分类冲突0，[主体限定门](../build/ticket-24-daybreak-native-connected-paving-actual-family-v5-1/report.json)的8行（7高面＋1道具）source/actual深漏均0、三个负例误覆盖0。旧870深漏参考被修正为可见台面类别，不是关闭检查；它仍不是完整独立ART参考。

### 三项共用bug：捕获失败→只修对应seam→一次验证

1. **作者丢125精度**：[具体红/绿](../build/ticket-24-native-measured-precision-field-regression-v1/)证明hand→measured转换丢字段；保留显式`rasterResolutionMilliInches`后3项通过，整测量快照相等，全部源对象仅有预期精度元数据变化。显式`sourceRegionIdsReplaced`防止局部道具修复删整类；同批负体优先于父版本负体，避免旧道具轮廓再切新高面。
2. **编译采样预算错量纲**：[细网格同面积红/粗网格因果/一次绿](../build/ticket-24-fine-raster-physical-area-budget-regression-v1/)证明125采样4倍仍用250预算。共同上限按`(250/resolution)^2`缩放，物理包围面积预算和最终4000矩形上限不变；default250不变。最小子集192矩形绿仅为bug证据；随后[完整新绑定实际编译](../build/ticket-24-daybreak-native-connected-paving-compile-v5-1/compile-admission.json)另一次通过，1259.6ms。
3. **路径索引混用细格原点和粗查询坐标**：[捕获红→一次绿](../build/ticket-24-captured-fine-high-index-regression-v1/)：125高面使250查询漏认2325个实际高地点，W/SW入口无路线；索引改为实际整数查询中心后路线3372milli、642个可达完整底盘落点。不改源、入口宽度、底盘、容差或Rules。一次[20行只读影响选择](../build/ticket-24-fine-high-index-corpus-impact-v1/report.json)识别Daybreak/Ohana受此类输入影响；未重编译/跑门，Ohana当前版本的受影响通行门列为后续，旧版本绿证据保持其版本范围。

[增量clearance](../build/ticket-24-daybreak-native-connected-paving-clearance-v5-1-incremental/ramp-clearance-report.json)原样复用8个未受影响粗高面结果，仅替换上述真实bug的一行，明确保存两实现血缘。新Daybreak9入口首次在冻结Marine4in预算[地形kernel/executor Apply9/9](../build/ticket-24-daybreak-native-connected-paving-rules-v5-1/rules-witness-report.json)，不是合法整次activation、部署历史或Room。保存实际格[396000跨region矩形对/禁止交叠0](../build/ticket-24-daybreak-native-connected-paving-actual-overlap-v5-1/report.json)。W/SW内部连接另有完整32mm实际格并集路线诊断，尚未正式Rules执行，不能混入33条入口Apply。

### 图像与后续交付

已看当前[Daybreak三层图](../build/ticket-24-daybreak-native-connected-paving-art-review-v5-1/daybreak-three-layer-review.png)、原生裁图；保留已看的[Metal](../build/ticket-24-native-access-two-map-art-review-v2/metalopolis-three-layer-review.png)、[Shak](../build/ticket-24-native-access-two-map-art-review-v2/shakuras-plateau-three-layer-review.png)，未重渲染。通用准出标准只维护在[公共方法](ticket-24-shared-map-repair-method-v1-2026-10-05.md)，20行资产家族队列只维护在[原生家族审查](ticket-24-native-art-corpus-families-v1-2026-10-05.md#20图批量家族分流)。

下一交付依序：**20图剩余地形家族的完整参考与共有边**→仅改变源的保存实格/完整底盘与冻结任务/公平→最终同版合法Room/SQLite恢复/签名Replay/Web。每图的轮廓/语义/洞/入口是数据，不写地图名专用算法；只改入口复用面，只改家族保留其余，不重跑无关绿门。只要求规则必须可达处，不要求所有底盘通过所有区域；Grand五图缺冻结卡单列。完整ART **0/20**、三完整链 **0/3**，T23 **33/36余3**、T27 **5/6余1**、T24余片未冻结。

所有本批进程terminal，0Provider/token/¥/生图/新Room/代理/K3/网络/安装/刷新/提交。最新磁盘约14GiB空余，无本轮删除；开放混合历史未假作原子提交。一次诊断调用漏`expectedSeedId`在保存输入读取处拒绝，补齐调用参数后才捕获真实索引红例，未把调用错误算地图失败。

## 前一步源-only恢复入口（保留历史，不作当前实际格证据）

唯一三图**源-only**选择：[index.json](../build/ticket-24-native-tiled-platform-current-source-selection-v1/index.json)。它不替换20图保存实际格索引或任何注册源、旧Room。

| 图 | 完整台面主体 | 当前源/输入 | 源不可通行冲突 | 家族主体门 | 实际格 |
| --- | ---: | --- | ---: | --- | --- |
| Daybreak | 8 | `native-paired-source-exclusion-green-v1/layer-b-binding.json`；inventory V3 | 0 | 拒绝：参考包络深漏870像素 | 无：原生入口未补 |
| Metalopolis | 10 | `native-tiled-platform-three-map-source-v1/metalopolis/layer-b-binding.json`；inventory V2 | 0 | 源-only通过，非独立ART批准 | 无：原生入口未补 |
| Shakuras Plateau | 4 | `native-tiled-platform-paired-source-v1/shakuras-plateau/layer-b-binding.json`；inventory V3 | 0 | 源-only通过，非独立ART批准 | 无：原生入口未补 |

表内源均在`build/ticket-24-`下，精确路径/绑定/门禁在机器索引。Daybreak当前候选3.2.0：binding `cfaeb117b3141f042562e833088d4d07c2081932b55d77b41a8eca1f3bb2f3b2`；源geometry `f70462096d2847b86090132e3c20cdf63347c412a143a51f053cf8083eccdfaf`。12新源对象=8台面+4测量派生崖线，不是12台面。

三图所有无关源对象逐项保持：Daybreak18、Metalopolis2、Shakuras15。旧高面与其linked孩子明确退役；旧坡口不挂到新身份，新坡口未猜测。所有V1/V2/V3输入与旧失败/通过产物保留。

## 跨图通用交付与具体红绿

1. `native-raised-tiled-platform-families-v1/v2/v3.mjs`与8个地图包装文件提供原生坐标数据。无共享形状模板；V2改正Metalopolis/Shakuras整个SW轮廓，V3声明经原图审查的公共边负类。曾查看旧源，因此`sourceBlind=false`，构造相等不作独立ART证明。
2. 共用CLI `author-ticket-24-native-family-source-v1.mjs <parent> <inventory> <new-output> <new-version>`负责显式类替换、关联孩子退役、无关对象保持、原生主体/公共边→现有作者、简单环与公开源分离。测量先保存；多个组件明确拒绝而非只保留最大体。它不执行规则或注册地图。
3. 三图旧保存输入的[家族红例](../build/ticket-24-native-tiled-platform-three-map-red-v1/report.json)：原生参考深漏分别55644/63004/177821源像素，旧实际漏77646/83835/188023；22主体不是靠新增几个探针圈出来。V2源-only主体传值3/3通过，但Daybreak6/Shakuras2真源冲突仍阻编译；Metalopolis缺入口。旧错误编译调用的schema失败保留，正确`{binding}`调用才记地图准入原因。
4. 共用公共边测量真实bug：排除predicate正确，但默认多数滤波2次会填回禁区，DP epsilon6会跨过负体。三项[分阶段诊断](../build/ticket-24-native-paired-measure-stage-diagnostic-v1/report.json)：只关清理仍1冲突、只关简化仍1冲突、两者都关0冲突。诊断调用首次把规范化binding当raw导致schema错误；更正为现有raw builder后取得上述结果，非地图失败。
5. 新回归只复现这个bug，调用**真实共用作者CLI**：[红例](../build/ticket-24-native-paired-source-exclusion-red-v1/exclusion-regression.json)2冲突→改作者paired模式`cleanPasses=0,epsilon=0`→[一次绿](../build/ticket-24-native-paired-source-exclusion-green-v1/exclusion-regression.json)0冲突、18无关对象全等、简单环通过。配置仅用于明确审查过的负边界，不改普通颜色测量缺省、生产Rules、物理尺寸、ART16容差或离线padding3。
6. 既有三层渲染器新增明确`--source-only`，缺实际时仅画原图/源两列，actual路径/hash/指标为null并写`ACTUAL RULES NOT COMPILED`，不会用旧格填新源。三V2图及[当前Daybreak](../build/ticket-24-daybreak-paired-unsmoothed-art-review-v1/daybreak-three-layer-review.png)已查看。

## 当前阻塞与剩余交付

源冲突绿不等于主体参考正确：DaybreakV3包络仍跨入props/栏边等。旧测量870深漏的原生见证中294在保留负类内部，其余涉及余量/边缘；[原生见证](../build/ticket-24-native-paired-reference-missing-review-v1/daybreak-deep-missing-native.png)已看。新源仍870深漏，分布变为NW657/north-middle13/west-middle200，不作改善宣称，也不放宽容差或把源排除自动改成ART真值。当前[实际编译准入](../build/ticket-24-native-paired-source-exclusion-green-v1/compile-admission.json)拒绝`HIGH_GROUND_ACCESS_MISSING:native_pad_northwest`，不是传输错误。

按以下交付继续，同一局部盲猜三轮后切换原因诊断，不第四次调padding/顶点求绿：

1. **完整原生家族输入**：按原图修正确实混入非台面的参考分类；补真实ground→high入口/高差，与岩墙、植被、shore/void和implicit低地分开。每图数据经原图审查；同一作者/测量算法处理。交付修订inventory、参考图及明确未审家族。
2. **同源实际格/物理/任务证据**：仅编译变化源；共用保存输入、完整底盘净空、真实terrain Rules与冻结同规模任务/部署公平。交付编译格、原图/源/实际格对照和正式动作见证。仅检查规则必须可达处，不要求所有底盘到所有区域；Grand五图缺卡单列。
3. **同版产品准出**：合法Room→SQLite恢复→签名Replay→真实Web。交付同版回执/截图；通过后才更新默认图库。其它17图亦走以上算法，不写地图专属裁判。

完整ART仍0/20；T24余片未冻结，T23 33/36余S248–250，T27 5/6余S272，三完整链0/3。本批未启动对局/新Room/Provider/模型token/生图/网络/安装/源刷新/代理/K3，成本0；已绿命令不重跑，开放片未提交。最新df约15GiB，未删除文件。所有本批进程terminal。

`harnessLoopUsed=true; targetGames=[starcraft-tmg]; harnessToolsCalled=[native author, public source factory/separation, actual semantic compiler admission]; uiTraceEvidence=native/source diagnostic images (not Web); agentDecisionEvidence=null; trainingTraceCandidates=[]; eligibleForTraining=false; rollbackOrDemotionRules=incomplete ART/access/tasks/product prevents promotion`。
