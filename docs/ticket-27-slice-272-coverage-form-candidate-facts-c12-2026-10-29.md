# T27/S272：审核分类表与候选事实交接

对应新流程 P1/P2/P5/P6；不改变六项能力的最终验收数字。

## 实际停点与修改

### A：审核表单与语义校验不一致

同 `slice272-product-generation-v645-rXHPkv`，event1770/r2：来源审核三次修补仍缺授权观测的 `dataQuestions` 分类。最后原文已解释条件见证，甚至说自己逐字保留问题，但实际把它翻译后放进 publicReason，分类数组仍为空。原 Provider schema 允许空数组，后继语义校验却必须看到该行。

现在单个局部覆盖审核的表单直接由同一授权观测生成：分类表至少/至多为原观测数，问题身份只能从原文枚举选择。模型仍须独立填写分类、理由、已读来源；不会从 prose 自动抽取结论、自动把未知改为已解。父账本不进入本次局部任务。正常审核与逐项纠错复用同表单。

仅识别旧表单下这一具体失败，允许一次新纠正请求；原回复、错误、费用、证据均保留，不重播 Native，不自动通过来源或最终 Plan。

- RED：`build/slice272-coverage-form-c12-trv7LH/result.json`
- GREEN：`build/slice272-coverage-form-c12-lSRI1c/result.json`
- 0 Provider / 0 Native / 0 生产状态写入。测试注入的分类只验证合同，不冒充模型回答或策略能力。
- 真实续行 PID30806，event1775来源审核实际完成；1818上层作者记录已证事实、无新调查、不改Plan，继续回交更上层原问题。此时不是整体验收。

### B：候选索引只交总额，具体军表与费用散落在旧原件

同 `slice272-product-generation-v645-KWiKq4`，event1583作者虽知道 Core5/Support1 总容量及上一候选1450/余550，仍把已经占用的容量当可追加容量，添加大Marauder与第二Medic。event1600 Native正确拒绝 Core6/5，Support也已2/1。不能用工程替作者挑选一张表。

原交接索引已有所有候选引用、总分及失败诊断，但没有逐候选的确切选择、各单位/升级费用。现在从同一已保存 Native 回执投影 `candidateFacts`：

- 原 candidateInput、单位/升级的原生费用与人口、卡牌费用、原生预算总额；没有自行重算或引用另一个候选的数据。
- 有槽位诊断时明确区分 used 与 total capacity。旧合法回执只有槽位审计hash、没有正文的，仍标 null，不编造零或从别的候选推算。
- 每个合法基案列出现有 `builder_branches` 的准确可调用入口，未自动执行、未排名、未采纳。模型可选分支，也可自己提出修改；正式表/Plan仍必须显式提交。

- RED：`build/slice272-candidate-facts-c12-Lhhjtx/result.json`
- GREEN：`build/slice272-candidate-facts-c12-cfbVg8/result.json`
- 0 Provider / 0 Native / 0 生产状态写入。验证真实373号候选费用逐值保持、旧缺失仍缺失、拒绝候选槽位原样交付、候选不被Host选定。
- PID34449从原event1609续行。是否停止猜容量并正式提交军表/Plan，须看真实后续，不能由该门禁代替。

## 真实续行结果更新

- A：1775局部分类审核已接受；1818作者记事实、`nextInvestigation=null`；1882更上层原地图事实问题已返回且未解列表为空；1968独立覆盖复核返回条件支持，明确仅有一个单位/点位的时序见证、不能泛化全军。1992仍r2，上层战略作者正在消费这些结果。没有新测量重放、没有最终发布。
- B：1662真实作者请求中六个历史候选都带了`candidateFacts`，373号仍是1450分/余550，数据没有丢。但它仍错误新增第三队大Marine，1679 Native再次正确拒绝Core6/5（Elite6/6、Hero1/1、Support1/1）。因此不能声称这轮信息投影已解决选表收敛。已SIGTERM安全退出0，1709/r0，无正式表/Plan。后续应将现有确定性合法分支计算接入候选纠错，给出可选择的真实合法邻居，而不是继续增加说明或让模型猜数；不能由Host挑表或自动采纳。
- 性能边界：B1662实际promptNodes为678,778字符；这不是提速成果。候选事实补齐不等于整个请求分块已优化，不得把这轮说成策略无损降本。

## 修改范围及证明边界

最后实际检查：A PID46972已自动进入`product:after-teach:r2:subject-v1`（战略作者needs_model_choice，failure=null），证明旧等待及完整状态接线修复已经越过产品停点。不是最终Plan批准，B也未准出。

### A2002：最后一条幽灵等待已定位并修复

A2000根级作者已真实`retain / nextInvestigation=null / requiredData=[]`。但2002发布停在`awaiting_strategy_resolution`：1587的正式来源重审已经退役某个战略frontier，其父事实goal为了禁止旧Native继续执行仍保留hold；发布器误把这个hold当成还要等退役frontier回答。

共同调度图现在仅在满足明确条件时将该等待视为历史：frontier确为superseded、源重审退役记录与事件reportRef一致、替代审核身份一致、typed依赖证明它属于被退役分支、没有未完成请求。**不删除hold**，不复活旧Native，不跳过替代审核，也不把未知事实判已证。缺事件/缺退役记录/未完成请求的注入场景仍阻塞。

- RED：`build/slice272-retired-frontier-hold-c12-q5IWY7/result.json`
- GREEN：`build/slice272-retired-frontier-hold-c12-JmL0GL/result.json`
- 0 Provider / Native / 生产写；唯一新增源码为共同`roster-workflow-graph-v1.mjs`，测试专门复现实际2002停点。
- A旧PID30806已自行退出0；新PID44604从2002/r2同Run续行，不清旧账、不重放已有事实，实际后继待观察。

续行发现并修正本次接入遗漏：PID44604在发布库存处报`Cannot read properties of undefined (reading 'find')`，没有新模型请求。调用方原来只向共同graph传`{work}`，丢了源重审退役事件；新识别逻辑不能在这种输入上确认退役。新增真实调用形态复现：4HioYe RED→CeNpHh GREEN。产品`assessReadiness`现传完整current state，库存函数向同一graph透传；旧式只有work的调用不崩溃、但仍保守保留等待。不复跑前条已通过门。**最新A PID46972（aContext），从同2002/r2载入完整上下文修复**；B仍1709安全停止。此次不是模型异常，应记作本轮工程接入缺口及修复。

源代码：`roster-source-review-presentation-v1.mjs`、`roster-workflow-read-role-v1.mjs`、产品 Journey 的定点恢复说明、`roster-builder-candidate-facts-v1.mjs`、`roster-workflow-fact-inquiry-v1.mjs`。新增两条测试只复现以上真实bug，不运行已通过或无关门。

没有修改冻结规则、原Plan、原始回复、对局、模型或战略偏好；没有新增子代理、安装、删除、提交。旧B及原A–F继续保持原停点。

`harnessLoopUsed: true`；目标StarCraft；角色为局部来源审核/战略作者；工具为已有Builder及原件reader；本轮没有UI操作、没有训练候选。旧版本/证据均保留，若真实回复仍不收敛，停在具体失败边界，不自动追加恢复。正式Plan0/6、对局0/12；T27 5/6、T23 33/36、相关剩S272/S248/S249/S250四片。
