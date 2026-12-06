# 第三路：视觉沙盒、双方交替探索与长期经验

归属 T23/S249。承接[三路＋混合方案](ticket-23-slice-249-memory-skill-evolution-design-2026-11-10.md)。这是设计与第一段工程实施记录，不是完整自主学习或策略提升结论。T23 仍 33/36，剩 248/249/250；T27 5/6，P0–P6 3/7。当前四局继续原房运行。

## 1. 找到的原始实现与迁移边界

- [VISTA 论文](https://arxiv.org/abs/2610.35051)直接链接[作者实现](https://github.com/AgenticEI/VISTA)。本次读取提交 `62eab4e6c4d6b413a7a8d653fe6e9ba1f5c50486`，许可 Apache-2.0。读过 `meta_mcp.py` 的 history/live/evaluate 接口、`loop.py` 的版本与迭代调度、`sandbox.py`、evolve-harness Skill、LIBERO explore prompt、实验协议。没有安装其机器人模拟器。
- 其核心可借鉴点：真实图片内容进入模型；历史输入、工具原件与实际送达内容能分别追踪；live 探索和自主评价分开；每次 live/evaluate 固定一个版本；失败原因与候选谱系可复用。公开仓库目前主要提供 LIBERO-Pro，未附全部历史论文结果。不能承诺按其原配置复现成绩。
- [Memento 2](https://arxiv.org/abs/2512.22716)是读写反思记忆的理论模型，不是已找到独立同名可运行产品。[Memento-Skills](https://github.com/Memento-Teams/Memento-Skills)是可参考的作者工程实现。有限、随机、双人对抗不满足“照搬理论即可收敛”的推论。
- 双方交替学习是本项目扩展。参考 [PSRO 原论文](https://mlanctot.info/files/papers/nips17-psro.pdf) 及 [OpenSpiel 原始 PSRO 实现](https://github.com/google-deepmind/open_spiel/tree/master/open_spiel/python/algorithms/psro_v2) 的历史策略池、对冻结对手学习和交叉评价，避免只对最新对手过拟合；第一版不声称实现纳什求解器。[OpenAI 多智能体自课程](https://github.com/openai/multi-agent-emergence-environments)有原始环境代码，但它用参数训练；我们更新记忆／Skill，不把它的训练机制当成已经移植。
- 原始 VISTA 可以编辑 harness 代码；本项目自动编辑面限于条件经验与策略 Skill。工具、规则、权限、事实检查和评价器保持固定。需要改工程时另立问题，不让模型修改评分标准获得“提升”。

## 2. 两种交替，不能混为一个循环

**局内交替**由真实 Rules 决定：部署、移动、反应、伤亡分配、结束激活等谁操作，就给谁当前合法菜单。不是简单 P1/P2 轮流，也不要求人类批准机器动作。

**学习轮次交替**采用冻结快照：

1. 冻结本轮 P1/P2 的 Skill、长期记忆、模型参数、地图、任务、规则和实验前缀。
2. P1 学习者提出一个局部假设，用副本对冻结的 P2 进行探索；对手能根据当前局面反应，不能看到 P1 私有计划。
3. P1 写候选经验或 Skill 编辑，不立刻插入正在执行的对局。
4. P2 从同轮起点/版本做自己的探索，也产生候选。双方都是学习参与者，算力可并行、资产更新按轮汇合。
5. 分别比较 P1 新/旧×P2 旧，以及 P2 新/旧×P1 旧；最后新×新，加历史对手抽样。保留 win/loss/draw、分数构成和适用条件，不把“刚好克制上代”当普遍变强。
6. 通过后才建立下一代冻结包；无差异或退化仍保留实验经验，沿用旧资产。局内短记忆可以持续更新，但长期候选在发布边界切换。

不能保证一轮选出赢家；这不妨碍终止一次实验、保存条件结果。只有新的具名变量或反例才开启下一实验，不能换问题名字继续相同审核循环。

## 3. 对模型的权限与输入

| 角色 | 可以读 | 可以输出 | 不能做 |
|---|---|---|---|
| 探索设计者 | 本席经验、过去可见画面/状态、Skill、工具目录 | 目标、假设、具体改变量、对手假设、观察期限、比较指标、重开条件 | 冒写 Native 结论；读取敌方私有思考或未来真实战史 |
| 沙盒对战者 | 当前本席投影、真正 PNG、合法工具、冻结资产、本局短记忆 | 语义动作参数、公开目的、预测和必要查询 | 填 stateHash/回执/身份；根据截图覆盖规则数值 |
| 经验写入者 | 选择、观测结果、证据范围、反例 | 条件经验、未定假设、局部 Skill 编辑、有据保留 | 把一次随机结果写成概率；将工程错误写成对策 |
| Host / Rules | 精确状态、权限、绑定、日志 | 合法性、数值、动作回执、状态交接和经验来源 | 替模型决定战略偏好或暗中打 solverScore |

视觉用于理解分布、走廊、掩体与战线；距离、底盘、通行、射程、Supply、概率和计分由同一 Native 工具回答。必须传图片字节，路径字符串不算多模态。图片和结构事实绑定同一 revision 与席位；图片缺失/过期要显式报告，不能拿旧图当新状态。

局部实验优先覆盖：Worm 出口与后续增援；留守单位争点/支援的取舍；分散和集中编队；Run/射击/冲锋的时机；伤亡后的有效 Supply。由模型选假设，工程不预设一定要进攻。假设预先说明什么观测会支持、推翻或无法区分；评价目标来自任务胜利与实际代价，不能只看击杀数。

## 4. 数据流与状态机

```mermaid
flowchart TD
  P[真实对局有效前缀 只读] --> F[Host 创建隔离房间与冻结版本]
  F --> O[Rules 指定行动席位]
  O --> V[席位投影 + 同状态图片 + 工具目录]
  V --> D[对战者查询或选择 目的与预测]
  D --> C[Host 编译并持久保存操作]
  C --> A[产品 Preview Confirm Apply Replay]
  A --> N[观察真实后继与结果]
  N -->|有界探索继续| O
  N -->|到达观察终点| M[按条件保存经验候选]
  M --> S{本轮另一学习席位?}
  S -->|是| F
  S -->|否| E[冻结候选 新样本与历史对手评价]
  E --> U[接受或保留旧版 下一学习轮]
  C --> X[结果未知: 查原幂等操作 不重掷/重放前缀]
  X --> N
```

事实、模型判断、控制状态分存。未知不改成零；实验未完成不标败；局部观察不标整局完成。研究资产保存来源/条件/结果/反例/状态，不保存隐藏思维链。实际策略判断可能不好，这属于实验结果；工程回执错误必须修复。

## 5. 本次最小验收卡与消费端

本次交付：**真实未完成前缀的两席有限动作工程闭环**。复用现有 Room、SQLite RoomStore、SQLite ReviewStore、玩家投影。新建的只是离线调度、菜单绑定和调试画面。

| 入口/文件 | 本次实际实现 | 未覆盖边界 |
|---|---|---|
| `active-sandbox-exploration-v1.mjs` create/observe/act/resume/reflect | 两席冻结包、操作前持久化、候选经验、轮次换边、冷恢复、同答幂等、公开对手回执 | 真实探索设计/模型调用、跨代评价/发布尚未接 |
| `active-sandbox-room-port-v1.mjs` | Rules finite actions + 原生伤亡枚举 + 原生零参数结束激活，Preview/Confirm/Apply/Replay；源房拒绝 | 连续坐标、队形、几何/概率查询需接现有在线工具，当前明确列为 uncoveredDomains，不能冒称全动作支持 |
| `active-sandbox-board-frame-v1.mjs` | 原生玩家投影的精确几何调试图；底盘、地形和标记同源 | 不是美术图/真实 Web 页；正式网页截图与视野裁剪待产品图像端口 |
| `verify-slice249-active-sandbox-v1.mjs` | 从真实 r270 建两隔离分支；外层 observe→注入语义答→产品执行→结果→经验→另一席；落盘再开库 | 无模型策略、无已完成比赛、无自主优越性证明 |
| Web/CLI 正式复盘入口 | 暂不迁移现有完整终局复盘入口 | 正式控制台/R-D6 待接；不降低原终局要求以接收片段 |

唯一验证命令见脚本；工程样例保存在 `build/ticket-23-slice-249-active-sandbox-v1`。四个逻辑动作属于新功能验收；另有一次精确夹具重建，不计为新探索。未重跑此前 r270 缺陷门，也不重复写表、地图门。源冻结状态和实战房间只读，不复制整个 build。

异常注入仅针对新恢复接口：Apply 已提交但回复丢失→重新打开 SQLite→使用原预览/租约/幂等键恢复→不重复移除模型；传模型 stateRef 被拒绝；重复相同答不重复执行。图片计数与产品投影逐类一致，实际 PNG 进入请求块。

### 当前范围尚未证明的工程边界

本轮是单 Host worker 的离线调度。SQLite CAS 保证候选状态更新冲突不被覆盖，但本轮未证明跨进程并发 prepare/租约竞争的调度所有权；不开放多 worker 写同一沙盒。首版恢复样例覆盖 Apply 已提交但回复丢失，不据此宣称所有 Provider/图像采集/准备阶段崩溃均已通过。正式启动真实自主探索前，仍需接通元角色的假设提案、结果反思输入、既有工具目录及图片能力检查；当前经验文字来自明确标识的工程注入。

## 6. 下一步及准出

本轮通过只能称有限工程闭环，不称全主动学习完成。后继顺序：

1. 接完整现有 Planner 查询/空间参数与正式图像入口，至少一个有真实位置取舍的有限场景；补受影响工程路径一次。
   当前工程首步文本原为127622字符。逐字段测量后纠正早先归因：其中123497字符来自19个单位及逐模型重复装备资料，1804片地形在图片／投影中，并未以全文放进首步facts。现在首步请求37923字符（减少70.3%），facts由124093降至34394；全部模型几何、Supply与行动状态保留，完整可见单位资料通过read_unit按需读取。该工程一致性不等于模型策略效果无损，真实调用仍须观察。
2. 同入口跑一次真实模型探索，保存实际 prompt/图片/公开理由、回执、条件结论；演示经验被下一独立请求正确检索，无越权。
3. 等所有当前对局结束，筛有效材料；RW/RS/RMV/RH 各自从相同初始资产开始正式复盘，R0 固定对照。新方法的经验不能相互泄漏。
4. 做独立保留集与完整对局，比较战略效果及成本；不要用本次四个工程动作证明学习有效。

监控每 30 秒更新现有 run-status；本会话工作间隙读取。监控本身不重启、不调用模型、不主动唤醒聊天；发现真实停止沿原停点排查。过去 failure.json 不等于最新进程已停止。

## 工程首轮发现与处理

首轮通过了真实伤亡 Apply、Replay 和 SQLite 重开幂等恢复，随后没有找到结束激活。原因是新适配器漏接 `official_selected_roster_finish_activation_v1` 零参数域；已按 Native 的 `{}` 合同补齐，没有修改规则或让模型改格式。另一个夹具缺口是初轮仅在内存保存测试 Room 加密密钥，进程退出后不能直接读取该测试数据库；原副本保留，新增测试私钥文件（0600），只使用原始前缀和已保存的精确动作重建余项起点，核对状态 Hash 后继续，原实战房间不动。已经通过的失答恢复检查不再执行。该密钥是隔离 Room 测试存储用，非用户 API Key，不纳入公开报告。


## 最终工程证据（2026-11-10）

`build/ticket-23-slice-249-active-sandbox-v1/result.json` 为 passed。两学习分支各完成防守方伤亡选择和进攻方结束激活：模型数74→73，地形1804片；所有后态Replay一致。Apply回执丢失后的原幂等恢复、SQLite冷读、私有材料隔离、图片字节送达、候选不晋升已过。原前缀字节不变。首失败记录与夹具重建说明保留，未把夹具错误算产品规则修复。

[中文图文与逐步请求报告](ticket-23-slice-249-active-sandbox-report-2026-11-10.html) 可直接打开。图为原生投影调试视图，不是正式产品截图；回复与经验是工程注入，不是大模型实际学习产物。

Harness 记录：harnessLoopUsed=true；targetGames=StarCraft TMG；promptPackRoutes=隔离沙盒语义动作输入；harnessToolsCalled=Room LegalSpace/Preview/Confirm/Apply/Replay；uiTraceEvidence=6张原生投影PNG（非Web）；agentDecisionEvidence=4份明确注入回复；memoryTraceEvidence=两席unvalidated_candidate；trainingTraceCandidates=候选，trainingTruth=false；rollbackOrDemotionRules=不自动晋升，正式评价失败保留旧bundle；userVisibleChecks=中文报告中每步输入、动作、回执、图片与未覆盖项。


## 后继一：紧凑事实与真实图片传输（2026-11-10）

- `active-sandbox-facts-v1.mjs`提供概况与原件查询；`active-sandbox-exploration-v1.mjs/readFacts`校验当前turn与Native状态后，持久保存实际交付的结果。缺单位保持not_in_current_player_view，不补零、不补事实。
- `build/ticket-23-slice-249-active-sandbox-facts-v1/result.json`通过。只验新增查询：模型几何/Supply不变、完整装备原件深度一致、过期turn与额外Host字段拒绝、SQLite冷读；0个Native动作，未重演此前4动作，0模型调用。
- 依据[DeepSeek官方视觉文档](https://api-docs.deepseek.com/guides/vision/)，当前deepseek-flash接受真实图片。`active-sandbox-provider-artifact-v1.mjs`把observe的同状态PNG编译为独立visualInputs，并与文本同封入artifact；不会将base64当作文字、也不让模型指定外部URL或本地路径。
- 共享`durable-provider-gateway-runtime-v1.mjs`转交可选visualInputs；`provider-egress-transport-v1.mjs`在user消息中编码image_url。未携图的请求仍返回原字符串；本次不迁移Responses适配器，也不改变正在对局的Prompt。
- `build/ticket-23-slice-249-visual-provider-v1/result.json`通过：真实沙盒PNG→artifact store→外层durable gateway预留/派发→真实transport出站body→注入HTTPS回复→费用结算→SQLite冷读；图片145159字节逐字节相等，错误hash/额外字段拒绝，0外部模型。身份授权与worker适配器在该门中明确注入；未宣称实际子进程IPC、正式模型视觉效果或完整探索角色已通过。

下一实际缺口仍是完整探索角色与工具调度、隔离Provider会话、原子化保存答恢复和真实视觉模型试验；不能因为传输门通过就称整条自主学习准出。

## 后继二实施卡：真实会话与分角色驱动

本段只增加隔离研究入口，不替换线上 Planner。消费端覆盖首次请求、工具回交、已付费答消费、动作/反思落盘后恢复；模型仅填写假设、查询或语义选择。

- 会话复用 session-lifecycle、credential-attachment、Worker、durable gateway 和 supervisor。独立账库，API key 只经既有凭据入口入 Worker；使用与对局相同的额度停止标记。
- 驱动先持久保存发送意图，成功后保存完整公开回复/usage，再调用工具或执行动作；已保存回复恢复不得再次付费。结果未知单独停点，不能冒充已完成或自动重发。
- 阶段顺序：本轮学习席位提出有限假设 → Rules 决定当前操作者 → 查询/选择 → Native 后继 → 学习席位反思。查询结果和当前选择同一 turn；反思不含对方私有理由。
- 角色输入分开：设计只需本席资产/当前可见局面和试验期限；动作只需当前菜单、短记忆、查询结果；反思只需本轮假设、实际观测、自己的选择。旧长期候选不热加载到同轮。
- 每次只执行一个驱动步骤，外层可持续调用；重复查询无新信息时结束该查询循环并显式报告，不生成默认动作。候选经验保留条件和未验证状态，不等同已证明策略更优。
- 工程证明：从已有未完成前缀创建新的隔离房；实际安全会话＋Worker 消息合同（外部网络注入）→查询回交→保存回复→冷恢复消费→Native 后继→双方分轮反思。复用已过 Room/PNG/原子证明，仅检查新增编排，0外部模型；通过后才真实有限试验。
- 未覆盖项继续保留：全空间工具/正式网页图、跨代评价/候选晋升、多进程同沙盒写锁。当前不对这些作完成声明。

## 后继三实施卡：观测事实与模型解释分离

对应 R-D2/R-D3；具体失败是首轮 P1 将 finish_activation 的公开目的写成开始激活，随后反思把该目的重复当证据。上轮补窗口和动作后仍发生。不得添加无限审核／重试来处理。

本项 producer 是已保存的 Native 事件和 Host 解析动作；consumer 是 `modelObservation`→`compileActiveSandboxProviderArtifactV1`→外层 driver→`reflect`→候选存储／冷恢复。首次及保存答消费共用此链；旧原件只读，旧候选不静默升级。Web／完整空间工具入口仍未完成，不扩张本项准出。

将实际动作、事件及数量放入 Host 事实账本，模型假设／目的／预测另列；反思不再接收整套用于决策的 Skill 正文，而保留冻结资产身份。原始模型解释单独保存为未验证解释，既不能覆盖事实账本，也不能自行建立 provenStrategyClaims。无相关事件只表示本段未观察到，不推导规则上不允许。

唯一工程门：原真实反思输入先复现混流→同外层 driver 编译→注入原错误解释仍无法写入事实→候选保存／下一学习席／SQLite冷读。不会重跑旧PNG／Native动作门。通过后最多一次按新角色职责的真实反思；若仍错误保留负结果，不循环追问。

## 后继四实施卡：同源空间事实查询

R-D3/R-D5 当前缺口：沙盒只有 read_unit，模型不能核对伤亡位置、底盘距离或争点事实。先接四类已有查询：base_edge_distance、within_and_wholly_within、mission_marker_control、space.inspect_relationships。它们不保证动作合法性或未来胜负；完整队形求解／动作参数实例化仍未接入，不以本项关闭R-D3。

接口为 `query:{kind:"spatial",queryKind,arguments}`。模型选择可见对象和查询参数；Host 从当前隔离房读取玩家投影和 LegalSpace，绑定 state/seat/版本，调用正式 spatial-action-query-runtime 与 room-backed-spatial-rules-query-adapter。工具目录复用共享合同，不复制几何算法。

消费端：Room port.queryFacts → runtime.readFacts 持久化 → driver 消费查询 → 下一行动请求 native-query-results → 本席反思事实账本。查询前后核对状态，重复恢复复用已存回执；另席私有查询不混入本席经验。

工程门从已有隔离房的轻量数据库副本恢复正式工厂；注入语义查询，走实际Native→driver后继→冷读。证明源房不变、数值同源、错误参数保留unknown、权限／过期拒绝。通过后再真实有限调用，不开放未证明的动作域。


2026-11-10 04:05 实际进展：已完成真实安全会话和分角色驱动，工程注入及冷恢复通过；真实8次双席请求/4个Native动作＋1次反思复核。执行通过但经验质量未通过，P1仍将结束既有激活误认为新开激活，未发布任何资产。累计734816 tokens，约US$0.1111波谷全cache miss上界，0原房写入。此前“0研究模型”为历史阶段，当前以[真实试验结果与下一段边界](ticket-23-slice-249-active-sandbox-live-pilot-2026-11-10.md)为准。R-D1–R-D7未整体完成。


## 后继四工程结果（2026-11-10）

四类查询已接到同一 spatial-action-query-runtime / room-backed-spatial-rules-query-adapter，不复制距离、争点或关系计算。由 Host 读取当前隔离房投影和 LegalSpace、绑定状态/席位；模型仅提供可见对象与语义参数。

证据：build/ticket-23-slice-249-spatial-handoff-v1/result.json（passed）。外层 driver 接收五份注入回复，四种查询分别返回 exact/exact/exact/advisory_estimate；第五份故意混用参数，实际返回 DIRECT_SPATIAL_QUERY_ARGUMENTS_INVALID 与原生修正合同。每条原件进入下一决策请求，SQLite 冷恢复不重复查询；过期状态与模型填写 Host 身份被拒绝。0真实模型、0 Native 动作、原对局不写入。原始 query-results.json 保留。

目录检查另发现当前状态适配器直接展示了完整共享 marker 合同中候选动作专用的 domainId/parameters 等字段。这些字段本适配器尚不支持；现从同一 Host 字段集合派生展示范围，只开放 markerIds/unitIds。catalogue-red.json/catalogue-green.json 记录定点修正；已过 Native 查询门未重跑。实际文件名为 catalogue-green.json。

初始化诊断：在持久 JS 宿主内调用工厂曾报 MISSION_DEPLOYMENT_DRAFT_FACE_UP_ROWS_INVALID，未改 Rules 或输入来绕过；同原配置在标准 Node 产品进程完成。本次没有据此认定规则数据错误。

**边界**：本门只证明查询→下一决策输入→冷读。查询后的参数化 fight/move/charge 执行与查询进入最终候选经验尚未整体证明；当前 r2 菜单只有两项未接入 fight，故不继续付费调用让模型选不存在的动作。待补完整动作接口后再做有位置取舍的有限场景。正式三路复盘、候选晋升和效果评价未启动。


## 后继五实施卡：参数化近战与局部纠错

R-D3当前真实缺口：已保存两席r2均存在official_selected_roster_fight_v1，但旧room port全部列为uncovered，无法继续主动探索。本项仅接该域，不宣称已接完整移动/队形求解。

- 来源：当前LegalSpace + 共享action-parameter-contract。模型只选choice句柄、closeRanksMode/攻击分配等语义值；Host绑定domain/state/权限，Native判合法与实际结果。不得把模型自报的伤亡/骰子写入事实。
- 消费：room-port.observe菜单→runtime.modelObservation→provider-artifact→driver首次/保存答消费→room-port.prepare→Preview/Confirm/Apply/Replay→runtime.consume事实→反思工具原件→冷读。仅新增fight，已有有限/伤亡/结束激活接口字节语义保持。
- 可确定参数错：共享检查器给fieldIssues及原合同，保存为本turn的纠错回交，下一模型操作编号包含拒绝数；最多3次失败停止，不无限纠错。权限/状态/存储/未分类Native错误仍停查工程，不伪装成模型格式错。
- 唯一工程门：同已保存真实r2只读副本先复现无fight菜单；注入空间查询→错误分配→正确分配保存答冷恢复→实际Native动作→反思/下一学习席。检查工具结果进入经验、没有敌方私有理由泄漏；0外部模型，不重跑已过空间查询门。
- 原房及源room.sqlite只读，数据库副本仅新目录；不复制历史build。工程通过后才允许真实相同入口试跑；真实策略效果独立报告。

后继五工程结果：build/ticket-23-slice-249-fight-handoff-v1/result.json passed。原r2缺菜单红例已记录；共享contract→外层4注入回复→纠错→保存答冷读→Native r3→反思/下一学习席→冷读通过。1隔离Native动作，0模型，0原房写入。只开放fight语义参数；完整移动求解仍未接。后继真实试跑从相同真实r2副本开始，每学习席1个Native动作，重点观察参数选择/证据解释，不作为伤亡概率或战术优越性实验。

真实后继出现包装歧义：已付费Action返回sandbox内的choice/parameters/purpose/expectedConsequence，缺decision外层；observe.responseFields和Provider外层示例并存导致输入不唯一。修正源提示移除内层清单，只保留完整返回结构；共享normalize对完整且唯一的bare decision无损包装，非空未知字段/混合操作仍拒绝。不重新买答、不改语义。追加定点门只验证真实保存答→当前driver→Native→反思输入与冷读，旧近战/空间门不重跑。真实设计同时出现未执行替代方案比较；本次候选保留未验证，不凭单次骰子判断优劣，也不重复付费重做假设。


## 从接口试跑到策略学习：本次真实假设暴露的边界

首个真实fight设计比较两支Medic的2/3颗攻击骰，但只执行其中一个。即使合法执行，也不能从未执行的另一方案声称比较结果。这是探索协议/评价范围问题，不是多重审核或更多格式纠错能解决的。当前candidate的provenStrategyClaims仍为空，strategyComparisonCompleted=false，原文可读但不可发布。

后续执行合同区分：
1. **单路径探索**：允许尝试并解释实际变化，记录新可用动作、位置/状态改变和意外；只产生观察或待证假设，不生成优越性结论。
2. **条件比较**：探索者先选明确条件、A/B替代操作、目标指标与代价，由Host安排同起点的独立分支；观察期限和对手版本一致。能由同源概率工具回答的期望先计算，不拿单次掷骰推翻概率关系。
3. **随机性**：保留Native可复现随机来源。当前尚未证明跨不同动作具有共同随机数映射，不能仅说“同种子”就称配对骰子；该能力未接前用独立重复样本与不确定区间。真实原房骰子绝不重置。
4. **记忆写入**：Host生成来源/规则版本/地图任务/参与单位/动作/观测范围等结构字段；模型写条件解释、取舍、反例。观测事实、概率估计、未证假设分开存放。单路径也可有用：例如发现墙后可走路线，但不能自动升级为面对所有对手的最优路线。
5. **发布与检索**：两席候选独立；下一学习轮允许检索明确标注的研究候选，实战只读已接受bundle。评价固定新旧版本和历史对手，不让候选修改裁判、工具事实或准出指标。当前尚未实现统一检索/发布，这一节是后继实施要求。

所有实际请求、公开答复、Native事实仍保留；只修工程歧义，不让模型反复为同一已执行结果改写理由。正式三单路/混合评价继续等待现有对局完结。

保存答格式恢复门已passed：真实bare decision逐值保留、混合操作拒绝；外层driver原已付费答→Native r3/Replay→实际反思输入→SQLite冷读通过，0新模型、0原房写入。证据fight-live-v1/format-recovery/result.json。原真实试跑只续保存答，既有两次费用与失败报告保留。


## 后继六验收卡：真实状态差异与有限完整结算窗口

用户目标：从主动沙盒实际交互学习，不能把待结算效果当已实现，不能仅因另一方走了一步就认为本方假设被实验。归属S249 R-D3/R-D5，关联P4经验来源边界，不增完成率。

失败原件：fight-live-v1 的P1反思声称即时移除，但Native事件为pending_defender_casualty；两个学习轮只有P1动作。已付费原件和候选保留，不改写成成功。

- Native Player Projection是事实producer；room-port.apply产生和回执后状态同版本的公开快照；exploration.consume以保存的before投影编译差异；evidence ledger→action/reflection artifact→candidate store/cold恢复消费。模型不填移除数、Supply变化或pending状态。只比较明确可见同一对象，视野消失不当作阵亡，缺字段不补0。旧事件无后快照明确not_recorded，不能追补猜事实。
- 新创建实验可选learner_action_resolved_v1：Host指定本次学习目标动作类型和有限Native动作上限；只在已观察学习方目标动作且原生pending结束后反思。到上限仍未完成时保存action_budget_exhausted与实际覆盖，不能无限续；原有fixed_action_budget和旧断点保持原义。双方谁行动继续完全由Rules指定。
- 首次/保存答/消费后冷恢复共用consume，反思保存同一Host账本；已有Web主对局不调用此沙盒调度，保持不变。完整move/formation仍未接，不称全动作准出。
- 单一工程门：用原r2隔离副本，外层driver注入合法fight→P2伤亡选择→必要结算；检查pending时无移除、实际移除后差异同Native、期间不会过早反思；保存Apply回执丢失→冷恢复一次，不重复Native；另一学习分支验证本人未行动时不能标完成。只测本次窗口和事实边界，不重跑已过PNG/空间/格式门。
- 工程通过后才做真实有限窗口；事实一致性与策略优越性分别验收。只读旧源房，0原房写入，不模拟整场或自动晋升经验。


### 后继六单步发现及处理（2026-11-10）

1. Native 的 `fight` 执行器也负责防守方伤亡选择。旧调度用执行器名识别“学习方已攻击”，会把 `select_casualties` 算成攻击。现保留玩家菜单语义 `choiceAction` 与 Native 执行器两条独立事实，目标动作只比较前者；缺旧语义的事件不猜填。
2. 保存的前缀中P2本阶段已Pass。P1结束激活并Pass后，Native进入cleanup、activeSideKey=null；原调度仍找玩家绑定，错误停止。有限玩家实验应在无玩家行动窗口处结束，明确 `no_player_action_window`、本方攻击未观察、hypothesisProven=false，不能为得到预期结果擅自跨回合。
3. 首轮夹具选错2骰Medic，与真实3骰记录不同；零伤亡并无pending，因此原断言失败。修正为保存的实际3骰路径。之后已证丢Apply答冷恢复一次、pending无实际移除、真实伤亡/Supply差异；旧原件保留。
4. 同一工程门的三次尝试已停并报告。依据用户此前“明确修复后可补一次”的授权，只从第三次保存的ready断点补一次收口/候选/冷读，不重演已过Native动作或发送真实模型。结果在 `build/ticket-23-slice-249-resolution-window-v1/no-player-window-recovery/result.json`；通过前真实新实验不开放。

后继真实场景可以把合法防守选择作为探索目标：目标动作类型允许fight或select_casualties时，必须保留具体选择名，不能把防守反思写成主动攻击。该配置只改变有限学习范围；同一套Native合法性与结算执行不变。若仍没有目标动作，保留未测试结果而不重试扩大场景。

后继六余项通过：`no-player-window-recovery/result.json` passed，1份注入反思、0新Native、0模型；完整原前缀9动作保留，缺未测结论明确，旧P1候选未改写，有限上限/可见性缺失/旧fixed策略/最终冷读通过。新的真实有限配置允许fight与select_casualties两种玩家选择；仍明确区分攻防语义，单次观察不证明策略优势。

真实后继在第8份已付费反思停于invalid_json：整份回复外层多1个右花括号。共享Provider解析器已能无损处理，但沙盒driver漏接。现仅复用该解析器的完整JSON后冗余结束符恢复，截断／多文档仍拒绝；原providerResult不改，syntaxRecovery独立保存。唯一新门用实际已回复断点，经相同driver→candidate→complete→SQLite冷读；不重新发请求、不再执行Native动作、不扩大原结算门。

无损格式恢复门passed，完整原公开文本逐字保留、截断/多文档拒绝，外层driver原回复→正式候选→complete→冷读通过，0模型/Native。实际原试验恢复已退出0，8请求4动作均不增加；细节见live-pilot第8节。后继先补可控假设与完整空间行动能力，不重问同一反思，不自动发布候选。


## 后继七验收卡：在学习方决策窗口形成可控假设

归属S249 R-D2/R-D3，关联T27 P1/P3/P4经验条件来源；只处理新沙盒流程的实际失败，不恢复旧Teach调查。真实第5请求在activeSide=player1时要求player2设计，availableChoices为空；P2提出Marauder未来激活假设，冻结对手却选Medic，实验自然没有测到原问题。红例owned-design-v1/red.json。

新配置designTiming=learner_decision_v1：无假设且当前行动方非学习方时，仅让冻结对手正常行动；到了学习方当前合法菜单时，先设计再决定。Native生成当前窗口、菜单和画面，Host保存hypothesisContext（原state/turn/选择范围），模型仍只给五项公开语义。设计与随后行动复用同一保存观测，不再重复读取另一个时点。不得让学习方控制对手；无玩家窗口时允许未测反思，不跨回合追求支持结论。旧断点默认trial_start_v1保持原语义。

消费端：room-port.observe→exploration.modelObservation/propose→Provider artifact→driver首次与保存答消费→action原菜单→Native→反思/candidate→SQLite冷读。CLI runner显式配置，正式Web尚未接此研究沙盒，不能宣称全产品准出。原假设和旧输出不迁移伪造成新设计。

唯一工程门：已有真实r2隔离副本和保存答作为注入，使用同Room/driver/存储，核对P1设计→P1行动→P2响应→P1反思；第二分支必须先P1冻结行动、后P2在真实伤亡菜单设计，再消费原菜单并反思。P2设计答落盘后模拟停止，冷恢复不重发/重执行；原母房不写，不重跑旧规则/格式/PNG门。通过后一次同入口真实有限试验，只评价本次局部假设是否对准可控制选择，不强求赢家。

后继七工程门首次通过：owned-design-v1/result.json，8注入回复、4隔离Native动作、0模型/0原房写入。真实顺序为P1设计→P1攻击→P2伤亡→P1反思；第二分支先P1冻结攻击，再P2在r3的9项合法伤亡菜单设计→原菜单行动→反思。P2设计答断点后冷消费无重发/无重打，hypothesisContext进入行动、候选及冷读；原母本字节不变。下一同入口有限真实试验配置owned-design-live-v1，不重跑已过门。


后继七真实试验完成：owned-design-live-v1/result.json passed，8真实Flash/575903tokens/4隔离Native/0原房写入。P2假设已对准当前伤亡选择，P1仍设计两次而Host只结算一次；反思均承认未测范围，0发布。两份尾括号工程直接恢复、0再买。详见live-pilot第9节。后继实现必须将控制范围、所需动作/测量、完成条件统一为可执行合同，并接概率与关系事实；当前5文本字段+固定动作终点不足以证明策略比较完整，不允许用模型叙述升级事实。


## 后继八验收卡：动作序列与测量先编译再执行

真实缺陷：owned-design-live-v1 P1要求两次Medic攻击，但Host一次结算即结束；P2要测接战/连续性却没有查询。新配置experimentContract=measured_sequence_v1，模型hypothesis保留五文本，另选experiment.plannedChoices（当前本席菜单语义句柄序列）及experiment.observations（before/after/both和现有语义query）。Host从真实菜单编译稳定动作身份；不让模型填写state/domain/hash。未执行替代臂仍非比较证明。

首次/保存答恢复：设计回复→编译合同并保存→按清单采集before原生查询→Action→当前合法菜单/原生结算→已声明动作全部观察且pending结束，或有限上限/无玩家窗口→保存after测量→反思账本→候选/冷读。每测量单独持久，恢复复用，不重打动作。私有清单及查询仅学习席可读，对手仍按冻结策略反应。旧配置不迁移。

攻击概率采用当前fight选项+模型选定的合法分配参数，由Host绑定原domain；仅允许before测量，直接复用同一个spatial runtime与Native概率估计器，不真实掷骰推算期望。关系/距离/占点采用已有只读工具，允许学习席在轮到对手时读取自己的合法投影；绑定仍由Room提供，不能伪造LegalSpace。未知测量如实入账，不能升级为0/不可能或已证优越。新角色不增加审核和无限查证；可观察事实、概率估计与策略解释独立。

影响：exploration/evidence/room-port/spatial-query/provider-artifact/CLI共用新合同；driver已保存回复消费接口不变。正式对局调用仍不进入研究沙盒。唯一受影响工程门用当前真实r2双席副本及注入语义回复：两次Medic序列不得一次后提前结束；当前概率before→后继输入；P2关系before/after→反思；保存答和测量落盘后冷恢复无重复请求/动作，非行动席不获得行动权限；旧母本不写。先记录原真实缺口，工程通过才新模型试跑，不重跑旧门。


后继八工程结果（2026-11-09T22:56:22.300Z）：build/ticket-23-slice-249-measured-study-v1/result.json 首次运行 passed。11注入回复/4测量查询/7隔离Native动作/0模型/0原房写入；两次声明攻击全部执行，第一次结算不会提前关闭；两次攻击概率走共享Native估计；P2在伤亡窗口设计，relationship前后测量；保存答中断后无重发/重查，候选与冷读一致。当前一次真实 measured-study-live 试跑已启动，未完成前不称策略有效。

后继八真实结果与源修复收口（2026-11-10 07:14:13 CST）：measured-study-live完成11 Flash/1,909,300tokens/7隔离Native/0原房写入，2未验证候选、0发布。P1两次声明攻击均完整结算；P2真实伤亡窗口完成。实际概率unknown暴露冗余目标字段，新增共享melee-probability-query-parameters编译器，唯一allocation目标同时进入估计器和外层回执身份检查，冲突不覆盖。最后余项通过：probability-target-v1/result.json；0真实模型/0新Native动作、复用既有概率与交接证明，保存失败与cold-read。旧试跑unknown不改写。完整结果与代价见live-pilot文档第10节及measured-study-live/report/index.html；候选回用与独立策略效果仍未验收。


## 后继九：本席条件经验跨轮检索（R-D2/R-D3）

缺口：真实measured-study已保存两份候选，但下轮create仅接frozen bundles，driver设计阶段不接受查询，候选未进入下一轮。此次交付是“已完成探索→冻结候选目录→本席按需读→设计/行动后继→保存答冷恢复”，不是自动晋升Skill或已证明策略提升。

字段责任：模型只选经验句柄、summary或evidence及已展示字段路径；Host选择经授权的源探索、固定每席集合、绑定持久来源与读取资格。Native原始观察不让模型重填；候选condition/lesson/limitations始终为未经验证解释，旧unknown不改写。保存原件一次、请求仅给目录，摘要带原观察/边界与原件路径；可精确读原始证据，不默认复制大关系图。

消费者：active-sandbox-experience-v1负责冻结/检索；exploration.create/observe/modelObservation/readExperience首次与恢复同源；agent-driver在design/action接受语义读取并将已保存答消费一次；provider-artifact单独标记historical-conditional-experience，不归native-query-results；run-slice249-fight-pilot用显式experienceSource加载已有完成探索。冻结对手不获得学习方新私有经验；试验中不热更新资产。Web和正式线上检索尚未接此入口，明确保留R-D6。

最小工程门使用真实measured-study候选和同r2产品副本：目录两席隔离、错误/越权句柄拒绝、summary与原件指向同源、unknown保持、一次读取答保存后冷恢复无重买、下一设计请求取得经验、作者提交假设后实际Action请求仍有同席已读经验、旧源/房间不写。先过此路径再调用新模型；真实阶段看模型是否实际查询和改变实验设计，不能预写结论。

后继九工程结果：experience-handoff-v1/result.json 首次 passed；3注入答、0真实模型、0新Native动作、0原房写入。实际设计阶段查旧摘要→查精确旧unknown原件→提交新假设→外层driver到达Action Provider边界；保存查询答冷恢复未重买，下一Action仍拿到同席经验，历史经验未混入当前Native节点。外席集合/句柄拒绝，两席目录分别编译，源房/源探索原件字节不变。此门不声称实际模型会选择检索；真实下一代试跑现已启动，正式Skill发布、Web检索和移动/队形仍未完成。

后继九真实观察新增责任缺口：首设计未查经验正文，依据目录旧unknown放弃新概率查询，并凭印象写入命中/护甲。设计角色尚不允许当前事实查询，是Host角色权限缺口；不以再要求模型写更严谨文本替代工具。设计的read_unit/spatial/attack_probability采用相同readFacts/Native，Host把设计turn映射当前pending观察，保存状态hash；同状态事实交回设计并延续到Action，动作改变后不当当前事实。只有此新增边界通过工程才启动依赖v8的请求；当前v7真实进程继续并保留其负结果。

后继九真实P2停止归因：同一付费答同时给hypothesis与read_experience query；原说明既允许读又要求假设，却只接受单操作，模型的“先有草案再读”被泛格式拒绝。源修方案：只对design中的明确二元形式按类型保留为provisional draft＋query，先持久草案/读事实，回到设计角色显式修订或确认后才提交实验；不丢其中一项、不让工程认定战略结论。其它多操作冲突仍拒绝。用原付费答做隔离外层消费→草案/读取→下一设计请求→冷恢复；零新模型、零Native动作，再本地消费原回复续行。

后继九余项：design-facts-v1一次通过（2注入/0模型/0Native），当前事实可在设计前读取并进入Action，旧设计turn拒绝；design-draft-query-v1原付费答已消费、草案与读取冷恢复通过，末步夹具缺截图依赖，补真实PNG后仅续下一设计请求一次通过（0模型/0Native）。v9保留草案直到作者显式提交。当前原真实P2回复将按同入口恢复，不重买原9答。Known磁盘ENOSPC已保留停止记录，进程退出后空间回升4.3GiB，原454步终局导出已恢复，清理申请仍待且未删任何文件。


## 后继十：本轮证据投影与按需地形原件（R-D3）

真实红例：experience-generation-1 的 P1 反思请求 observationLedger 2,701,457字节；两份关系测量各包含1804地形节点，占约2.54MB。关系边仅2条且完整；不得用截断关系/重算工具解决载体重复。另有将旧unknown误归本轮的公开反思错误，不改写旧原文。

Producer/consumer：Native测量原件→exploration observationLedger→provider-artifact发送投影→driver read_trial_evidence→同exploration原件读者→保存读取→下一同角色请求→候选保留完整原件/冷读。首次、保存答、重复已送达请求及跨trial拒绝都共用此路径。投影只将明确space.inspect_relationships的nodes.terrain移为原件引用，其余数值、关系、精度、限制逐值保留；公开本轮测量清单，不把未查询概率称unknown。模型只选引用和地形nodeId；Host绑定试验/席位/路径。目录分页显式返回下一页，不静默省略。原件和候选全文不改，不自动发布。

唯一工程门用已付费真实反思观察和原事件，先复现重复全文；再经正式driver注入原件读取→保存答中断→冷消费→下一反思请求→候选/冷读。0新Native/0真实模型/0原房写入。核对省下的恰为重复地形字节，反投影逐值相同；所有关系和unknown不改。真实策略收益仍未证，不能靠重问同一反思凑通过。正式Web/空间动作准出不由此门替代。

后继十范围限定：当前仅反思请求采用该投影和只读原件口；design/action现有查询结果保持原行为，不以此声明它们已完成容量优化。读取只接受当前reflection turn，不能跨席、跨试验或在完成后读旧句柄。

后继十结果：evidence-projection-v1/result.json一次passed，0模型/Native/原房写入；原请求2758940→220865字节，91.995%减少，原ledger反投影逐值相等。原件读取→保存答冷消费→下一反思→player2后继与冷读已证，具体8检查见result。不重跑旧门，不宣称策略提升。
