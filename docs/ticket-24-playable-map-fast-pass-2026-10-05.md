# T24 / S254-R8-16：首张 Standard 地图已可用于对局实验

## 2026-10-06最新优先级：官方TMG布局先行

当前执行顺序以[官方地图电子化检查点](ticket-24-official-premade-maps-electronic-conversion-2026-10-06.md)为准：官方9布局→Lost Temple/Daybreak各一张与共用自动化流程→对局/写表/复盘→其余十八经典图。九图源准备已完成，正式电子地图0/9；旧19图批量已停止并保留部分报告。下文Daybreak的限定通过与宿主恢复状态仍有效，但“立刻回到对局/先验其它19图”不再是最新顺序。

## 当前决定与范围

2026-10-05 用户允许玩家不可达区域不追求像素级美术精度，可达边界必须清晰；优先回到对局。首图选 **Daybreak / Standard 54×36 / 2000分 / GAUNTLET**。Ohana36×36不能替代本次规模。

原来三项限定交付现已 **3/3完成**：任务双层适配、真实Room动作及跨进程恢复、桌面/手机Web证据。这是 **首图限定可用1/20**，不是20图全任务/完整ART/正式图库批准；原总标准仍0/20，其余19图不挡这场实验。T23 **33/36，余3片**；T27 **5/6，余1片**；T24本片开放，总剩余Slice尚未冻结。三条完整对局/复盘链仍 **0/3**。

## 2026-10-06：准确剩余工作，不再精修不可达装饰

### 合理平衡的轻量核对（最新结论，2026-10-06）

已阅读冻结官方原文`rules_sections.json`的9.3 Battlefield Setup及实际Room选中的Standard Hold Position计分卡。原文强调地形密度、四区机动、中央地形、两条约6寸宽射界和高地入口，未要求完全镜像。当前核对以合理策略机会为目标，不设路径严格等长或全部底盘通全部区门槛。

本次新增共用只读`measureOfficialCompetitiveMapSpatialOpportunityV1`，复用既有完整底盘、实际格、同层扫掠、坡口和任务控制见证算法；用带实际作者approach折线成本的Dijkstra，而不是将整条坡口按一个格步长计价。现有audit/verifier实现原文保持不变。正常Node CLI对实际r0冻结输入执行一次，exit0，19.695秒；全部10个席位/底盘可达节点分母与保存的旧核对相同。源码仅地图树的spatial-reachability `.mjs`及`.d.mts`两文件，没有新测试、地图/生产Rules/Prompt/Skill/Room修改。报告：`build/ticket-24-daybreak-light-fairness-v6-9/weighted-opportunity-report.json`和`scoped-fairness-review.json`。

| 32mm控制机会参考路径，寸 | player1/red | player2/blue |
| --- | --- | --- |
| 最近己方点 | 点3：7.000 | 点4：7.250 |
| 中立点5 | 18.750 | 19.500 |
| 另一己方点 | 点1：38.824 | 点2：76.098 |
| 最近敌方点 | 点4：33.750 | 点1：25.464 |

这是0.25寸四向网格到合法控制见证的**参考距离**，坡口含作者折线和网格吸附距离；不是连续空间最优路线，也不含最初入场移动、具体单位速度/飞行/能力、整队编队或射击收益。Hold Position己方/中立点1VP、敌方点2VP，另按本回合消灭敌方Supply得分：远端己方点差异不能孤立当成净胜分或胜率结论。

**结论：轻量核对完成，保留合理策略机会，可继续该限定组合的诊断对局；全面平衡尚未批准。** 32/40mm双方都有己方、中立及敌方点机会，近己方点和中立点成本接近；远端点、入场宽度及大底盘限制作为Medium观察项，不因不对称新增镜像重画或全区域通行要求。当前80mm诊断player1仅找到点3、player2找到点4和5，40×100mm保守外接圆仅找到各自近己方点；实际军表确含80mm Goliath/Queen和40×100mm Hydralisk，因此不是无关底盘警告。未证明它们的整队机动或远程参战收益，也不把矩形保守诊断的未找到路线称为任何方向都不能通过。

当前语义freeze的`balancedTerrainSetupCertification`明确为`not_applicable_semantic_map_geometry_v1`，不是官方平衡布局认证。地图尚无grass规则区域；官方推荐密度、类别及两条宽射界的完整符合性未认证。28语义区域或1377运行时分解行不能冒充推荐的桌面地形件数。此为限定实验的明确警告，不篡改证书、不宣称全图库通过；若实际规则动作或该组合必需任务区域失败，仍阻塞该组合。

首图用于当前实验的下一项交付是**当前T23宿主的浏览器显示/截图**；其它19图、其它部署及最终平衡认证另保持开放。实际宿主PID38407/r0仍原样运行，0新AI动作/计费调用；本轮没有重跑既有可达性绿门。

### 公平性口径更正（下面是核对前的历史记录，结论以本节上方为准）

用户确认地图只需具有合理平衡性，不要求完全对称。已保存的GAUNTLET证据证明双方合法进场、32/40mm底盘可到全部所需目标且双方互通，**不证明双方路径成本或策略机会均衡**。当前5任务点中点1在高地，其余4点在地面；50/80mm及40×100mm底盘保留部分不通事实。它们不自动构成不公平，也不能仅因小底盘全可达就判定平衡性通过。

回到对局前的地图收口应为 **两项**：一次轻量公平性核对，以及当前T23宿主的浏览器显示/截图验收。上一节/上一回复“仅剩网页一项”遗漏了前者，现更正；地图算法或既有可达性验证没有因此重跑，当前公平性状态为 **尚未完成判断**。

轻量核对仅比较同一冻结任务/部署及完整底盘规则下：①双方到各类得分点的真实路径成本与可争夺性；②关键通路/高地是否形成明显单方独占或困死；③大底盘限制是否使某一侧实质失去合理参战/得分路线。允许不等长、不同地形和军表差异，不设未经依据的精确比例阈值，不强制全模型全区域可通。几何证据用于筛明显劣势，不能证明任意军表胜率相等；后续对局按席位和军表因素记录。沿同一方法检查其它图，不继续精修不可达装饰。下一交付为该当前组合的路径/争夺机会对照与明确通过或待适配结论，**本次只查看保存证据，尚未执行此新增核对**。

当前首图可用范围是 **Daybreak / Standard 2000 / GAUNTLET部署 / Hold Position任务**。GAUNTLET不是任务名称。T24限定地图Room/Web已过；真实T23对局宿主已载入同版地形并完成双席查询、同SQLite恢复，尚缺 **该宿主的浏览器显示与截图验收一项**。不能用T24最小服务器截图代替，也不要求先完成其它19图才继续这个场景。

仅对之前未验的四种冻结部署执行现有任务入口一次，明确排除已通过的GAUNTLET。新报告：`build/ticket-24-daybreak-remaining-deployments-v6-9/report.json`，hash `72229742553c65a0d1cf66b1b2a4e2c2a5eca45ab371cf3b6c81b717586403ee`。结果如下；没有改地图源或放宽规则。

| 部署布局 | 当前结果 | 若开放该组合还需什么 |
| --- | --- | --- |
| GAUNTLET | 通过，复用已保存同版证据 | 当前T23宿主的网页验收 |
| PROVING GROUNDS | 任务点2与不可通行地形重叠 | 与美术同步的任务落点地形适配；官方任务坐标不随意挪动 |
| ACROPOLIS | 进场、对侧连通及player1目标可达失败 | 实际底盘的进场/通路适配，不靠中心点或视觉豁免放行 |
| BREACH | 进场/连通与部分player1目标可达失败 | 同上；不能复用GAUNTLET证书宣布该布局可用 |
| TYPHOON | 任务点4与不可通行地形重叠 | 同PROVING GROUNDS |

因此是 **1/5部署几何通过**，不是全布局通过；四个未开放组合不阻塞已通过组合的实验，未来选择器必须显示兼容范围。美术精度豁免仅限玩家不可达装饰，不能豁免合法进场或必须可达任务区。

20图剩余工作机器清单：`build/ticket-24-playable-map-readiness-20261006/remaining-work.json`。所有20图已有编译候选，来源为保存的V4索引、Daybreak这一行覆盖为当前6.0.9；没有重跑旧编译。除Daybreak之外 **19图**仍需三类交付：可达边界与真实地形审核、同版底盘/任务适配、实际Room恢复/Replay/Web。其中8张Standard、6张Skirmish、5张Grand；当前冻结数据没有Grand的官方任务/部署卡，明确保留缺口，不伪造卡或将其算作通过。完整图库仍0/20，不把这些交付包装成已完成的新Slice。

回到对局的最短路线：补当前T23宿主网页验收 → 原房继续无赛前plan对局并逐动作留图。地图规则不再新增无关审查，不再为不可达装饰精修；其它19图批量工作另行收口。T23余S248–250三片、T27余S272一片，T24本片开放，完整三链0/3。

## 唯一当前地图输入

- 源/实际格/原始作者包装：`build/ticket-24-daybreak-forward-inner-stairs-v6-9/`，分别为`layer-b-binding.json`、`compiled-geometry.json`、`candidate-binding.mjs`。
- 作者修订 **6.0.9**；归一化binding合同版本仍1.0.0，不混用。
- binding：`0a29bb1fd517cdec4145fd50c0eec7f4c9ef97e826660023ac396b4ffa05fa68`。
- actual：`aec139680fd782839b7fd767a67c4b3a835472919a92411e2377e6ce75b473df`。
- 原ART文件不变：`assets/client/battlefield/maps/starcraft-2/daybreak-display-v1.png`；1536×1024；SHA `54fb2c23826fb774cf789bb8c07d2dce4d22621ff1d3596955c1ffe0249673f5`。
- ART、源环/洞、坡道路径和实际格使用同一**水平反射**；原官方任务点和进场卡不改。全板不透明镜像叠层复用原图资源，无新栅格图或生图。
- 实际 **28区域 / 1104矩形 / 10坡口**。6.0.8→6.0.9的28区域footprintCells全部相同，仅显式局部坡口rim策略改变。不要与原朝向6.0.6的1106矩形混计。

旧五图V5/20行V4索引未晋级此候选。尚未注册图库、替换默认选择器或热改旧Room。

## 本次修复：任务适配和通用工程链路

1. 水平反射同步两个地图层，使GAUNTLET五个官方任务点不压真实熔岩。局部地面袋仍不通，补原图西南内侧楼梯的显式连接`native_access_wsw_inner_stairs`；不删水/岩，不移动官方标记。
2. 捕获具体坡口bug：凹形rim背向地面口的格被并入局部门bbox，bbox吞掉本来合法的地面口，求解器groundSeeds=0。红例保留于`build/ticket-24-daybreak-task-inner-stairs-v6-8/gate-envelope-red.json`。新增显式、纳入版本合同的`forward_ground_high_connector_v1`策略，只选地面→高地方向前侧rim；旧缺省不变。当前地面口不再被bbox吞掉。
3. 新共用`semantic-map-horizontal-orientation-v1.mjs`变换源环/洞/路径和已有ART叠层，无Daybreak名称分支。明确拒绝尚不支持的显式topologyAnchors，不宣称任意20图都可无审查自动反射。
4. 修Web/native媒体资源解析：全板叠层引用既有地图资源时，旧解析器返回null；具体红例后接入已有地图资源目录。全板叠层opacity=1，局部坡口图仍0.82，避免旧朝向底图透出重影。
5. 现有Room/Web验收入口检查冻结叠层存在、镜像矩阵及不透明度，并增加同页390×844 Fit视口证据。没有新无关测试文件。

6.0.7保留任务不通记录，6.0.8保留门bbox因果红例，不改写成绿。先前格边轮廓、熔岩/纪念碑修复是历史已完成工作，没有重跑旧绿。

## 当前同版验证结果

| 交付 | 当前结果 | 范围 |
| --- | --- | --- |
| 完整32mm底盘原生终点 | **7/7** | 三处旧漏熔岩拒绝、两纪念碑拒绝、两净空地面允许；仅构造终点 |
| 32mm物理坡口路线 | **10/10** | `build/ticket-24-daybreak-forward-inner-stairs-clearance-v6-9/ramp-clearance-report.json` |
| 正式冻结地形规则 | **10坡口 / 20方向通过** | Marine实际32mm；不替代合法部署历史 |
| GAUNTLET任务/双方进场 | **通过** | 当前一个部署布局；双方进场、目标可达、对侧连通；不是5部署/5任务实际对局 |
| 真实Room整队移动/恢复 | **通过** | 2000分固定军表，实际选择Medic3模型进行地图验收；43签名回执，回放与当前状态一致 |
| 真实Web桌面/手机 | **通过** | 同冻结输入、3模型、1377地形行、3叠层；0pageError，5已知可选API404 |

完整底盘报告、`gauntlet-task-report.json`及`gate-envelope-after.json`在当前输入目录。任务证书使用`whole_base_area_v1`和`canonical_round_or_circumcircle_grid250_v1`；32/40mm当前目标可达，部分大底盘不可达是保留事实，不要求所有底盘通所有区。目标连通不是定量路径长度/策略公平性证明。

## 权威产品Room恢复点

- 目录：`build/ticket-24-daybreak-forward-inner-stairs-signed-room-v6-9/`。
- Room：`ticket24-daybreak-2NdngLtIeZAprsWr25hM-signed-room`；SQLite `room-daybreak.sqlite`。
- **最终报告**：`same-room-ramp-resume-evidence.json`；revision **43**，第3回合movement/player1；3个真实Medic模型全部在高地。
- overlayHash `971101d16c07176679b5adb4ada9f1444e9d4f24688ed494ba455712622e750e`。
- stateHash `904cedf522986cea8ecb5f384bfbec61b037effdb301e8fc1e44d855c50939e8`；Replay43条，matchesCurrent=true。
- 首次32步限长停在r35/R2cleanup，`acceptance-report.json`保留 **INCOMPLETE** 原状态。第二进程从同一SQLite续8个新动作至r43，**未重建房间或重跑前35条**。
- 最后正式上坡path为(32125,28875,ground)→(31875,28875,high)→(29375,28875,high)，Rules Preview→Confirm→Apply后整队高地断言成立。不是只移动队长或将其余模型消失。
- `private-room-recovery.json`含本地凭证，不公开、不复制到报告。旧T23/T27 Room/回执不变。
- Room驱动使用既有保守物理任务证书缺省；独立任务报告显式canonical策略，两者策略范围不同、源与actual一致，不冒称证书hash相同、不热改已冻Room。后续新实验配置应显式选择所需策略。

本Room仅证明产品地图动作、生命周期和恢复，不是完整2000分AI对局。模型调用0，地图诊断数据不自动成为训练真值。

## 已查看的最新截图

均为**恢复后**真实Expo Web Room投影，非离线诊断绘图：

- [桌面实际规则边界](../build/ticket-24-daybreak-forward-inner-stairs-signed-room-v6-9/browser-evidence/resumed-actual-base-ramp/daybreak-real-battle-terrain-on.png)。
- [桌面地图及棋子](../build/ticket-24-daybreak-forward-inner-stairs-signed-room-v6-9/browser-evidence/resumed-actual-base-ramp/daybreak-real-battle-web.png)。
- [手机390×844视口内Fit地图](../build/ticket-24-daybreak-forward-inner-stairs-signed-room-v6-9/browser-evidence/resumed-actual-base-ramp/daybreak-real-battle-mobile-terrain-on.png)。

资源/镜像/物理比例及可达边界已检查。5个可选404是该限定地图服务器没有副官、Ticket23/bot接口，不是完整产品功能验收，也不称全部console零错误。

## 下一步：回到T23，不再精修不可达装饰

1. 以当前同版地图源/实际格、GAUNTLET和固定2000分军表接T23实验输入；保留旧房间，不用旧地图证书认证新图。
2. 无赛前plan/成表赛前plan对照使用相同军表、地图、任务、规则与机器席产品动作链；改变项只允许plan。推进完整对局，记录实际每动作耗时、策略与截图。
3. 其它19图沿同一原生作者→源/实际格→完整底盘→冻结任务→Room恢复→Web边界流程批处理；不由首图批准全图库。完整20图ART/任务公平性仍是独立余量。
4. 从头2000/2000军表+读图plan与复盘按原优先级后续完成；当前完整链0/3不增。

本次7个源文件见上述共用变换、Daybreak入口输入、媒体解析、Battle Workspace、语义binding合同、Room Freeze及现有验收入口。直接受改动的Web构建一次通过；当前输入物理/任务/Room/Web各只运行对应验证，前缀限长后只续断点。没有Prompt/Skill/官方数据/规则原子/旧Room修改，没有模型/token/人民币、生图、代理/K3、网络、刷新、安装、删除或提交。所有本轮进程已结束，goal active。

`harnessLoopUsed=true; targetGames=[starcraft-tmg]; harnessToolsCalled=[shared horizontal orientation, explicit native stair, versioned forward rim policy, saved geometry full-base probe, canonical ramp clearance, frozen task admission, actual product Room Preview/Confirm/Apply, SQLite cross-process resume, signed Replay, real Expo Web desktop/mobile]; uiTraceEvidence=resumed-actual-base-ramp; agentDecisionEvidence=null; trainingTraceCandidates=[]; eligibleForTraining=false; rollbackOrDemotionRules=current frozen source/geometry task or legal action failure blocks experimental promotion; no whole-gallery approval inferred`。
