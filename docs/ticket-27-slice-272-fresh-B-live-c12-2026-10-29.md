# P6 新 B：真实生成及作者承诺误拦修复

日期：2026-10-29（Asia/Shanghai）。T27/S272，仍5/6；T23仍33/36，相关余4片。本文是进行中的实际记录，不是完整生成验收。

## 新运行与边界

- 用户明确允许联网现有Flash；产品入口 `/starcraft-tmg-level3/roster-planning/v1/workflows`。
- 新Run：`decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f`。
- [生成目录](../build/slice272-product-generation-v645-KWiKq4/)；初始PID82076正常退出0。
- editable，从空表/无Plan开始；实际请求与准备B逐值一致。Terran Armed Forces对Kerrigan's Swarm，Standard2000，冻结standard-d6-1，54×36。
- 现有deepseek-flash/V2、240秒配置不变；未改官方数据，不导入离线产物，不恢复旧E7Jbhw、原B/209或旧A–F/对局。
- 初始6次均真实成功返回，415,556 total units，Provider累计42.104秒；不是整个任务耗时。费用继续由原运行记录累计，本文没有凭空估价。

## 已发生的请求顺序

| 轮次 | 模型要求/操作 | 实际结果 | 军表/Plan变化 |
|---|---|---|---|
| 1 | 读地图/部署等工具的契约与参数 | 10项精确读取；这里读到的是工具描述，不是执行路线查询 | 无，r0 |
| 2 | 补读场景接口与计分来源 | 新读2项；既有读取保留。Hold Position任务计分来源可用 | 无 |
| 3 | 又请求已交付的工具描述 | 识别无新信息，进入既有“读取结束→决策”边界，没有无限读取 | 无 |
| 4 | 提出3队大Marine、2 Goliath、Raynor、Medic及卡的初步构想，请求Builder审计 | 它明确尚未审计、未提交；但附带的“用中文写Plan”被误要求工具证据 | 无；这不是合法2000分军表 |
| 5 | 用局部作者命令确认中文承诺，保留审计请求 | 同一机械引用要求再次拒绝 | 无 |
| 6 | 只更新核心事实/待选声明，其余旧条目按增量协议保留 | 中文条目仍保留且无引用；达到3次纠错停止 | 无，正式产物0 |

公开理由里提及“已读来源”不等于其内容已经独立审核；能力、预算、部署与未来战果仍由后继工具/审核核对。尤其这时只提出军表构想，不能称写表完成或策略提高。

完整脱敏请求与公开回复由产品保存于生成目录的 `workspace/decision-workflows/<runId>/artifacts/`。本次关键原件：

- 首次构想请求：`18ab9dda999f54d763b1ac98dcef7bc9e083a3759fd7f62d324aa661270dfb9f`；回复：`9aa7b2d768023ada125e6317fcd401fdf17c37b324421194364def856e7d189b`。
- 最后增量请求：`70efb8c0aaea25e857e1cff81c545199db4ee692029242e00ea8a4fe06218cf1`；回复：`e4485a193dd390893405f78d3e105103b4779b09cad41d32a930bf5297e597c6`。
- 原停止workflow SHA256：`d5fd8645bfa6f31498fc3ffeefd5f5bdb3e44edb4a8c89dae257912cff259103`。修复前后原件不覆盖；产品正常续行另存事件。

## 故障和修复

故障为 `decided_here_requires_explicit_owner_decision`：校验器把“作者此刻选择/承诺”的每条记录都要求非空工具引用。输出语言是用户任务约束，并没有需要测量的外部事实；引用数量不应决定这一承诺是否存在。模型正确指出这是格式约束，但老校验没有这种出口。

本次最小修复：

1. 作者意图与事实分开：`decided_here`不再机械要求非空引用。要求公共理由，事实前提仍需真实来源，规则/数值不能靠该标签批准。
2. 提示同步为question-lanes v5：格式/流程指令通常不应生成研究问题；已记录的原条目保留其身份，不删账凑通过。
3. 既有产品恢复器为确切旧合同误拦执行一次付费原回复重验；通过完整原执行器，不自动改分类、补字段或批准Plan。新合同、在途、混合错误、错工作身份不给此恢复资格。

未改Builder、规则、工具计算、比较判据、事实引用校验、必要未知或最终发布门。未提交Git/安装/清理/调用子代理。

## 定点验证

- [3YFdEO RED](../build/slice272-decision-citation-c12-3YFdEO/result.json)：真实最后回复重现中文承诺误拦。
- 首次修后加载因我新增schema说明过长而失败；未发Provider、未写生产。精简说明后才继续，不把失败隐藏。
- [5ctDZz GREEN](../build/slice272-decision-citation-c12-5ctDZz/result.json)：同执行器重验原付费回复到evidence_ready；全部原查询/未知/历史调用/草案保留，0Provider/Native/生产写。负例证实answered_fact无来源、原事实改称choice仍拒绝。
- [FFTnKX RED](../build/slice272-decision-citation-c12-FFTnKX/result.json) → [fPKBGX GREEN](../build/slice272-decision-citation-c12-fPKBGX/result.json)：只测新增恢复资格，不重复上项；旧确切失败可重验，新合同/在途/混合错误/错工作身份拒绝。

以上是具体错误的工程证明，不是战略优化或正式Plan验收。没有重跑此前已通过门禁。

## 首次修复后的续行（历史）

PID92291已从同一新KWiKq4 Run加载修复，普通产品start负责识别已修旧失败、重验已付费回复并推进其后继。原6次不重买、不新建空表、不恢复历史Run。应观察：真实Builder审计→联合提交→Teach与证据比较→最终同产品接受；任何未完成环节不计入正式成果。

## Harness 边界

`harnessLoopUsed=true`；targetGames=StarCraft TMG；本段角色为roster_workflow_strategy_decision，真实工具为初始context/scoring与证据读取；UI浏览器未验。保存公开决策、原请求/回复、费用与失败，trainingTruth=false。若引用修复使必要事实或原事实身份被绕过，应停用该修复；本次对应负例仍拒绝。

## 01:04 新A/B的实际进展和第二处修复

A从准备的固定9支军表启动，未复制旧Plan。目录 `slice272-product-generation-v645-rXHPkv`，workflow `decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12`。已生成初步Plan r1并经Teach修订至r2，event366；15调用690437units，Provider合计134.689秒（非端到端时间）。军表保持固定。当前不是最终Plan：路线必要事实尚未完成，发布门未放行。

B同一新Run到event619/r0：44调用2210482units，Provider合计354.613秒。按实际Native审计记录（非模型自述）：

| 顺序 | 候选变化/实际审计 | 原始卡列表 | 是否采用为正式草案 |
|---|---|---|---|
| 1 | 3大Marine、2Goliath、Raynor、Medic，Core非法 | 3卡 | 否 |
| 2 | 去掉第3队Marine，6支合法1160分 | 3卡 | 否 |
| 3 | 加小Marine、已有队升级，7支合法1750分 | 3卡 | 否 |
| 4–5 | 加Marauder等两个版本均Core非法 | 3卡 | 否 |
| 6–8 | 改成其他“Core中立”构想，仍Core非法 | 空数组 | 否 |

最后作者还提到“采用1160分中间草案”，但结构化 `mutation=null`，所以工程没有替它提交。它也没有采用已审计1750候选；最终理由错误地引用势力基础槽位3/1/0而不是带卡后的容量。原回复确有这些问题，不能归咎于传输漏字段，也不能宣称策略收敛。发现重复后发送SIGTERM，PID92291排空当前操作并exit0；A PID95417此前已因产品无进展自动exit0。

### A实际错误

原方法把 `/receipt/player1/baseId` 绑定为路线的baseId，假定它来自map_deployment。实际baseId是棋子物理底座规格；部署几何不产这个字段。另有独立工程错：编译器检查必填/替代参数组合时忽略声明的绑定。最后付费回复只说“读取合同”，`reads=[]`、`stepEdits`为空，旧映射器却将它提交为原失败方法，触发无进展停止。

最后请求 `9f0397b0fda3af8d09563fb8fa650b4a6e498d33281c3c2fc8dfb829b0e73f38`，回复 `f8a3c01609018de98b3a1086d565c63490ada75fe49b32759551306d15af59f0`。原件均不改。

### 本轮修改及证明

1. 地图编译和绑定后执行共用参数合同，明确绑定可以供应参数，但不能证明源指针存在或实际可达；错误源/未知字段仍拒绝。
2. map_route声明baseId为物理底座，map_deployment明确不返回baseId；纠错角色直接看到相关当前接口，具体标识仍读冻结mapQueries。
3. 空patch在映射层提示实际没有查询/修改，不再重交原方法。
4. builder_audit/builder_branches复用原candidate_context的增量函数。模型明确绑定保存的candidateInput，再给candidateEdits；未涉及的卡牌、单位、升级保留；无效增量返回原错误，不自动换表。完整旧输入仍保留原语义。工程不选“更好”的军表。
5. A确切旧停点仅给一次新合同纠正，不把猜测绑定或空回复重验成成功；新合同/在途/错工作不续授，保留失败/调用/费用。

验证：

- [Lf2qEu RED](../build/slice272-source-inputs-c12-Lf2qEu/result.json)：五项直接错误复现，原生产字节不变。
- [gF1Aoq GREEN](../build/slice272-source-inputs-c12-gF1Aoq/result.json)：只重验上述失败的五项；含保存1750候选的显式删一个单位增量，未改卡/升级逐值一致，错误ID不回退。这里停于注入Builder边界，不声称该测试增量合法或战略有效。
- [SzzhUz 恢复门](../build/slice272-source-inputs-c12-SzzhUz/result.json)：只验证新增A恢复资格/新请求接口/真实状态机单次纠正，旧失败及调用保持；不执行Provider或工具。

上述均0Provider/Native/生产写。旧通过门不重跑。01:04 CST由正常v645产品入口同Run续行A PID15584、B PID15591，待观察实际选择与收敛；新局未启动。正式Plan0/6、对局0/12；不能把定点工程GREEN当正式生成验收。

## 修后真实效果：哪些有效，哪些没有解决

A原停点已越过。模型读新合同后选择round_32mm、round_50mm、round_80mm，分别查询mission-marker-5、1、3，9条真实工具回执均certified_reachability_audit、unknownReason=null。这证明本次修复对实际模型参数选择有效；**不证明第2轮能抵达、控点或得分**。作者实际保留r2，并授权一支单位的throughRound=2到达查证。其缺少entry路径先经真实map_deployment读取修正，后续Native bounded_search_no_witness保持unknown，转准备合法生命周期；没有把未知改写为必定不能到达。event656时31调用2326903units/Provider276.155秒，尚未最终审核。

B修后没有改善到收敛。audit-v7又使用完整candidateInput、tacticalCardRecordKeys=[]，未使用新增candidateEdits；Native仍拒绝Core。立即SIGTERM，排空后exit0，event753/r0，55调用2805071units/Provider446.118秒。当前无正式军表/Plan；原合法1750候选仍保存且未采用。

进一步定位：作者的nextInvestigation只约束“保留1160基案、补840、只用Elite/Support/Hero”，并带着错误的基础槽位容量假设；事实方法角色却在自己选新单位和升级、手算费用、重写卡数组。**这不只是格式问题，而是候选所有权没有在调查边界约束清楚。**新增增量能力解决了工程保留方式，但未迫使角色正确使用，故不能宣布B问题已解决。下一应复用既有rosterCandidateSelection/Builder分支/候选增量协议：作者明确选择基案与修改，事实方法只查选定候选，或执行有界Native候选枚举供作者选择；不让事实角色承担隐藏的写表决策，也不由工程偷偷补卡或择优。

本轮diff涉及地图源合同、工作单编译与绑定、空patch处理、共用候选增量、A单次恢复及定点调试器；没有改Rules判定、军表费用、槽位数、原模型回复或正式草案。B修复仍在进行，A继续新事实边界，正式Plan0/6保持不变。

## 01:16 A场景封装停点与修复

A随后在r2/event741自动停止，39调用3241500units/Provider350.127秒。实际方法要准备hypothetical_geometry的start_of_round前提，再单独执行Native生命周期；最后修订把场景kind、preservePositions、phase、activeSideKey、placements放在参数外层，缺少spec。旧检查因此看到receivedKind=null，却报“场景种类禁止”，纠错又保持了同样的外层结构。

原请求 `42c4c646d7bf43be3d914404a96c44bc4bbcba67189af5d22282723b0df1d2c9`，回复 `e1d5dfc92766feb3d1359bcb0c8e800a714d5094c1b8c7e78a0ecd2767acc21d`。

- [7Ojc2w RED](../build/slice272-source-inputs-c12-7Ojc2w/result.json)：原方法中单个失败步骤复现，不重跑9条路线或原生动作。
- [xSoFGL GREEN](../build/slice272-source-inputs-c12-xSoFGL/result.json)：同编译入口按scenario源schema将无歧义字面字段放入spec，原值/父状态绑定不变；与模型正确给出spec的结果一致。双重spec、动态目的字段绑定与自动lifecycle负例仍拒绝。

不是Host替模型指定场景/阶段，也没有实际执行Native或伪造结果；原付费输出保存不改。仅新增无损协议投影。PID15584已exit0；PID27169于01:16同新A启动，使用既有“未派发方法→完整编译→原回复重验”资格，是否继续以实际结果为准。B保持停点，不再试错续跑。
