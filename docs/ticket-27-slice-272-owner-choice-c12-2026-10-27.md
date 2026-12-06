# P2/P4/P5：先选对实际取舍，再设计实验

## 准出要求

实验必须由一个实际策略选择出发：明确假设、可执行的比较条件、能够区分选择的观测，以及支持／反驳／无实质差别各自如何影响该选择。若观测不能回答所选取舍，设计不能执行。非法场景、缺测、混杂或执行错误不是成功结论，不能记作完成 Teach。实验不保证新方案获胜，但应能检验其所宣称的局部优势。

本项只修“作者提出的比较对象就不真实”的具体缺口，不宣称整个设计／实测／战略采纳闭环已经完成。

## 实际失败

隔离产品证明 FgFdWQ 的真实作者48，在已读取正确冻结资料后，仍将固有 Concussive Shells 反应说成20矿购买项，并要求用反应开关比较投资。旧控制入口允许该自由文本直接申请下一设计。

实际来源分别是：

- Native 能力定义：选择成本0，使用成本1CP；不等于可以购买。
- 现有 Builder 可购买清单：Marauder 的 Kinetic Foam、Laser Targeting Systems、Veteran of Tarsonis；没有 Concussive Shells。
- 清单确有零矿购买项，所以不能用“价格大于0”推断购买资格。

未下载或替换任何冻结材料，未重新计算规则。

## 修改

1. `roster-comparison-intervention-v1.mjs` 从同 Native 状态的现有 Builder 编译清单投影购买资格，能力解析提取为共用函数；不另写规则或价格算法。
2. `roster-comparison-owner-choice-v1.mjs` 将购买、能力使用、位置／行动、参与配置分成来源绑定的选择。购买使用实际 profile ID，能力使用使用原 definition ID。费用由源提供，模型不能提交价格回执。
3. `roster-comparison-redesign-v1.mjs` 新请求用 v2；生产者与恢复消费者以原请求重建同一绑定。历史 v1 原件仍可解释，但不能直接启动新设计。只允许一次显式作者修订，不清旧次数、旧账、旧回复。
4. `roster-hypothesis-cycle-v1.mjs` 通过现有公共 `requestDecision` 交回作者，尊重运行中任务和关闭决策的状态，不并发创建另一个作者。
5. `roster-comparison-grounding-v1.mjs` 向设计审核提供同一绑定的选择／代价。它只是来源依据，不替模型作战略选择，更不证明最终收益。

军表、Plan、原生产A/B及B r23/event12227未改；没有运行Native动作或对局。

## 定点验证及错误记录

仅本次实际缺口，不重跑旧门：

- `slice272-owner-choice-c12-kY5rZG`：真实旧请求被允许进入下一设计，RED。
- `slice272-owner-choice-c12-JAkt6o`：旧请求已拒绝；新嵌套选择校验触发 schema 错误。
- `slice272-owner-choice-c12-Yg4clo`：拆开唯一 kind 后仍失败。根因是本次代码误把嵌套 union 当 Provider 根响应校验；共享校验器规定根必须是对象。
- 改为真实对象层级后，按用户已授权“明确修复可追加一次”，仅未过项在 `slice272-owner-choice-c12-LGOnAT` 通过；已经通过的旧请求拦截沿用 JAkt6o，不重跑。

覆盖真实购买清单、真实1CP反应、真实零价购买的合成actor挂接反例、错单位／未知购买／伪造费用／无变化、能力唯一精确名称兼容、被动能力不可当use/omit、原请求与回执一致性、篡改拒绝、审核同源，以及真实48通过公共调度一次修订。0 Provider、0 Native、0生产写；原workflow逐字节不变。

这些是工程合同证据。测试中的合成策略请求不是模型成功、实验结论或战略优化证据。

## 实际作者验证

在同一隔离产品目录，以 `--source-choice-owner` 验证一个作者节点；原48保留，未自动启动设计或实验。运行入口：`scripts/run-slice272-native-design-owner-c12.mjs`。PID22701已exit0，实际结果为`result-51.json`。

监控更正：前次读取了未及时更新的进程输出缓存，曾误报第286秒仍等待。落盘回执显示49/50/51实际Provider耗时分别14.008、11.264、13.740秒；不能把观察延迟记成模型延迟。后续以ChildProcess终态和实际落盘记录共同判断，不能仅用缓存字符串。

- 49主动否定20矿购买说法，提出实际use/omit选择，但漏了必填choice。
- 50现有局部纠错补上真实Native definitionId，不是Host替填。
- 51是实际来源送达后的正常作者确认，不是另一次格式纠错。作者明确固有反应1CP／零选择费，仍保留未测必要问题，不宣称实验通过。
- 真实结果`7d6ba7bfd9e52f836dd8998a79efbe54995e84a731268b84d74070497144deb9`；原请求`fb29abbc7f64793e7dfdf43c610584473b9662eb3b6780736d3af046d88be6c7`；原回复`a6a1fe6a0df6781000000b135cb7d8f7c71cdba2bb8007168f284d9501c21cdc`。

这证明本次来源选择纠错真实生效，不证明所建议预射击／Medic时序或实验价值已经正确。下一经公共调度只生成r14设计并按同标准前审，仍不自动运行Native实验。军表/Plan未改，正式验收不增。

新增419785 units，已知估算USD0.045035544；该隔离目录累计51次3608933 units／已知USD0.361090908，加旧未知费用。不是账单或项目总费用。49输入452372字符，比48的422719更大；本项未压缩输入，不宣称性能优化。

## P2追加：当前选择与历史方法分层

真实52读取来源，53返回`no_useful_comparison`，没有执行实验。退回内容把“使用／不使用反应”的当前取舍仍解释成投资排名，并继续指责固定9/7；而实际作者51明确说`not hard-coded 9/7 arithmetic`。原拟议方法里仍有需要验证的预射击／Medic时序，不能据此认定整个当前设计要求必然合理；但把旧缺陷当成当前要求，确为本次观察到的错误。

调用52/53共180495 units，已知估算USD0.016739814；目录累计53次3789428 units／已知USD0.377830722＋旧未知。设计结果`783e4c53f0d41110c6fa966c5f90f9074d27de2cbd7ef4e0c702c9d05a13a8d2`，尚非合格实验。

检查实际53输入：当前请求和三个旧／重复大正文同时作为工作输入。P2修复在现有`projectRosterIncomingAuthorContextV1`增加设计职责视图，而非另建调度：当前来源绑定、整个实际当前请求及能力／冻结材料逐值保留；previousDesign、originalTeach、重复作者全文仅在存在实际读取编号时转为历史原件导航。没有可读来源则保留全文，不丢内容。设计者可改合法实现方法但不可换当前选择；历史纠错意见不自动成为当前规则或强制步骤。

定点实际53请求：`slice272-design-context-c12-6V2F8D` RED → `slice272-design-context-c12-Ubz7cK` 唯一GREEN。原请求/workflow不变；来源/编号/可读正文一致；陈旧或缺少选择绑定不能获得新当前权限。该输入段从229217字符到199054字符，减少30163；这是确定性表示结果，未证明整体请求／性能／策略等价。

随后同产品公开设计入口保留owner51的原选择，r14历史不改、次数不清，追加一次r15设计及前审，PID35538已exit0。实际54–58已落盘：设计不再把历史9/7/投资问题当当前硬要求，提出同一8寸局部场景、Concussive用/不用、Native完整冲锋概率比较；Goliath与Medic明确为两臂一致控制，不再安排未证预射击或治疗。设计结果为`d09982aaf770c5de6f99324f37c9bd27477946d573fbbadbae6374807dcdd0cb`。这是输入分层后的实际推进，不是实验已合格或已证明策略提升。

## P3/P4追加：审核规则、假设与结果分层

真实58前审`e9bf8bf13022d3cdd9f47fbd0f9656981f965d237110498807bc1f7ef5c5ed4c`未通过。逐项mechanism_step_5确认IMPACT(1)5+有来源，bounded_executable_design却称同一句没有来源；机制3把“减速预计影响有效冲锋距离”当已宣告测得结果。没有执行Native实验。

`roster-comparison-grounding-v1.mjs` v2明确四种陈述：假设条件、来源规则、预期因果机制、已测观察。规则数值核对冻结原件；可证伪预期不要求先有实验结果；实际概率/伤亡/成功仍必须来自工具。不同审核项不能对同一来源作矛盾判定。`roster-comparison-purpose-v1.mjs`允许旧v1合同下的同一设计一次独立复核，不重写设计、不清次数、不运行Native、不替模型改绿，纠正后不再自动重试。

只运行实际58对应的`verify-slice272-preflight-stage-c12.mjs`：UcrjFy RED→NhoSeU一次GREEN。确认原设计/原句/原选择保留，旧审核不被自动升级接受，修正合同不会重复触发恢复，运行中任务不被重开，原workflow逐字节不变。0 Provider/Native/生产写。未重复任何已经通过的其他门。

### 尚未解决：观测差异不自动等于值得采用

用户要求实验来自能指导策略比较的假设，这是执行前准入标准，不是实验后凑用途。r15当前`minimumDifference=0`及“任意冲锋概率下降都相关”的理由，只能检验是否有局部效果，尚未解释为什么足以消耗1CP；不能直接导出使用政策，更不能导出Goliath/Medic投资排名。现有decision_value义务已经要求阈值与实际代价、原委派取舍和结论边界，下一独立复核必须落实它，而不是只有纠错分层通过就放行。

比较应先声明选择与场合、可证伪假设、可执行观测和不同结果下的真实Plan后果；资源阈值/偏好由战略作者说明，Host不能凭空给胜率或伤亡定价。所有结果都不改变方案或其明确条件性保留依据时，不值得执行。支持、反驳、无实质差异均可形成有效判断；非法场景、缺测、混杂和工程失败只能记为失败/待办，不能冒充成功Teach。结论未确定不代表必须无限实验；工具已有确定性答案时应直接查询，避免实验仅复述规则。

此次未追加真实复核、未启动r16、未执行实验，也未修改原军表/Plan。尚不能宣称有效比较或整体收敛。

54–58共395169 units，已知估算USD0.038836824，Provider分别5.285/13.764/12.392/3.849/13.334秒；累计58次4184597 units/已知USD0.416667546＋旧未知费用。以上为回执估算，不是账单或项目总费用。

## P4实际续接：战略偏好归作者，不让测量角色定价

59–60在同r15上使用修正后的审核合同，真实消除了“来源事实/预期机制必须先实测”的误判。但60又以已列1CP费用为成本取舍充分，结果`353d642fc2ab284edc5ff18f1c5ee1537ff7214bde645642542bc3e5ad7d8162`给了accepted；尚未执行。费用存在不说明作者愿为任意收益支付，所以未将该标签作为执行资格。

修复依`codebase-design`的单一Interface原则，复用现有战略作者→设计→审核，不新增角色/估值算法：

- `roster-comparison-owner-choice-v1.mjs`定义作者tradeoff：适用条件、可接受代价、理由。只是声明偏好，不证明好策略。
- `roster-comparison-redesign-v1.mjs`新设计请求必须带该偏好，原请求/回复和来源绑定逐值传递；旧记录不补字段。
- `roster-comparison-grounding-v1.mjs`投影同一声明，审核核对它与测量/阈值/结果分支一致；缺失或取舍错误回战略作者，不让设计者反复猜题。
- `roster-comparison-purpose-v1.mjs`共享准入即便有旧绿灯也返回`owner_tradeoff_required`；公共执行入口与冷恢复读取同一结果。
- `roster-hypothesis-cycle-v1.mjs`使用既有requestDecision一次回交。作者可以选择阈值，也可以明确局部优先目标与投入资源；Host不替它定CP价格，不以0阈值本身判错，不要求全局最优。

实际60回归：`verify-slice272-owner-tradeoff-c12.mjs`在WHx87A真实RED，修后hve7ca唯一GREEN。覆盖缺作者偏好即拦截、原问题回交、显式声明的原样传递、陈旧绿灯不能追认新偏好、原workflow不变。注入偏好只测试传输，不冒充真实模型或游戏结论。0Provider/Native/生产写；其他已过门未重跑。

真实61–62由公共调度回交作者，非Host补写：作者明确选择指定单次反冲锋场景下，接受1CP代价以换取正的冲锋成功率下降，无下降则保留CP。其论证仍是较简单的局部防御偏好，**不是证明CP在全局上如此定价，也不是强策略效果已验收**。不能继续增加未预定的全局准则，实际优劣由后续测量与Plan采纳检验。

作者结果`a9e4f44a9bfd9b7952d6c5eb596aa5371d4f4e6180e8221051bb412c06343a1e`；原请求`7d6ece6a38f992c934be7f878c21d9272833f117c9e7e2d453cd94aae6cd8b45`；原回复`74d0dda03ce02df07363dd2c72fdc0ffb30e0120559e5b5e892c3f0cd4966d5b`。

63–65设计者读取来源并落实此偏好；66–67独立前审确认控制条件、成本声明与结果分支对应同一局部选择。r16设计`a0acd2bd8cdb5d58a778feb857a16af28ea104d8297364b036d4f8b7f8c45c0c`，审核`17255a38903d137f3f5e4c4c46f86b2e4c1499627418b9c27614a2aa5adb454c`。所有原prompt/公开回复仍在同目录request/reply文件。PID45153/51034终态exit0；无人工改模型结果，无军表/Plan变动。

新增59–67共9次/812748units/估USD0.082247820；累计67次4997345units/已知USD0.498915366＋旧未知费用。不是账单或项目总费用。

### P3真实执行68–75：尚未测量，纠错Interface缺口已修

同一客户端使用`--execute-reviewed-study`，调用原公共`progressRosterProductComparisonV1`及`run.advance`。Native操作只能在私有实验室发生；不得改原生产、军表或Plan。PID53790已exit0，保存`product_failure_boundary`；不是测量完成。68–75共571628units/估USD0.075736818，累计75次5568973units/已知USD0.574652184＋旧未知费用。

| 请求 | 实际行为 | 结果／问题 |
| --- | --- | --- |
| 68–69 | 提交两臂场景、直接charge动作 | 使用0坐标及不符合当前工具接口的参数；未执行Native |
| 70–72 | 读工具说明，修场景参数和反应步骤 | 仍被原编译器拒绝；不能用设计前审代替方法合法性 |
| 73 | 修正第二场景状态来源 | 只修引用，不是实测 |
| 74 | 识别当前setup没有Assault动作，删掉过早动作，只留scene-a准备 | 原比较绑定仍引用已删除的arm-a-charge/arm-b-charge |
| 75 | 公开理由正确提出改为prerequisite、清空观测引用 | 增量纠错schema不允许这一编辑，返回空stepEdits；同拒绝触发无进展停止 |

实际75是接口能力不够：本地纠错只能改步骤；`comparisonBindingEdit=inherit_delegated`仅用于有明确父委派的子任务，而本次顶层方法没有委派。不能要求模型通过理由文字改变一个不在命令里的字段，也不能由Host偷偷把理由翻成批准操作。

修复`roster-work-order-edit-command-v1.mjs`至2.5.0：仅已有显式比较绑定的工作单提供`comparisonStageEdit={stage,observationStepIds}`；允许metadata-only编辑。固定purpose/arm/metrics/participants/assumptions不变，拒绝不存在的步骤、身份越权和与继承命令混用。先合并步骤再检查引用；有读取需求时保留为未确认提案，等待原证据后再提交。原编译器仍核对阶段／实际操作，Native仍判合法性。`prerequisite`不表示已测量或比较完成。旧paid回复按原schema解释，不从75的理由补字段。

实际75定点验证`verify-slice272-comparison-stage-edit-c12.mjs`：jo3mAu RED → dMTSW9唯一GREEN；同一真实工作单仅修改指定元数据，越权/错误引用拒绝，read preparation不提交方法，原请求/回复/workflow不变。0Provider/Native/生产写；已通过的其他验证不重跑。

通过同产品`resumeRoleCorrection`仅给该已修接口一次真实纠错机会，保留全部历史与费用；验证入口新增`--repair-study-stage`，校验实际75及上述门，返回方法后停下检查，不自动推进下一Native动作。

PID60149已exit0，76明确提交`comparisonStageEdit:{stage:"prerequisite",observationStepIds:[]}`；缺少的来源按原流程送达后，77再次确认同一修改，原编译器接受。实际方法结果`4f4f433c4ae08d595aca7e6ea3659e2f3e2e725014067713bc69dbf91e9ce249`；`study-boundary-1793037330115.json`记录`stage_edit_returned_for_inspection`。旧failure和原操作状态仍在failureHistory/noProgressRecoveryHistory，旧费用未清。76/77Provider耗时4.731/4.205秒，新增137372units/估USD0.020158488；累计77次5706345units/已知USD0.594810672＋旧未知。

这证明真实模型能够通过新增Interface修复该编译问题，不是只靠注入字段测试；未执行scene-a、无Native动作、无概率/伤亡结果、无军表/Plan修改。待执行场景仍使用Marine(0,0)、Goliath(-6,0)、Medic(0,-6)、Raptor(8,0)，与有效地图底盘范围及“8寸底盘最近边缘”不能直接等同；不能将模型正文当已测几何。场景工具实际上支持phase/activeSideKey，单位ID作为pieceId也是其公开合同，不能仅凭名字断言接口错。下一应让同Native场景校验/测距给出实际结果，再决定是否需要改工作单；未执行前不补造其成功或错误回执。

## 当前验收边界

### 后继单步：真实场景输入拒绝与自动纠错

新增仅观察用途的`--study-tool-step`：同产品`run.advance(concurrency:1)`只允许一个ready工具任务，禁止Provider调用，随后保存停点；不改产品规则/参数/场景。PID62980 exit0，实际scene-a返回`PREGAME_LAB_PLACEMENT_INPUT_INVALID`，明确指出Goliath x=-6及Medic y=-6，棋盘54×36英寸；中心范围只作必要检查，完整底盘/碰撞/连续性仍由Native检查。真实失败`2e3175fe8a947d9913db013c420a933461b32a775e07355be7dfbba8061776d8`；没有场景构造成功、测距或战斗结果。

产品自动创建同scope的`:scene-a:input-repair`（generation1，ready），保留原失败与未完成问题。PID63586已exit0，实际78–84完成，发现工程缺口后在下一操作前正常停止（`study-boundary-1793037879817.json`，`stop_requested`），不是仍在等待。未重演成功前缀、未重审设计，原生产A/B/B r23不动。

### P3两处来源修复及真实查询

实际78–79去掉负坐标，但仍在地图边缘布置；场景返回失败底盘布局及可恢复分支`8f3ba1f8…`，原件`4326ac7f…`。80–82读说明、提出整组求解，却发生两处工程问题：公开`anchorRegions`说明为单对象，实际解析器要求数组；同题纠错丢了失败场景输出父态，落回原始setup。83–84模型已把数组纠正，尚未执行的请求仍没有父态。

只修改共享Interface及现有状态绑定：

1. `spatial-query-contracts-v1.mjs`将`anchorRegions`描述为数组，与原解析器一致；不放宽解析，不改模型原文。
2. `roster-workflow-state-reference-v1.mjs`从同一当前委派链中、Native登记的失败场景回执提取父态。仅`space.solve_static_formation`且未显式选父态时携带；需明确same-question几何修复权限，冲突拒绝。它只传既定场景身份，不选位置、不认证场景合法。

实际失败回归`verify-slice272-static-repair-parent-c12.mjs`：`wbB110`两项RED → `YDwU6z`唯一GREEN。覆盖数组说明/原非法对象仍拒绝、真实84嵌套委派、原参数不变、明确父态不覆盖、无委派不默认选场景、其他查询不套用、冲突和脱离任务拒绝。0模型/Native/原生产写；已通过门禁未重跑。

PID71676通过同产品单工具入口执行原排队查询，exit0，新增真实回执`05c038d5c4a35e17187edfead37c589bd74fd993110d9d95ad0e6437d603a5bf`：inputBindings实际指向`4326ac7f…`，原生baseStateHash为`8f3ba1f8…`，不再是初态。没有Provider调用、没有改参数或原A/B/军表/Plan。

**实测仍不是有效实验结论。**五单位联合搜索128次，0完整候选；诊断含底盘越界和Raptor跟随模型未放全（某候选最多13/18），且搜索未穷尽。不能宣称不可摆放、冲锋不成立、反应无收益或策略更优。后继`apply-formation`仍引用第0候选，但空集合不具备可应用项；应由正常产品交回方法作者修场景，不能手填位置或提高结果标签。8寸底盘边缘距离、无掩护/无Creep和两臂同态尚未获测量证明。

78–84新增397131 units／估USD0.040070442；至84累计6103476 units／已知USD0.634881114＋旧未知费用。后续本轮回归及实际单工具查询无模型费。这里是回执估算，不是发票或项目总额。

### 实验的策略验收口径不扩张

本次仍只检验已由作者选择的局部取舍：指定反冲锋场合，使用1CP反应对比保留CP，测量是否达到作者声明愿接受的收益；不因固定控制单位存在就排名Goliath/Medic投资。设计、执行和审核沿用同一`decisionTest`，不能在执行后增加任意阈值或要求全局最优。支持、反驳、有效无差别必须对应采用、拒绝或有依据保留的策略选择；缺测/非法场景/工程失败不是第四种成功结论。当前仍未得到这三种有效结论中的任何一种，不能把本次工程修复计作策略改善或Teach收敛。

T27 5/6；T23 33/36；相关 S272/S248/S249/S250 余4片；工程11/12；正式Plan0/6；新对局0/12。必须继续证明实际设计有决策价值、合法测量、结果改变或有依据保留方案，不能用本项测试通过代替。

Harness：`harnessLoopUsed=true`；游戏StarCraft；角色strategy_decision→comparison_design→preflight（实际至r15前审）；工具为现有Builder购买目录／Native能力来源与公共requestDecision/设计/审核入口；无UI或对局轨迹；原实验与原模型记录保留；无训练真值晋级。任何来源身份、比较范围、机制或决策判据错误仍禁止实验。

## 85–111：方法可执行性修复与重复准备停止

本节更新此前停点，不改变r16实验准则：同一合法场景、Raptor至Marine底盘边缘约8寸、未接战、无掩护/无Creep，比较不使用与支付1CP使用Concussive Shells。作者已明确该局部资源偏好；结果只指导该条件下的能力使用，不能据此排名未改变的Goliath/Medic投资。支持、推翻、有意义的无差别均可指导选择；工具失败、无效场景和缺测不算成功结论。

| 请求 | 实际推进 | 结论边界 |
| --- | --- | --- |
| 85–88 | 解释原0候选；同父态扩大搜索区域，39次评估得到6整组候选 | 只证明找到静态候选，不证明8寸场景 |
| 89–91 | 选择并应用整组第0项，查看Native菜单 | `SELECTED_MELEE_CHARGE_REQUIRES_UNENGAGED`：已接战，不能作为本实验冲锋起点 |
| 92–93 | 正常战略角色读取保存证据，要求修同一场景 | 表/Plan不改，未完成比较；新增观察入口只在这个角色返回后停 |
| 94–96 | 构造修复方法，编译发现缺比较绑定；模型正确解释但无法通过现有编辑命令表达 | 真实Interface缺口，无进展停止，不是Teach结论 |
| 97 | 修后模型显式提交比较绑定，方法保存成功 | 随后暴露保存证据误转成不存在的历史work依赖；不是Provider请求失败 |
| 98–106 | 复用97原返回继续；两次参数局部纠错后得到6个Raptor候选并成功应用18模型队形 | 仍须实际检查实验关系条件，静态合法不是冲锋合法 |
| 107–111 | 继续构造未接战场景，改Raptor坐标再次遇到摆放失败并进入纠错 | 未获得两臂概率结果；按重复准备风险，在111完整返回后安全停止 |

### 已完成的两项来源修复

1. `roster-work-order-edit-command-v1.mjs` v2.6.0：仅当原确定性错误为`assigned_comparison_requires_binding`且携带指定purpose，提供显式`comparisonAssignmentEdit`。模型选择arm/stage/测量与观察引用，Host只固定来源purpose；不允许越权改身份或从publicReason偷填。metadata-only patch可执行，读证据后再确认仍保留提案，原编译/Native继续核验。实际96回归`verify-slice272-assigned-comparison-edit-c12.mjs`：`6xKjyW` RED→`9ud7Rm`一次GREEN。真实97使用新操作并通过，源表/Plan及旧原件未改。
2. `roster-workflow-laboratory-v1.mjs`：同scope完整保存`tool:`回执直接形成evidence输入绑定，不再要求其历史生产work在隔离流程存在；尚未执行的fromStepId仍依赖真实前置work。`tool-view:`未扩张为完整证据。实际97回归`verify-slice272-saved-tool-binding-c12.mjs`：首个夹具错误`ZQ7g9G`保留，修夹具后`wE3J54`复现`ROSTER_WORKFLOW_DEPENDENCY_MISSING`，生产修复后`VBm2lb`唯一GREEN。原paid97直接重新入队并执行，没有模型重发或历史工具重演。

两项测试均0Provider/Native/原生产写；未重跑旧门。观察脚本增加`--study-decision-step`及针对实际96已修接口的一次受控恢复，使用同一产品公开入口，不改变战略规则或原请求结果。所有本轮改动尚未提交Git，不安装、不删除、不启动原A/B或对局。

### 当前真实停止状态与下一步

PID88690正常exit0；`study-boundary-1793040182034.json`为`stop_requested`，最后111请求完整保存。`comparisonExperimentAccepted=false`，`strategyImprovementProven=false`，原军表/Plan不变。98–111虽有参数纠错和静态布局成功，仍没有实际满足假设的场景及完整两臂测量，不能继续以新的修复任务ID掩盖重复准备。

下一应先对齐“假设条件→工具约束→Native实际核验”：查清8寸底盘边缘、未接战、反应范围及环境条件是否被工具表达和执行；缺确定性能力就定点补工具，不让模型持续猜坐标。取得有效场景后才运行预先约定的比较，采用/拒绝/保留由同一判据和资源偏好解释。若该实验无法区分原策略选择，应退回重设计，不把未定资产记录当实验成功，不扩写成整场模拟。

85–111新增27次请求、2132777units／已知估USD0.284701848；至111累计8236253units／已知估USD0.919582962＋旧未知费用。费用为保存回执估算，非服务商发票或项目总账。97虽曾在入队阶段退出，其已付费返回计入，不因恢复丢账。

原生产A/B和B r23/event12227不动；T27 5/6、T23 33/36、相关余S272/S248/S249/S250四片、工程11/12、正式Plan0/6、新局0/12不增。Harness记录的是共享编辑/输入绑定实际可用性；不将本轮工程GREEN晋级为策略或训练真值。
