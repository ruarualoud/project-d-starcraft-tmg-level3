# T27 / S272：有限联合到达实施与工程验收（E109）

日期：2026-11-02。用户已明确批准补充有限联合工具；最多第二回合，对手仅合法 pass/阶段选择，不模拟战斗或整场，不写真实战史。工程验收阶段没有真实模型调用；工程通过后已恢复同一原 D 的能力采用步骤，实际记录见文末。

## 当前结论

已实现共同状态的联合时序入口。实际 Native 测试完成 87 次状态转换，覆盖两种原生先手条件，在第二回合控点检查之后、计分之前停止。耗时 **733.288 秒**。原始状态无修改，冷恢复直接返回保存结果、不重放 Native。

工程夹具选择四支 Marine，两队分别指向 marker1/marker3，依次部署、Run、第二回合移动、Run。此安排由测试夹具明确提供，**不是原 D 模型提出的策略**，不作为原 D 生成结果。

两种先手条件下结果一致：两个点均由 player1 控制，四队中三队符合指定点争夺资格；player1-branch-1a15f2f25a04-2 不符合 marker3 资格，原生原因是 no_model_within_three_same_elevation_and_line_of_sight。因此返回 bounded_search_no_witness。它证明了此安排的实际检查结果，不证明所有安排都不可行，也没有替作者把四队要求缩成三队。

## 四项交付物状态

|交付物|状态|证据或缺项|
|---|---|---|
|1. 能力和参数合同|通过|产品编译、参与者一致性、拒绝越界/重复单位/战斗/VP查询|
|2. 真实共同状态执行|通过|共同Native路径lbol0M、隔离sMvEnF、单单位等价aJWXxm、共享卡NsfpZn、控点正反及时点DEJETH、过晚起点wZLKBv；已过不重跑|
|3. 来源→审核→作者及冷恢复|通过|4ago62实际产品回交及逐步冷恢复已闭合；角色回复为显式工程注入，Native原件为真实保存结果，不代表真实模型策略验收|
|4. 原 D 真实采用|进行中|原模型首个共同Native c31fa31a已执行199转换但第5安排失败；自动方法修订f45390a4实改16→12步，第二次真实Native在途。见E113，尚无R2见证或Plan回交准出|

当前完成口径为 **3/4 完整交付物**，其余不是零进度，但不能提前记为完成。正式产物 **3/7**（A/B/C 已接受只读），T27 **5/6**，T23 **33/36**；相关剩余 Slice **272、248、249、250**；新对局 **0/12**。

## 生产改动

- 新增 pregame-joint-temporal-v1.mjs：明确安排、同一 Native 状态/卡牌资源、精确先手分支、共同控点谓词、有界未知和范围隔离。
- 新增 pregame-native-temporal-ports-v1.mjs：抽取已有 Native 菜单、队形、控点、应用端口，单单位与联合共用；没有重写规则。
- pregame-scene-laboratory-v1.mjs、roster-workflow-laboratory-v1.mjs：登记、参数与参与者核对、同产品执行、初始状态修复边界。
- roster-tool-proof-scope-v1.mjs、roster-read-only-query-recovery-v1.mjs、roster-experiment-progress-v1.mjs：能力发现、证明范围、只读恢复与版本缓存。普通 native_action 仍不得跨回合。
- pregame-query-repair-contract-v1.mjs、roster-work-order-edit-command-v1.mjs、roster-workflow-graph-v1.mjs、roster-workflow-read-role-v1.mjs：来源准备、合法参数修复、职责和来源导航。没有给方法角色扩大策略权限。
- pregame-temporal-outcome-v1.mjs、roster-native-fact-claims-v1.mjs：读取目录及有限搜索部分事实分类。总体未找到见证，不抹掉已记录的执行条件/精确原生观察；未知结果、失败子查询、缺失 witness 不变成事实。

## 具体问题及验证

1. 新执行器三处函数调用漏了 V1 后缀：Native 前被产品拦截，已修。首次失败目录 slice272-joint-native-e109-ega9ut；实际 Native GREEN 为 slice272-joint-native-e109-lbol0M。
2. 联合结果未接入来源目录：RED slice272-joint-delivery-e109-AGqk27 → GREEN slice272-joint-delivery-e109-Ke74iY。完整原件和原地址保留，未读不授权。
3. 联合 setup 错误缺少初始状态绑定，无法走既有准备入口：RED slice272-joint-preparation-e109-BTOyiH → GREEN slice272-joint-preparation-e109-EjbDTC。同产品只允许原生指定准备，不允许换阶段或执行额外动作；冷合同一致。
4. 参与者伤口未纳入隔离：RED slice272-joint-scope-e109-9A96sv → GREEN slice272-joint-scope-e109-sMvEnF。选中单位位置可变，伤口/模型不可变；其他单位不可移动。这是显式注入异常，不是假造 Native 成功记录。
5. 总体未知使已计算事实也被拒绝：产品 RED 在 slice272-joint-handoff-e109-4ago62。按现有 bounded-arrival 分类方式增加 temporal 精确分类；一次从该断点补验后，事实读取和来源句审核实际通过，但最后父覆盖未完成。

参数门已通过目录：slice272-joint-temporal-e109-JbHtNk；它和上面已过门均不重跑。

## 为什么最后停下

完整产品交接门前两次失败是我编写的注入夹具不符合当前协议：漏 candidateQuery:null；查证时用了 retain 而非 investigate。第三次才暴露上面的真实部分事实分类缺口。保留全部失败，不把夹具错误算成模型失败。

源修复后已使用一次补验，从保存断点继续，没有重跑 Native 或首作者。它推进到了父覆盖审核，夹具对 question_coverage 返回了空 dataQuestions，未分类唯一授权观察“原件outcome及conditions”。生产端正确拒绝该不完整回复。夹具现已补这一分类，**未再运行**。

按“三轮停止＋明确修复一次补验”约定，该门停在这里；没有重置次数或另建同等验证绕过限制。最后断点：

- build/slice272-joint-handoff-e109-4ago62/checkpoint.json
- 同目录 artifacts.json、result.json、request-recovery-*.json
- 当前待处理工作：e109-author:investigation:source-review:v2
- 错误：inquiry_review_predicate_coverage；最后作者尚未收到回交。

只有后续获准补验时，从此断点继续，不重跑已过来源句、读取或 Native。不能因为此夹具修正而宣称整个工具完成或 D 准出。

## 恢复命令与边界

通过当前环境已允许的直接进程方式运行（不需要安装）：

    node scripts/debug-slice272-joint-handoff-e109.mjs <W>/build/slice272-joint-native-e109-lbol0M <W>/build/slice272-joint-handoff-e109-4ago62

W 为本 active worktree；这是尚待补验许可的工程命令，不是当前要求执行。它只继续测试副本；源 D 不动。

后续顺序：完成该回交余门与第二项剩余安全/能力门 → 向原 D 作者提供已验证联合能力，让它指定实际方法 → 实际观察是否修 Plan/保留及原因 → 最终再判断 D 是否准出。真实模型前不使用未经完整产品验证的新入口。

原 D 仍 r26/event9407，draft 2a541123e641bda3429da87782131f6e16703d30c4d3bb0d4bd094209ad7eee4；54859 本轮 ps 仍存活、未下发新命令。旧 B r23/event12227 仍暂停。无安装、清理、提交、网络请求或子代理。


## 2026-11-02 E109续验：产品回交已过，共享卡耗竭已过

当前完整2/4。4ago62已通过实际Product读取→Host事实填槽→来源/覆盖审核→总体作者返回及逐步冷恢复；0真实Provider/Native回放，原D未动。已保存回复暴露review patch内层checkId由Host管理却被mapper强制要求的生产缺口，已修roster-workflow-review-repair-v1.mjs v1.0.2；PIxpJj RED→jLUHy5 GREEN。最后目录断言错误已改成核对实际exact_read_results及fetched_source_read_navigation，尾项单独通过，未重放已通过步骤。

共用单单位端口aJWXxm通过：原37转换逐项动作/状态/事件/见证一致，仅排除回执身份；271.767秒。共享卡NsfpZn通过：第一队Go!Go!Go!实际成功→下一队deploy→同张卡不可再次使用，3转换/25.567秒，冷恢复不重执行。前置夹具E1SW6C/8kWXgO两次错用了内部domainId，已改为选择同父公开菜单，BS3kh5准备成功后只恢复其保存回执。现正执行控点时点/资格不等于控制余门，log build/e109-control.log；未全部通过前不调真实D。

正式3/7、T27 5/6、T23 33/36，余272/248/249/250，新局0/12。原D r26/event9407不变，旧B暂停，无清理/安装/提交/子代理。旧失败记录保留，不改判历史。



## 续验最终工程证据

- [审核编号源修GREEN](../build/slice272-review-patch-identity-e109-jLUHy5/result.json)：Host管理的checkId在外层选择已明确时，不再要求模型在内层重抄；仍拒绝错目标/不同身份，原付费回复不改。版本1.0.2。
- [产品完整回交](../build/slice272-joint-handoff-e109-4ago62/result.json)：原件→事实填槽→来源/覆盖→作者返回；真正的角色行为为注入测试，不冒充真实模型产物。最后只验保存请求导航，不重放Native或已完成角色。
- [单单位共享端口等价](../build/slice272-single-port-e109-aJWXxm/result.json)：37次转换逐项相等、271.767秒；只排除回执身份。
- [共享卡](../build/slice272-joint-cards-e109-NsfpZn/result.json)：3次真实转换/25.567秒；第一队额外移动成功，第二队进场，同源卡已耗竭后第二次能力不可用，原生失败不改为通过。
- [控点正反](../build/slice272-joint-control-e109-DEJETH/result.json)：两个显式假设起点，18次真实Native转换。提前在点内仍须到R1 cleanup控制检查；对方Supply更高时，我方两队虽有资格但不能报告共同控制。不表示这些假设位置从预备队可达。负例夹具最初重叠、随后撞墙，均被正确拒绝；改为共享几何求解器填充实际80mm底盘后通过，友方已过分支未重跑。
- [过晚起点GREEN](../build/slice272-joint-late-source-e109-wZLKBv/result.json)：6LkhBe RED显示已过目标控点检查的原生起点被误报为有限无见证（实际没有执行计分）。v1.0.1在搜索前检查该时点是否仍待执行，返回明确输入错误；复用保存的9步前缀、0新Native，不允许改写历史阶段来凑准入。最初UWJ1Fa夹具漏原生运行上下文的失败同样保留。

新改动还包括原有单步控制器的joint-author命令：只对当前D r26调用现有requestDecision，完整Plan及当前工具合同仍由产品装配，未另造生成链路。node --check一次通过。原D初始r26/event9407保持；新92404控制器初始化后才发具名作者请求，旧B继续暂停。没有清理、安装、提交或新子代理。


## 原D真实采用跟踪（92404）

已通过同一产品requestDecision排入capability-update:r26:bounded-joint-temporal:decision，原稿不变。首轮Flash读取合同/表/地图来源；第二轮重复六个已送达路径，既有immutable_read_progress自动识别noNewInformation并转evidence_preparation_closed，没有重复执行读取。随后decision-only schema下第三轮已提出investigate：保留当前2000分军表，以四支当前small Marine、red-entry-1、marker1/3、R2原生控制检查为范围；明确独立路径不能合并、不重跑旧八条单单位腿。尚未给出每队目标/完整行动安排，尚未执行联合实验。

第三次提交引用九份旧证据，产品按现有规则自动补读后等待作者确认（evidence_reads_pending_recheck）；无格式纠错，不能提前说该决定已正式接受。三次完整调用共749939 units（224226＋261610＋264103），旧账保持；费用在原工作流记录，不据units猜金额。当前已发送同一作者下一advance一次，在等该次返回；不得重复派发。原D r26/event9447时点，原稿hash2a541123不变；log build/e109-d-live.log。


### 作者授权已正式接受

原D作者四次真实返回合计1202636units，最后a9b7c270正式evidence_ready，r26/event9456/草案2a541123未改。已入队capability-update:r26:bounded-joint-temporal:decision:investigation并派发一次advance；先看同次结果，不重复发送。log build/e109-d-live.log，PID92404。尚无D新Native联合实验，不代表D准出。

第四次返回452697units/22.836秒，所引九份旧材料已经自动补读确认，非新实验。既有反循环机制在第二次重复读取时有效关闭读取阶段，随后确实推进到author investigate→experiment_planner，不属于无限读取；没有为这次模型重复另写修补代码。完整分队目标与动作安排仍须模型明确，不能由Host补给或以工程夹具代填。


### 当前可恢复点

92404仍运行原D。作者a9b7c270已接受；方法bda2007e提交同源准备。工具edd37161返回原e5699158分支，immutableBranchReused=true，rulesLifecycleTransitionsApplied=0；未重建房间/重复Native。后续summary首轮31953units无格式纠错，但提交引用触发既有补读确认，当前已发送summary下一advance一次，必须先观察同次结果。工具工程3/4、真实联合实验仍未执行；不能称D收敛或通过。新增已完整返回用量1466151units（作者1202636＋方法231562＋摘要31953），旧账保留。
