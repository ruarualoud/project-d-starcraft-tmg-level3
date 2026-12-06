# C04 / TG06：有界单单位时序能力

所属 T27 / S272 / P3。用户2026-10-25明确批准有界单单位时序实验；不恢复原B r23/event12227，也不放开一般场景的跨轮权限。

## 交付拆分

1. 范围与工具入口：`bounded_unit_temporal`，一个单位、起点、目标点、有限回合/搜索/路径上限，对手不行动（只允许合法pass与显式指定的阶段先手选择）。已实现。
2. 同Native执行与实际到达见证：使用现有菜单、完整队形、apply和控点器，不手写移动距离、Supply、轮替或控点计算。真实验证进行中，未准出。
3. 结果复用与证明能力发布：仅真实验证通过后发布未来轮次见证能力；最早/全局不可达不在能力范围。尚待。

## 当前实现

新增 `packages/roster-strategist/pregame-single-unit-temporal-v1.mjs`。算法是有界深度优先见证搜索，顺序不是战略评分，不改变Skill偏好。输入明确选择部署入口或当前快照，保留整个地图、所有其他单位的阻挡/控点存在。原生候选只取指定单位的deploy/move/run/hold/finish_activation；轮替只用Native允许的pass/选先手/阶段与任务生命周期。不会调用攻击、运输、其他单位行动或模型。

在 `pregame-scene-laboratory-v1.mjs` 内创建一次性隔离子实验，所有状态分支留在子实验内；查询结束不注册到真实房间或父实验。每一步保留实际动作、父/子状态、回合阶段、事件和控点证据。实际副作用若移动/损伤其他单位或改变地形则拒绝该分支，不假装这些变化没发生。普通`native_action`的原跨轮拒绝仍保留。先手随机检定只接受明确给出的Native骰子前提；没有前提就停该分支，不自动掷骰。

结果区分：找到条件见证；本次有界搜索未找到；原生能力/输入/结果未知。后两类均不能证明不可达。命中也不宣称最早到达、对手一定配合、未来VP或策略优越。当前快照起点不等于证明它之前的部署历史。

## 定点工程证据

- `build/slice272-c04-temporal-contract-vDJJ2G/result.json`：31205，唯一RED，产品缺少TG06入口。
- `build/slice272-c04-temporal-contract-SzJ9lN/result.json`：34005，唯一GREEN，8组故障注入检查；通过两轮条件路径、三种边界未命中、错误来源/unknown拒绝、多单位/敌方行动拒绝、其他单位伤亡保护、普通入口仍禁跨轮、真实工作单单单位约束。
- 全部是显式注入，不是Native测量，0Provider/真实Native/生产写；旧通过门未重跑。

## 真实产品/Native观察

35122：`build/slice272-c04-temporal-native-AJXLgf`，退出0但`observed_unresolved`，不是通过。恢复AEkAPT的两个Native启动动作和Qj1IGs的Goliath部署原回执，0重演；从Goliath真实部署后态开始，目标marker1，最多第2回合，40搜索/转移尝试、24动作路径、每域1队形选项，对手不行动/选择player1先手为明确前提。

76.74秒后产品返回`MISSION_MARKER_CONTROL_RUNTIME_BINDING_REQUIRED`。实际定位：到达cleanup时，Native菜单枚举要预计算控点；快照查询服务和实验apply前枚举都没有传入已有matchBinding，而保存的规划authority本来就不是房间、没有该字段。不是单位无法到达，也不是Provider问题。

修复：在新工具的隔离子实验用真实已加载的runtime descriptor构造明确的只读运行时上下文（不是房间绑定/签名回执）；两个枚举入口传入同一上下文。补齐已存在的Native cleanup/计分/先手生命周期选择器，骰子由显式前提提供；不改规则。单分支枚举失败保留路径并返回未解，不丢整批。39688按新代码进行定点真实验证，已有8组门不重跑；不恢复原生产。

39688已结束：`build/slice272-c04-temporal-native-bBh3qB/summary.json`，299.09秒，40状态/40转移，Native错误0，`bounded_search_no_witness`。已真实经过cleanup控点、计分、回合结束、刷新、显式6/6/1/1先手骰、第二回合初始化和move；它验证了原错误边及有界未命中出口，不证明目标不可达。父状态不变，0Provider/生产写。40次中含搜索分支，不能称40个连续主路径动作。

本例仅preferredAnchor和每域1候选，Native默认balanced队形。44018新独立案例明确`control_objective`/marker1意图，路径/回合上限及来源相同，输出`build/slice272-c04-temporal-native-ZoPYmq`，进行中；不是重跑已通过门或单纯增加旧请求额度。仍未得到正向到达见证，不签C04。

同一观察复用接线：`slice272-c04-temporal-reuse-lqO5U2`定点RED复现新操作尚未加入公共复用器；已按同源/父态/参数/实现版本加入，原生异常未知不缓存成成功，待正向观察与证明能力一并做唯一GREEN。未运行该GREEN。

### 2026-10-26本轮收口（不再追加第四次真实观察）

44018已退出0：`build/slice272-c04-temporal-native-ZoPYmq/summary.json`，319.52秒，40状态/40转移，Native错误0，明确控点意图仍`bounded_search_no_witness`。保持原问题未解，不把代码正常退出当作到达证明。三次真实观察后停止试跑；不得直接加次数/上限重演。现有证据只能确定有限候选没有找到路径，不能判定两轮内根本无路，也不能据此修改规则。

复用门限定完成：`build/slice272-c04-temporal-reuse-kdqE7C/result.json`，`--reuse-only`唯一GREEN，5组，0Native/Provider。版本匹配、未命中保留unknown、Native错误不复用、同请求在途合并、改horizon不复用已验；未来到达proof offer刻意未发布，其门未执行。

本轮交付：单单位隔离工具/生命周期接线/现有查询复用/逐步证据。剩余：先检查原生候选为何没有形成目标路线，并用独立路线依据选取真实可达正例（必要时补路径引导，不能盲目扩搜索）；正向到达见证通过后才登记`arrival_round/conditional_witness/bounded_rounds`，最早到达不登记。再完成C04验收及C12新鲜生成。所有本轮进程已结束，原A/B/对局不动。

Harness记录：`harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[]`（无模型请求）；`harnessToolsCalled=[bounded_unit_temporal, Native enumerate/instantiate/apply, space.solve_formation, mission_marker_control]`；`uiTraceEvidence=not_run`；`agentDecisionEvidence=none`；`memoryTraceEvidence=isolated_receipts_only`；`trainingTraceCandidates=[]`；`rollbackOrDemotionRules=unknown_not_promoted/no_global_earliest/no_live_history`；`userVisibleChecks=8组范围注入+5组复用+3次真实观察原件`。这些工程门不等于策略提升。

## 总体状态

10/12限定工程子项通过，余C04、C12；正式Plan0/6、新对局0/12。T27 5/6、T23 33/36，相关剩S272/S248/S249/S250共4片。

## 2026-10-26：目标路径缺口修复（本次仍属P3/C04）

### 原请求与确定原因

本例不是写表生成或模型战略选择，而是开发者指定的工具验收：真实保存的Goliath部署后态(13,30.575)，原地图marker1(12,24)，对手不干预、明确先手前提，到第2回合寻找合法争点路径。成功仅证明该路径及条件，不证明最早、全局不可达、获胜或未来实得分。

ZoPYmq原件中3次formation分别55/73/73次实例化、54/72/72次TERRAIN_PATH_BLOCKED，每次只返回1位置。第一Run只行0.575寸，第二Move远离点0.917寸。源码普通relocationCandidates及intent后处理均把path设成单终点；既有绕障仅在charge接入。24步路径包括计分/pass/刷新，实际某分支第24步刚选第2轮assault先手即被截断。40次尝试不等于40条路线，且旧反序push前先apply兄弟动作耗预算。未命中不是规则器证明不可达。

### 最小修改与定点证据

- `legal-formation-search-v1.mjs`：只有普通move/run/disengage原实例化明确报路径碰撞，才用既有障碍图增候选；不替换已合法直线，不处理place/瞬移，不动底盘与规则。折线仍交同一个完整instantiate，实际失败、有限无路及路由统计保留。当前额外绕行仅同ground表面，特殊高差仍按原规则路径校验，不宣称全类型覆盖。
- `pregame-single-unit-temporal-v1.mjs` v1.1.0：可显式选单位deploy/move/run步数预算或旧全部Native步数预算，互斥；旧绝对参数不改义。生命周期仍真实执行并受总状态/转移上限约束。按当前优先分支延迟apply，不先花费其他兄弟分支预算；全部实际回执和未知保留。
- 原probe新增`--route-search`，同源、同点、同回合、同40状态，明确4候选/4单位行动；不是仅追加旧试跑次数。
- `scripts/verify-slice272-temporal-route-search-c04.mjs`：42001/`slice272-c04-route-search-78wqdx`三项RED；42642/`slice272-c04-route-search-EkUcfn`唯一GREEN。共享求解器Move/Run绕矩形障碍使用同一底盘扫掠核，但instantiate回执是显式注入；31步流程含1单位动作、旧24步仍截断、优先move不先执行pass均为注入。0Provider/原生产写，不冒充完整Native。
- 42966启动同源真实产品验证，结果待；旧8范围/5复用门不重跑，原A/B不恢复。尚未登记未来到达proof offer。

Harness：harnessLoopUsed=true；targetGames=[starcraft-tmg]；promptPackRoutes=[]；harnessToolsCalled=[space.solve_formation,bounded_unit_temporal]；uiTraceEvidence=not_run；agentDecisionEvidence=none；memoryTraceEvidence=isolated_only；trainingTraceCandidates=[]；rollbackOrDemotionRules=Native拒绝仍拒绝/无路径不推不可达/不晋级策略；userVisibleChecks=上述实际失败与三项限定回归。

### 第二处确定缺口：跨动作引导与实际动作去重

42966/`slice272-c04-temporal-native-iwtIk8`已结束：355.78秒、38检查状态/40转移，0Native错误、剩10分支、无到达见证。已走过第二回合cleanup；170次普通绕路请求都限当前7寸，均未找到候选。4候选前三个实际动作相同、仅policy标签不同，不能算4条路线。原状态未变、0Provider/真实房间。

独立几何诊断`slice272-c04-retained-route-Itgf6E/result.json`只读原冻结地形/底盘：7寸未命中；21寸上限找到19.068寸路径，(13,30.575)→(19.352,30.226)→(19.352,24.930)→(12,24)。使用原底盘扫掠核，但只是到marker中心的一条几何路径，不是争夺范围最短距离、完整编队/回合到达证明或未来得分。说明不能把局部目标距离贪心当作跨动作绕障能力。

本轮新改动：

- 共享`space.solve_formation`增加可选`routePlanningDistanceMilliInches`，只用于普通地面移动的几何候选；将长路线截成当前真实移动上限内的前段，拐点在意图求解后仍保留，再由相同Native实例化。未来动作/回合明确未证，不改移动额度、规则或策略权重；原普通候选保留。
- 真正相同的`actionHash`不再占用多个候选槽；不同policy/objective标签另存`equivalentActionIntents`，不修改已封装选项身份，不抹去不同真实路径/编队/支付动作。
- 时序v1.2.0从当前Native域的真实距离×剩余动作预算导出有限几何搜索范围；不假定未来阶段有相同速度/行动资格。每个真实后态重新取域和验证；版本隔离旧观察复用。
- `slice272-c04-route-guidance-bGQptn`为两条明确RED。54779/`tTMHek`通过长路线前段门（保持两段/不超当前3寸/未来未证），去重仍失败（不同目标标签对应同动作）。修后55128/`JbT2oF`只运行`--dedup-only`：4个不同动作、3重复被剔除；已通过路线门和旧门不重跑。这些为显式注入实例化/真实扫掠核，不冒充产品Native。

55366启动时在`build/slice272-c04-temporal-native-nECEER`同原场景执行一次修后真实产品验证；预算和场景不扩大，原3步正确前缀只恢复、不重演。以下为最终结果，取代前面的待验状态。

### 最终真实结果：有条件到达见证成立

55366已退出，`nECEER/summary.json`：`witness_found`、产品`completed`，135.115秒，21检查状态/20真实转移、2单位移动，0Native错误；原状态不变、0Provider/原生产写/新房间。没有花完40状态预算，也没有增加回合或行动额度。

| 步骤 | 原生动作 | 实际路径（英寸） | 检查 |
|---|---|---|---|
| 5 | 第一回合突击 Run | (13,30.575)→(19.352,30.226)→(19.352,29.590) | 6.998/7寸；完整底盘、扫掠、地形/表面、编队通过 |
| 6–19 | 原生激活结束、pass、阶段/清算/刷新、显式条件先手及第二回合初始化 | 不手动跳阶段或重置单位 | 全部保存真实转移与事件 |
| 20 | 第二回合移动 Move | (19.352,29.590)→(19.352,24.930)→(17.032,24.637) | 6.998/7寸；同一Native完整检查通过 |

最终`observations[22]`的同源`mission_marker_control`确认Goliath合格，Supply player1=2、player2=0，LOS及全部竞争单位在计算中。`scope=control_at_cleanup_if_positions_statuses_and_supply_unchanged`：这是当前位置的条件清算结果，**不是在movement已经计分或获得实际控制事件**。回执`awardedVictoryPoints=false`。只证明所声明对手/先手条件下从保存后态存在第二回合到达见证；不是全局最早/保证对手配合/新正式对局。

能力登记最后一门：`z92nLD --proof-only` RED发现尚无offer；新增仅`arrival_round + conditional_witness + bounded_rounds`后`Sk0JXQ --proof-only`唯一GREEN。不登记earliest_arrival/proven_bound，旧5项复用门不重跑，0新Native/Provider。

C04按限定工程范围完成：TG05已有真实正反证据，TG06有有限未命中与本次正向Native见证、隔离/时域/复用及能力登记证据。尚未证明模型实际消费后作出更好策略，此事留C12。总数11/12、余C12；正式Plan0/6、新局0/12、余4Slice。原A/B继续暂停；本轮无网络/代理/安装/清理/提交。技能约束落实为同一规则器、隔离证据、未推广到Skill/记忆/训练真值。
