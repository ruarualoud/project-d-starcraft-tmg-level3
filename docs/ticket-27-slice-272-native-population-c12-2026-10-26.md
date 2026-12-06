# P3：完整 Native 冲锋分支的只读概率汇总

2026-10-26 20:20。Ticket 27 / Slice 272。**仅工程能力验收，不是有效战略实验、正式 Plan 或完整 P3/P6 通过。**

## 对应的实际缺口

旧设计 r9 要判断减速反应是否降低冲锋成功机会，却限定两臂冲锋成功，再测已发生的 IMPACT。该设计不可执行，旧前审绿色不是有效准入。上一项已阻止缺观测域/固定结果的准入，但工具当时只有单次 `chargeSucceeded`，没有完整概率汇总。

具体保存来源：`slice272-native-design-owner-c12-FgFdWQ/workspace/decision-workflows/native-design-owner-c12/artifacts/`。

- `c044f7e4…`：真实 Native 冲锋声明，1D6，条件输入为 4。
- `2d8db6a4…`：它的真实后继冲锋成功；不是六种骰子全部成功。
- `413ce904…`：原 r9 不合格设计，保持原件，未执行。

“有指标”不能替代“能回答选择”。概率也只是一个策略依据：原设计的合法干预、成本、场景相关性及决策后果仍须成立，不能用本工具自动批准设计。

## 实现

新操作 `summarize_native_outcomes` 在同一产品工作单编译器/执行器注册，只引用已有 Native 回执，不执行新动作，不填入模型猜测的权重/结果。

输入：精确的投骰前根状态、冲锋单位、单一目标、各条保存回执的证据号或前置步骤引用。

执行检查：

1. 来源是完整 Native 已执行动作回执，完整性与相同源状态/规则/军表/候选上下文成立。
2. 从根到终点组成连通无环分支；没有不相关记录或遗漏的未结算叶子。
3. 同一个父状态只允许同一个行动；随机分支使用 Native 的 `fixed_roll_sequence`。
4. 按有序骰子组合检查取值、去重及完整覆盖，不将缺失结果补零或按已有样本重新归一化。
5. 每条路径恰有一次指定单位的冲锋声明，终点是同 Native 测量器认定的单目标 `charge_succeeded` / `charge_failed`。
6. 精确有理数按条件概率逐层累积；共享后继仍保留各自概率质量，不把最终状态数量当均匀样本。

结果 `chargeSuccessProbability` 进入同一测量目录、设计 v3 inference 与比较器。两个完整概率可比较；单次冲锋、待结算、缺分支不能冒充总体概率。只读汇总不复制规则公式、不重新寻找路径、不把有限求解失败当不可达。

当前随机律范围为 Native 固定序列的独立均匀骰子。不是任意分布/抽牌/整场模拟，也不是最优行动策略搜索。IMPACT 期望及累计伤亡没有通过此项被宣称支持。

## 定点调试与证据

命令：`node scripts/verify-slice272-native-population-c12.mjs`。

| 记录 | 实际结果 |
|---|---|
| `build/slice272-native-population-c12-BWerQG/result.json` | 夹具误以为历史原件有外层 value；读取失败，非产品 RED |
| `build/slice272-native-population-c12-QmgrXz/result.json` | 正确读取后，复现实际缺口：产品目录没有 chargeSuccessProbability |
| `build/slice272-native-population-c12-1biqGk/result.json` | 实现后的唯一 GREEN，未重跑其他已过门 |

GREEN 覆盖：

- 真实 D6=4 样本返回缺 5 种结果，概率保持未测。
- **明确注入、非真实 Native**的完整六结果集合汇总为精确 3/6=1/2；不获策略批准。
- 漏骰、重复来源/骰子、未结算叶子、从已投骰后态开始、来源完整性破坏、候选上下文不同、同状态换行动、断开的分支均不输出概率。
- 比较器接受完整概率；拒绝把实际单次成功冒充概率。
- 同产品编译器解析前置依赖；执行器保存汇总结果；能力目录和设计编译使用同一个测量定义。

所有检查 0 Provider、0 Native 动作、0 原生产写、0 新费用。原 workflow 字节未变。注入数据只用于通信/算术验证，不作为游戏经验或策略证明。

## 修改文件

- `packages/roster-strategist/roster-native-population-v1.mjs`：新只读分支汇总。
- `roster-measured-comparison-v1.mjs`：真实完整概率来源和比较支持。
- `roster-comparison-execution-question-v1.mjs`：增加完整原生概率推断类型。
- `roster-workflow-laboratory-v1.mjs`：编译、依赖引用、执行、能力发现接线。
- `roster-tool-proof-scope-v1.mjs`：能力边界及未解返回。
- 上述专项脚本，以及 CURRENT_WORK、根 TASKS/PROJECT_MEMORY、本报告。

## 仍缺什么／下一步

1. **真实完整分支证据**：当前仅有旧条件样本；新工具没有凭空补齐。需要在隔离产品实验中由 Native 验证各个结果，包括反应与合法位置。不能重演原生产或补造回执。
2. **有决策价值的真实设计**：同合法初态、改变真实行动、保留资源代价；判据能影响实际军表/Plan选择。旧 r9 三轮已停止，不把新增工具当成旧设计自动获批，也不追加第四轮盲重试。
3. **真实决策闭环**：有效比较→作者采纳/有依据保留→实际提交→受影响审核。概率差异本身不等于值得付 CP，更不等于全局更优。
4. P0–P6 最终生产、六项完整能力证明、中文逐步报告及约定对局组仍待。

已定位可复用的真实产品 Native 工程入口：`scripts/probe-slice272-single-unit-temporal-c04.mjs` 的冻结源、同 Runtime V1/V6 与 lab 组合；它只是参考构造方式，**未执行该旧脚本**。新试验应复用同规则器，不能把旧完整时序试验重跑成这里的概率证据。

原 A/B、旧 B r23/event12227 和对局保持停止；无模型第四次设计请求、无安装/删除/提交/推送/子代理/数据刷新。T27 5/6、T23 33/36，相关剩余 S272/S248/S249/S250 共4片；工程11/12、正式Plan0/6、新局0/12不变。

## 20:50 实际 Native 可用性证明与来源修复

这不是运行旧 r9，而是隔离验证真实工具是否能提供完整测量。入口为`probe-slice272-native-population-c12.mjs`，同产品工作单编译/执行与Runtime V1/V6，冻结源458243f8…、根场景de821cb8…。实际Raptor为18模型、Speed5；没有采用旧文字的12模型/Speed9，也没有把锚点坐标差当底盘间距。

| 记录 | 结果与后继 |
|---|---|
| `build/slice272-native-population-proof-c12-LFNCVu` | D6=1声明成功，队形unknown；Native拒绝distance_shortfall，保持未测，未伪造失败 |
| `…-nK5cCq` | 恢复脚本把实际骰子读到chargePlan而非nativeEvents，夹具错误、0新Native；已按原件纠正 |
| `…-MryavK` | 复用成功声明，仅捕获失败查询；24候选全部为SELECTED_MELEE_CHARGE_UNDECLARED_ENEMY_ENGAGEMENT，0新Native |
| `…-JLBt8W` | 修后唯一实测exit0；复用原D6=1声明和旧D6=4完整分支，新增9Native动作，六种骰子均合法冲锋成功，同产品只读聚合成功 |

根因：候选生成避开物理底盘重叠，却未在放置每个模型时排除未宣告敌军的接战范围。规则器正确拒绝，有限搜索耗完不能据此认定冲锋不可能。修复位于同一`legal-formation-search-v1.mjs`：以Native接战图的单模型只读投影筛候选，不另写距离/高差/墙判定、不更换目标；最后完整路径和全18模型队形仍由原Native实例化/应用验收。D6=1修前24次全部拒绝，修后找到1个真实合法方案，不能再把此例标作距离失败。

实验室和snapshot query service新增既有后端诊断回调透传。计数/失败码只进后端诊断文件，不改变模型输入、回执或规则状态。探针支持恢复指定目录中的实际成功前缀，不重新执行成功动作；已通过的其他门没有运行。

JLBt8W汇总：12份实际动作回执、1个完整1D6节点、6个已结算终点、`chargeSuccessProbability=1/1`；0Provider/0新模型费/0对局，sourceUnchanged=true、originalWorkflowUnchanged=true。旧D6=4恢复而非重演；D6=1行的`reused:false`表示整支不是全复用，`chargeStepId:retained-charge-1`明确其声明实际已复用。完整条件和原件见`source.json`、`step-*.json`、`retained-prefix.json`、`mutation-proof.json`和`summary.json`。

**只证明基线场景工具可用，不证明减速后的结果、资源是否值得支付或任何策略更优。**下一步由战略作者按当前能力提出可区分且有实际决策后果的设计；不自动放行r9、不补造干预或Plan结论。原A/B和B r23不恢复；正式0/6、新局0/12及相关余4片不变。

本轮补充修改：`scene-query-service-v1.mjs`、`pregame-scene-laboratory-v1.mjs`（诊断接线），`legal-formation-search-v1.mjs`（Native端点接战约束），`probe-slice272-native-population-c12.mjs`（真实证明/恢复）；未修改Native规则实现。没有新UI/模型决策/经验晋级证据。

## 20:58 真实作者交接：已请求重设计，但提议不批准

`run-slice272-native-design-owner-c12.mjs`新增`--native-population-owner --owner-only`，强制使用已有隔离目录和已完成实际Native能力证明，不重置旧21次记录、不进入设计或Native执行。该入口只是使用普通产品requestDecision；新输入不宣称IMPACT累计期望已实现，也不把工程基线当策略结论。原旧r2退回报告仍标为历史，不能用它代替最新设计问题。

实际FgFdWQ第22/23请求：前者85012输入/2071输出，后者90818输入/2071输出，合计179972 units，估USD0.018021684；目录总23次/1472132 units/估USD0.152235486，旧未知费用保留。PID19000 exit0，原生产workflow字节保护通过。第二次是引用未读后的产品自动来源补读/作者确认，不是格式修复。

`request-23.json`的exact_read_results确实送达第14项Marauder完整原文：Concussive Shells是Assault Reaction、1CP、购买费0/0；20/40矿属于Laser Targeting Systems。实际作者结果`0afcbdd2…`（`owner-result-23.json`）仍重复“未读正文”、购买升级，并建议“按臂声明charge-success assumption”。所以不能把source已送达或redesignRequested=true当作事实/策略正确。当前只证明新能力与完整草案实际交接，**不能执行该提议、不能认为比较已成立**。

作者提出的是r10委派；r10设计本身尚未生成，也未独立审核/执行。后续必须使用当前原始选择，绑定真实合法干预和代价，让成功/失败由Native产生，不允许把它们作为可任填假设。当前提议中的混合机制、测量终点和决策后果还须按同一标准确认；不能靠把旧长文本原样再次送回“确认”期待纠正。

无新军表/Plan提交、无对局/经验晋级；原A/B及旧B r23继续停止。下一次工作从这一明确交接与设计约束继续，不重跑本次六结果工具证明。

## r10真实设计与前审：正确拒绝，尚未形成有价值的实验

证明入口新增`--design-after-native-population`：只续接同隔离目录已完成的作者23与真实Native能力证明，不重复owner，不执行Native实验，不恢复原生产。记录`native-population-design-continuation.json`限定本次一次设计/前审；原历史、费用和轮次不清除。

真实24–28请求完成，设计`4e1cee989f892e9ec3189cdc66fbf5186758d6dcceef25a21d926dd5dff3e4f7`、审核`3af9a22431ee28566a2a8db8d61f055b71c06cbc0404b01702cfefd78cb4c7f4`；`result-28.json`为`preflight_not_accepted`，进程终态。新增288117 units/估USD0.029677548；该目录累计28请求1760249 units/估USD0.181913034。未知旧账保留，估算不等于服务商账单。

作者已把Concussive Shells改成实际1CP反应而非20矿购买升级。但设计仍共同预设冲锋成功，只测已成功后的IMPACT，排除了减速改变冲锋成功率的机制，无法回答原策略问题。文字要求一个模型损失差即可改变选择，却配置inclusive tolerance=1，计算会把差1归为无实质差异。前审对bounded_executable_design和decision_value正确拒绝；frozen_context/army_baseline通过不是整体通过。

真实请求的`fixedMeasurements:[]`与正文固定成功矛盾，说明目前仅靠作者自报不能完成因果准入。共享目录/类型/概率能力虽已实现，来源绑定干预与测量依赖尚未实现；本次没有新增这一产品改造，没有追加r11。未执行有缺陷的实验，亦没有产生新Plan或策略优势证据。

用户澄清后的验收要求：实验必须先给出具体可选策略、可证伪假设、与机制匹配的对照/指标和结果如何影响选择；负结果与无实质差异可形成条件结论，工具缺测/设计无效只能记为失败或延期。任何结果都不影响实际选择的题不执行；不能以可归档未定为由准入无决策价值实验。审核沿用执行前同一比较定义，不事后另换题；合法性/工具错误仍须修，不能以战略未定豁免。

`harnessLoopUsed:true`；promptPackRoutes为战略作者→实验设计→设计前审；本次工具为保存来源读取，无新Native/UI/对局/经验晋级。真实证据来自request/reply24–28和result-28，不是字段注入证明。原A/B与旧B r23保持停止，正式0/6、新局0/12，相关余4片不变。

## 原20:20 Harness记录（仅指纯汇总门）

`harnessLoopUsed:true`；目标 StarCraft；角色为事实方法/策略设计/决策消费者，未调用角色模型。新增同产品工具只读汇总，原生来源保留；本轮无 UI 或新模型决策证据、无记忆/训练晋级。若源身份、覆盖或终点不成立，降为未测并返回方法负责人，不输出零或批准策略。真实用户可用性仍待实际完整实验与 Plan 使用证明。
