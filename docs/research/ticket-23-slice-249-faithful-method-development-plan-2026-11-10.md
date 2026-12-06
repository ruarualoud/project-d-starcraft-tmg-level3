# T23 / S249 原方法能力补齐开发计划

## F6最终工程准出（2026-11-10T19:11:11.503Z）

四路整链4/4：RW、RS、RMV、RH均passed；RH双席8方法阶段、2次独立评价/选择、完成后冷读取/整包回滚通过。正式Web/CLI、同任务OS租约、来源域与训练/选择/最终分离、现有Registry研究整包注册均有独立通过证据。VISTA配置重叠错误已前移至产品创建入口拒绝；错误夹具原件和已完成前缀均保留。详细证据和局限见ticket-23-slice-249-f6-engineering-report-2026-11-11.md。

F1–F6按本版适配范围完成工程，不等于原论文效果或全场策略提升；F7真实生产定义尚未注册，等两局终局与来源审查后按ticket-23-slice-249-f7-startup-handoff-2026-11-11.md执行。全应用tsc旧错误未处理，Expo构建和新入口实视通过。


2026-11-10。先完成两局原房恢复，再按本计划施工。T23仍33/36，剩余248对局、249复盘、250汇总验收；四路完整工程准出0/4。原流程图是现状报告，不代表下列能力已完成。

## 续跑结论

两局失败均为已落盘的DeepSeek HTTP500，约19秒，无有效回复、费用未知；不是已证规则/格式/额度故障。原恢复入口已有provider_upstream_failed显式续跑处理，本次无需修改产品重试政策。11月10日10:25Z恢复同一v4目录，达拉姆r13→15、Daybreak r14→16，保留原Plan、记忆、查询、费用，R2初始化停点不变。证据：build/systematic-repair-20261110/round1-restarts/upstream-500-recovery/{before,launch}.json；实时状态在其上级run-status.json。若再次停下，按实际故障归属处理，不盲目重发。

## 固定边界与真实目标

- 同一产品Rules、合法动作、底盘几何、骰子、信息权限和评价指标固定；研究分支调用现有产品，不在沙盒重建规则器。
- 可优化长期经验、Skill、检索策略及VISTA策略执行钩子；后者包含查询/计划/技能组合/恢复策略，不获得修改Rules、凭据、对手私密记录或裁判的权限。
- 工程绑定引用、数值来源、版本和状态；模型选择目标、方法、语义内容和理由。次优策略由实测评价，不由文字审核否决。
- 三条方法RW/RS/RMV和混合RH各自从相同基线开始。R0是不学习对照。学习轮次内对手资产固定，下一轮交换学习方，避免把同时变动的对手当固定环境。
- 保留开发/选择验证/最终测试分离及对局祖先隔离。完整自主轨迹评价优先，短窗口只说明该窗口，不能冒称整局胜率。战报2的120气/工程污染标签保留，可用于诊断，不能作为未污染晋升证据。

## 原始来源冻结

|方法|原始材料|本次版本与使用原则|
|---|---|---|
|WikiSkill|https://arxiv.org/html/2608.27454v1|按论文方法/附录实现；尚未核实作者发布运行仓库，不能称使用原作者代码|
|SkillOpt|https://arxiv.org/html/2605.23904v2 ; https://github.com/microsoft/SkillOpt|固定ccfdcdf7ab50456e2556200499f2bccf1e1b43b2；优先保留原optimizer、EnvAdapter和配置，记录相对论文新增选项|
|Memento2|https://arxiv.org/html/2512.22716v3|实现检索策略数值更新；无已验证同版作者runtime，不把Memento-Skills当同一算法|
|VISTA|https://arxiv.org/html/2610.35051v1 ; https://github.com/AgenticEI/VISTA|固定62eab4e6c4d6b413a7a8d653fe6e9ba1f5c50486；适配游戏环境，保留主动探索/自主评价分离；不宣称复现原机器人分数|

所有算法参数、源码差异与评价范围写入实验清单，不以当前GitHub main静默替代冻结版本。数学优化允许使用；对手变化不满足原理论前提时不宣称其收敛保证。

## 七项交付与验收顺序

|项|具体交付|依赖和代码位置|完成证据|
|---|---|---|---|
|F1 边界与源版本|本计划、原版版本清单、四路修改面/消费端对应表|沿现有strategy-skills与产品分支，不另造Rules|本文件与method-source-lock.json；文档项不增加四路完成数|
|F2 WikiSkill|a 多轮按需读取索引/Wiki/原轨迹，单Skill修改或保留；b 新Skill创建和完整知识维护；c 选择验证、拒绝时保留Wiki、下一局只读Skills|现有postgame-scenario-review-runtime-v2、learning-assets、evaluation-bundle、version-selection及正式入口|外层start/advance→真实存储→后继；已存答/已读资料冷恢复不重复调用；多项乱写/未读引用/隐藏集拒绝；有效晋升与保留两分支|
|F3 原SkillOpt|对接原EnvAdapter；rollout→分批反思→分层聚合→排序与更新幅度→编辑→选择；拒绝缓冲和跨epoch慢更新|原optimizer通过协议适配现有product branch/Provider，替代泛化discover/judge/propose冒称RS|保存/注入回复走原调度，失败/成功批次、拒绝反馈及下一epoch可达，原算法和适配差异报告|
|F4 Memento2数值检索|状态/案例特征，Parzen先验含不检索，KL检索策略，Q/TD更新与慢记忆；版本/学习反馈轨迹|postgame-experience-memory及query_memory消费者；真实结果回流，不用LLM口头分数替代|已知小例数值、零/极端值和归一化；正式查询→选案例→动作反馈→下次查询→冷读；无反馈不伪学习|
|F5 VISTA策略执行进化|可版本化策略钩子/技能组合候选；诊断与主动探索；冻结候选后独立自主评价；谱系/失败候选保留|active-sandbox、paired-product、online-agent策略钩子；原VISTA循环适配，不编辑Rules|探索过程不能操纵独立评价；同任务种子矩阵完整后选择，持平保留；正常/错误/恢复实际消费|
|F6 混合与产品整合|RH自有Wiki→探索→经验/Skill/检索/钩子联合候选；双边交替学习；正式Web/CLI统一入口|统一资产/作用域，复用F2–5及产品工厂；绝不偷读其他实验新资产|四路各一份整链工程记录；联合更新/回退，跨路/席位隔离，新局消费者读到正确版本|
|F7 真实效果与交付|R0+RW+RS+RMV+RH真实试验，逐步中文prompt/产物/工具/费用记录、策略与性能对比、最终图文报告|全部相关工程门通过后；已有两局到R2先审核，其余实验使用合格数据|区分工程可运行、方法忠实度、策略有效性；有依据保留原版是有效结果，不强求赢家|

先F1→F2；再F3和F4→F5→F6→F7。每项完成立即更新此表和TASKS，不把代码条目数当用户功能完成数。F2a可独立验收，但F2整体在b/c未过前保持未完成。

## 当前施工验收卡：F2a

问题：现RW提案一次获得全部Wiki正文，缺少论文要求的自主多轮查阅，且可同时编辑多个Skill。不是已有对局运行错误。

生产/消费：Wiki stageWiki→readWiki/可见development原件索引→新导航请求编译→reviewer.propose选择read/edit/retain→Host编译读结果或单Skill编辑→原propose候选编译→stageReview→现有评价候选。完整包/裁判/Rules不变。首次调用、保存回复后恢复、读结果已提交后恢复必须用同一个外层advance。旧保存的一次性协议仍按旧版消费，新模式显式版本化；不把旧记录伪升级。

模型只选已列明的页面/Skill/轨迹句柄与编辑语义；Host负责真实来源、路径、父版本、内部callId、状态。读取资料按需交付，未读正文不能当作已读来源；重复读取复用结果，重复无进展保留断点，不把它变成继续买同一个请求的无限纠错。保持明确retain出口。

一次定点功能门：复用build/ticket-23-slice-249-input-assets-v1/seed.json中的真实来源和已过Wiki回复（不重放旧Wiki工程门），从外层新模式启动，注入read→read→edit，故障注入在已保存答/读结果边界，冷启后直到asset后继；另验证retain、非法/隐藏handle、跨Skill编辑与重复无进展。0真实模型/0Native，不创建房间库。输出每步实际prompt/公开回复、来源和最终差异；通过后不重复运行。

## 早期状态（已由下文完成记录替代）

- F1：设计与来源版本固定完成，非产品能力完成。
- F2a：已通过。同产品start/advance→按需读取→单Skill修改/保留→候选后继、两处冷恢复、隐藏引用/跨Skill拒绝、重复无进展与在途已存答恢复，6组检查一次通过；证据build/ticket-23-slice-249-wiki-navigation-v1/result.json。0真实模型/0Native。F2b中新Skill创建→评价包→正式产品Planner/查询已过（见同日wiki-product-capabilities报告）；跨轮知识维护和F2c评价保留→下一代回用已完成同产品工程验证（见同日报告追加）；正向晋升和完整自主评价矩阵仍未验收，F2整体未完。
- F3–F7：待做。SkillOpt原版接口/聚合/排序/许可已按固定commit保存31KB只读参考，未安装或执行，不计F3完成。四路完整准出仍0/4。

F2c追加：预登记场景×种子×重复矩阵、match_end真实终点、完整范围聚合、版本选择与正式CLI已经通过4组产品单步及CLI读取。2个新隔离Native Pass、0真实模型，验证动作上限未到终局时保留基线，以及已保存首臂后的冷恢复不重跑。详evaluation-matrix-contract同日报告。合格正向选择和完整真实自主矩阵仍待；F2整体未完。两局第一回合审查未发现新明确工程High，均保留R2初始化停点，详ticket-23-slice-248-two-round-one-audit-2026-11-10.md。

## 当前施工验收卡：F2b 新策略单元

发现现行对战路由只取总规则/本族/对抗三个固定身份，单纯创建文件不会被Agent读取。新增Skill采用独立procedure类别，保留三个基础Skill的完整性；Host根据已读依据Skill确定适用势力/对抗、规则来源和依赖，不让模型填写内部绑定。创建只产生隔离候选。沿同一个V2提案外层→learning-assets.createdSkills→evaluation-bundle→current-product-strategy-routing与live-provider的共享procedure选择器，直到真实Planner/Skill查询正文。旧保存协议v1仍可读取，创建协议显式v2。旧online-strategy-registry的接受发布接口及Web选择仍在F6，不能称已上线发布。

唯一新增门：利用已过F2a保存Wiki/读材料，不重跑其门；新模式创建→持久候选→评价包→现行产品路由和实际LiveDecisionPort请求/查询；原候选保存后父级未收尾冷恢复、未读依据/跨作用域/重复身份拒绝。模型回复注入，规则器不替代，不重复房间前缀，不调用真实模型。

## F2b 知识维护与跨轮读取验收卡（2026-11-10）

缺口：第二轮Wiki有第一轮来源引用，但提案导航只列本轮development轨迹；旧主题被同名覆盖，缺显式关联、合并与矛盾记录。首次、编辑、保留、恢复均由同一Wiki资产服务与V2外层消费。

模型选择主题内容、旧主题句柄和关系（关联/矛盾/合并）；Host绑定主题身份、来源和修订序列。知识正文只作为研究解释，矛盾不会被工程判定谁正确。合并保留被合并主题的历史，不删除原观察。当前与历史原件通过显式导航读取；历史源必须来自同范围祖先review的development episode，缺源明确返回不可用，不能用新材料代替。

实现：Wiki行保存引用原件的最小页面；旧行通过sourceReviewId读取同范围旧review（只读）；readWiki返回索引/关系/修订日志，readWikiSources供导航按需读取。继续传模型前不注入全部历史正文。旧一次性协议保留，新维护接口按显式版本启用；保存答和Wiki已提交但父任务未收尾复用原答，拒绝跨路与隐藏来源。

一次红绿：构造两轮真实来源的隔离产品review，先复现旧来源不在第二轮导航；修复后继续外层维护→历史原文读取→保留候选→冷恢复。另覆盖合并/矛盾关系、未读/隐藏/跨作用域拒绝与缺源报告。仅用已保存/注入模型回复、0真实模型、0Native、0原房写。通过记录不重复执行。评价与下一代选用为F2c，独立记录完成状态。

## F2c 选择后下一轮的接线卡（2026-11-10）

当前独立比较和整包select/rollback已存在，但没有把选出的Skill和持续Wiki一起自动交回下一轮Wiki→提案入口。新增Wiki continuation产品服务：读取已保存selection及其真实配对候选→验证选择来源→持久记录Wiki影响→Host装配下一review（采用选中整包、原Wiki，不接受调用者手填targetSkills）→同V2 advance。评价原始局面与隐藏细节不进入Wiki，影响记录只含结果类别/评价范围/版本。独立评价拒绝候选时保留旧Skill但继续保留知识；不能强迫晋升。

唯一验收复用joint-memory-product已通过的Native配对/独立评价/保留结果，不重跑两臂。以现有真实selection进入新产品续代，验证下一轮实际Wiki和Proposer收到正确版本；在影响记录已写/父级未收尾处中断后冷恢复，无重复评价、Native、真实请求。实际无新候选晋升证据，正向选择与完整自主矩阵保持未验收，不能关闭F2整项。正式Web/CLI统一入口归F6。

F2c正向补验完成：`wiki-positive-selection-v1/result.json`三项一次通过，真实Native Pass对比合法Marine进场，候选整包实际交下一轮Wiki/Proposer。0复盘真实模型，2隔离Native。F2工程能力现已覆盖晋升/保留；真实自主矩阵效果归F7，正式入口归F6，四路0/4。下一F3直接适配固定版原ReflACTTrainer，来源55文件Git blob原字节核对，未安装。

## F3 完成交付（工程范围）

原版55文件未改，原Trainer两epoch/4step涵盖1接受3拒绝、聚合/排序/拒绝反馈/慢更新；真实产品分支策略回交、Provider全文/16384额度/用量、已存结果与进程锁恢复分别通过。最终同一原Trainer整链穿过正式Provider网关与Native完成1step，3隔离Native、1外部注入答，候选未改善指标被保留基线；0真实模型、0原房写、冷读0重演。详skillopt-original-engineering同日报告及build/ticket-23-slice-249-skillopt-integrated-engineering-v1/result.json。F3工程完成，真实效果F7/统一入口F6未完成；四路整链仍0/4。下一F4 Memento2数值检索，先合同与定点工程。

## F4 当前交付（局部工程闭环）

数值6项、原生历史反馈5项、实际Planner→Action→1个新Native→反馈→下次检索→冷恢复4项通过；0真实模型，0原房写。修复数值极值归一化与-0冷读表示；一次注入夹具空字段失败单列，不当作策略或产品失败。详ticket-23-slice-249-memento2-engineering-2026-11-10.md。当前特征为有限聚合量；完整空间/视觉特征、VISTA、统一入口与真实效果仍待F5–7，四路0/4。下一继续F5，第二回合两局结束后先检查实际异常。


## F5 完成交付（2026-11-11，有界适配工程范围）

真实历史/PNG→主动Native诊断→冻结策略程序→实际Planner/Action→独立矩阵→保留/谱系→冷恢复已过5项，3隔离Native、4份对战Provider注入、0真实学习调用。剩余6项操作/父级/评价故障恢复与实际任务点绑定一次通过，0新增Native。详ticket-23-slice-249-vista-engineering-2026-11-10.md。当前为有界声明式查询/条件策略，不是原版任意Python Harness进化；skillOrder是建议，无active_unit选择器。只证明工程链路，策略效果及完整自主矩阵仍归F7。下一F6四路整合与两席交替、之后F7真实实验；四路整链仍0/4，T23仍33/36。
