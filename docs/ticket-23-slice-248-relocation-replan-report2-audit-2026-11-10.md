# S248 剩余规则／交接问题与战报2军表版本

2026-11-10。Ticket 23 完成33/36，剩Slice248、249、250；本次不新增分片，不计为完整对局或复盘通过。S249四路整链仍0/4。

## 交付范围

用户要求排查此前待查的达拉姆r99闪烁、r125新冲锋证据回交及战报2的120气。本轮修复三份生产文件，并以原始记录做产品单步；无新模型/K3/子代理/安装/删除/提交。原房Rules状态、历史回复和费用不改。当前旧版驱动已主动暂停派发，见末节。

## 1. 闪烁：确定的工程错误

r99原生状态从原r96检查点与97–99原动作、原骰恢复，三步完整stateHash均匹配原签名回执。原两模型Stalker的Squadron定义明确Horizontal Coherency为4英寸；这不是根据small/large猜出的数值。底盘直径约3.15英寸，而重摆执行适配器和队形求解器硬编码了3英寸。原位完整队形即被旧执行器拒绝MODEL_BASE_GEOMETRY_WHOLLY_WITHIN_REQUIRED；旧搜索1500候选、0次精确实例化不是无合法位置证明。

统一修复：冻结特性投影→重摆域coherencyRangeMilliInches→队形求解→Native精确摆放→最终coherencyStatus。非进场边部署描述、计划和状态也使用同一投影。求解器v11→v12；适配器增加current_characteristic_projection_v1策略身份，源资料格式1.2.0不擅改，禁止旧房静默换绑。

| 消费者 | 修改/证据 |
|---|---|
| 官方重摆菜单与Native实例化 | 当前Stalker域4000；原位队形从拒绝变为接受 |
| 正式Scene space.solve_formation | 同一r99、原Planner锚点与意图，6个Native合法队形；不是人为缩底盘或删地形 |
| Room Preview→Confirm→Apply | 实际执行一个搜索结果，状态记录4000 |
| 冷恢复→后继LegalSpace→签名回放 | 全部通过；未写原房 |
| 非进场边部署描述/计划/Apply | 三处共用投影已接线；本轮没有另外声称完成各种运输/进场能力实战验收 |
| 普通Move/Run | 原本已走特性投影，本轮未改动 |

影响：Squadron单位使用共享重摆路径时会被错误收窄，已直接确认Stalker Blink；冻结路由同类还包括Zergling、Raptor、Swarmling、Hydralisk的Burrow Ambush。小底盘可能仍能找到队形，但选择范围被缩小，不能视为与正确算法等价。卡牌对单位施加重摆也经同一适配器。标准Marine/Marauder等仍为3000。重叠、超过Blink距离的反例仍拒绝；越界反例先命中超距离，不冒称单独覆盖了边界判定。

证据目录：build/systematic-repair-20261110/remaining-rule-audit。r99/result.json；blink-red.json；blink-product/product-query.json；blink-execution/result.json；coherency-scope-and-negative-cases.json。第一轮验收发现本次投影函数参数调用错误，已修；第二轮原生与搜索已通过，但夹具误读options而非formationOptions。保留失败，复用保存的6个结果仅续验执行与冷恢复，没有再跑搜索。最终通过。

历史接受动作横查：旧达拉姆448动作中15次重摆、known454中7次、DS465中10次、Daybreak当前34步接续中0次、达拉姆重跑至r173中6次。该索引不是“所有被拒/漏掉机会”的清单，也不是宣称上述重摆全部错误；详细动作见historical-relocation-usage.json。

## 2. 冲锋：事实已查到，战略责任交接漏接

r125第一领队的action_specific_threat已返回与执行共用的chargePathEvidence：路径下界11002、最大11000，certain_failure，且明确只覆盖该领队与声明目标。旧复核只认instantiate_parameterized_action，并且只在最终Host检查时回交；Action期间查询的新证据没有交给Planner。Action曾保留原Charge ID却在文字说Pass，参数纠错后换第二领队冲锋。第二领队的路径证据是unknown，不能把第一领队的必败推导成整个冲锋域非法，也不能据最终骰子失败倒推选择必然违法。

修复合同：Planner完成时持久记录已见回执；JSON与native-tools查询入口在追加证据前保存相同边界；Action下一轮只对当前权威绑定、当前选择及目标的新必败证据调用既有回交；旧Plan、旧Planner结果和付费记录保留，Planner决定换领队/目标/动作。已见事实、重复签名、旧状态、不同领队不重复回交。模型不填运输绑定，也没有工程强选Pass或禁止整类冲锋。

两条正式decide入口分别使用实际r125已付费查询回复与原生回执，注入“回执落盘后进程退出”，冷启动后自动回Planner，0重查、0额外真实模型调用；完整Plan及原paid attempts不变。Prompt确实带入必败证据；同时保存只覆盖本领队的范围。证据：charge-product/result.json、charge-native-product/result.json和对应planner-handoff-prompt.json。场景绘制不属于这项调度验证；场景身份/行动域/Plan/回执来自原决策，未假冒新的规则计算。

“接战就能禁止Goliath所有射击”是该动作的策略解释问题，旧局已经实际出现接战后射击，本轮没有通过禁止规则允许的射击来迎合解释。后续由复盘区分条件和效果，不在系统Prompt注入强制策略。

## 3. 战报2为什么是120气

战报2 room：ticket23-slice248-aa-e260-r1-known-enemy-1794009070199。对应workflow decision-a71eccd6-d63d-429b-8d64-5d73b38c3dcd，draftRevision2、Plan2。原pregame候选、报告initialCandidate、实际房间Rules资源结算三方一致：2000/2000矿、120/200气，未用80气。

| 原场实际卡牌 | 气 |
|---|---:|
| Barracks (Tech Lab) | 45 |
| Academy | 35 |
| Barracks (Proxy) | 40 |
| 合计 | 120 |

旧Plan把未花80气解释成现有槽位已够、替换会破坏结构，这不能替代“是否可以直接追加卡”的检查。后续R1补气流程修复把这个完成义务从非阻塞策略建议中拆出；它不会追溯改写已接受的Plan2或已经开局的军表。因此120不是本次战报误算，也不是证实了代码回滚；是本场仍采用旧冻结稿，后续补气修订没有被用于这场实验。旧军表不能充当新补气版本的验收。

已修改战报index.html、evidence.json及README.zh-CN.md，明确“旧Plan2、120/200气、80气未用”；原表、图片、骰子和对局记录均保留。不能把文字替换为200来伪造使用了新军表。证据battle-report2-roster-provenance.json及report2-annotation-check.json。

## 4. 运行状态与下一边界

旧达拉姆驱动23519已SIGSTOP，仅停止后续UI派发；Host21738未中断，可完成在途动作。最后已镜像快照r173，第三回合movement；具体权威落点应在恢复前再读，不能把r173说成在途动作已经最终结束。看板写为paused并保留pausedDriverPid，不清费用。暂停理由是已确认High与版本升级，非网络故障。

新代码仅在隔离产品门中验收，未声称运行中旧Node已加载。后续从最早已确认受影响的r99决策边界建立显式版本化衔接，同时纳入此前LOS修复；保留原表/Plan/地图和历史费用，再比较决策。不能在旧签名房直接换Runtime，也不能继续拿这份受影响轨迹证明策略优化。Daybreak此前同类LOS来源标记继续有效。

三份生产变更：official-relocation-family-adapter-v1.mjs；legal-formation-search-v1.mjs；live-flash-decision-port-v1.mjs。本轮仅以上定点工程验证；没有重跑既有通过的全量/其他Slice门禁。
