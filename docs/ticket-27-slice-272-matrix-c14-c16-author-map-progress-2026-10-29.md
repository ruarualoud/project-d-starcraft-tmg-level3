# T27 / S272：作者交接、地图查询登记与预算职责

日期：2026-10-29。所属 P2/P3/P4/P5/P6；本记录不是最终逐步生产报告。

## 最新真实采用（本轮末）

最终句柄复查：C16231、D13201均exitCode=null，且各自workflow正在下一作者操作；C event971/r3（1400矿），D event1429/r6（830矿），当前操作均无failure。按保留的唯一replyRef统计，C累计64调用、3,392,660 usage units；D累计107调用、5,456,938 units，所读调用usage缺失均0。这里是各新Run累计，不是本轮新增，也不是服务商账单；没有用未知费率伪算人民币费用。

C PID7842收到安全停止后完成原操作、exit0，停event918/r3；作者 `9c20d4bae13e3c4ae0e330ff078249fd17be54f9fa3288d5078cd31a10e7a040` 实际把已读地图几何写入部署/控点计划，未伪称未来到达成功，军表仍1400矿145气。新PID16231从原目录同版继续，日志 `runtime-budget-owner-c16-20261029.log`，无重复初始化。

D PID13201已真实消费新职责合同。作者 `b9bad235b81664670eb25b1723b2b3f8a726cb2b75fd73e9b5caaa7819419bd3` 明确“问题2是我尚未完成的作者选择，不是外部事实”，选择已读 `compound:3c8c038e65ea0cf35406`：小Marine增加AGG-12、Bayonet、Combat Shield、Frag、Rocket Launcher，实际联合提交r6/event1358，730→830矿，1170仍缺，3单位/18模型/4Supply/14升级。公开理由是让第二Marine有争线用途并保留主大队/Medic，不把菜单当战略排名。**真实扩表推进已证；升级用途、后续完整预算、六域最终审核与策略更优仍未证。**

## 实际状态与范围

- 正式产物仍 **2/6（A/B）**。T27 5/6、T23 33/36，相关余 S272/S248/S249/S250 四片，新局 0/12。
- C：`build/slice272-product-generation-v645-4NftZx`，workflow `decision-37ee784a-09e2-4719-b7ed-93ee954d71d2`。本次真实从 event612/r1 推进至 event885/r2；1400/2000矿、145气、5单位、23模型、9 Supply，未最终验收。
- D：`build/slice272-product-generation-v645-SHfF8N`，workflow `decision-92f6d019-8033-4b31-8d80-25900e9892f3`。event1318/r5仍730/2000矿；读后作者选择不扩表，现按修复后的职责合同进行一次同产品纠正。
- E/F仅准备，未开始模型生成。旧B209/旧A–F/对局与已accepted A/B均不恢复。

## C14：决定携带来源读取时，进入正常读后确认

真实D付费回复 `97bcda58201fb2594a1f31a92de6580aac8ad9c9f68835292e2b70513e8a2bc3` 已给出明确修订，另显式请求读取299的 `/receipt/branches/0/candidateInput`。紧凑命令映射器误将“decide＋reads”一概判为没有决定；完整作者信封本来支持待来源确认的提案。

修复文件：`roster-workflow-author-command-v1.mjs` 与 `roster-workflow-read-role-v1.mjs`。保留原决定、问题账及读请求，先读真实来源，等待作者确认，不提前改表。新接口1.8，恢复只处理同绑定、同已付费原件、该旧单一错误。

证据：`build/slice272-author-read-handoff-c14-3PojFc/result.json` RED → `...-VOIJAr/result.json` GREEN。真实Run内存单步证明读来源、原调用数不变、待作者确认、草案不变，0Provider/Native/生产写；该门不再重跑。

真实PID92217执行了读后确认，但作者新回复 `91945f6dfcda6d5281029233848c270d0390092cf9829b19188cbfae553aca0d` 改选retain，拒绝830分分支，理由是菜单未做战略排名。它将1270缺口留待以后，触发现有未完作者职责检查。该进程event1318正常退出；因此C14证明交接成功，**不证明扩表成功或D收敛**。

## C15：可执行地图工具漏入机器可读证明能力表

原C请求 `b41528fa0fab67d7b07755848450512b9721c452b1455001a0823f5819921cbc` 的回复 `88d791aecba3f056268c34456de04c817f80c4fa8aa9ca605d0a8484950f0cdd` 要求冻结地图、入口边和标记几何。实际工具目录原件 `89e1cedc3b57aeed7b2ce64937c718ff48898e95025f7b897e6c442171d93128` 包含五个地图操作，但证明能力登记全部遗漏；不是工具不存在。原作者又把地图几何写为route_feasibility，仍需作者自己纠正问题/证明语义，Host不能替它改。

修改：

1. 五个操作在同一 `PREGAME_MAP_WORKFLOW_CONTRACTS_V1` 声明证明类型，实际目录投影才提供它们。
2. `map_summary/map_deployment` → `map_geometry/source_fact`；三类路线操作 → 有条件底盘路线见证。
3. 几何不证明路线；路线不证明整单位合法进场、未来到达回合、全局最早、控点或VP。
4. 原请求缺少这些登记、当前绑定未变且旧拒绝现在确有对应操作时，允许作者追加一次新合同纠正。旧JSON错误不自动修成成功，不重发旧请求，不清次数与费用。

定点证据：`build/slice272-map-proof-offers-c15-c9C2PX/result.json` RED → `...-GyeNIY/result.json` GREEN；0Provider/Native/生产写。覆盖真实C目录/申请、工具缺失、错误证明范围、过期/活动/已交新合同不重复恢复。仅对应本缺陷，不代表所有工具或生产全链已通过。

**真实效果**：PID7842新请求 `97283968f77654d876d4accfedac220248baf349a34c8bd83a1925264fab7ce1` → 回复 `0b734e355d8765be3fbdb6f6213718028146e118364e79466d90790a4158a2e3` 明确认识map_geometry可用，提交r2的条件计分/战损/激活计划，仍保留600矿待选和地图必要未知。随后实际查询：

| 步骤 | 原件 | 范围 |
|---|---|---|
| map_summary | `03eac96eaf16d734b51e94ad3e7f371374002bbe7ed0bee8b2b97accba1ab01d` | 冻结地图事实，非未来控点 |
| map_deployment | `f6977c9f29a122c2bad4af003b9bb745fb7a8b5c30f0aa227f6bedd297f00d62` | 冻结部署几何，非单位已进场 |
| 方法返回 | `8da0d1cd73915a94fa25f4e03865a3508985652845c02916e28404486ad9927e` | 局部查询结论 |
| 来源审核 | `293cfee13a0fa21cc0754760c7c5b61603cf1c3b36a3b223385093a3c4d458a8` | 已返回，不能替代根级取舍或发布 |

上述原件均在C workflow/artifacts。未复制整份历史，完整请求和公开回复保留在同目录。到event885已回整体作者，未完成新军表。

## C16：工具给事实，作者承担补足军表的选择

D实际请求 `49f00baa22b7cc3558251fe9bde1ab2721c67cee40af45c4a981d0f217b59944` **已包含**2000目标、730实际、1270缺口，不能称数据漏传。现有typed作者职责只枚举缺失的Plan字段，未把已知军表目标缺口列为作者当前动作；模型以“工具没有战略排名”为由等待。

修复在既有 `rosterWorkflowPlanAuthoringContractV1`：仅editable且有真实目标缺口时，列出实际预算，明确作者结合Skill/任务/地图/对手作比较，选择有理由的部分或完整联合修订，或明确真正影响选择的缺失事实。无需全局最优证明；不规定买哪个单位，不要求为了演示强制替换。固定表、已满目标、事实角色不获得这项改表权限。

验证：`build/slice272-budget-owner-c16-KURny0/result.json` 复现缺失投影；首次实现检查 `...-zJ76c9` 暴露本次恢复键误用导入别名，修正后 `...-m4HBE1/result.json` GREEN。每次代码版本仅跑一次，0Provider/Native/生产写，已过不重复。原历史/旧答复保留，恢复仍仅一次且不能自动批准。

PID13201日志 `runtime-budget-owner-c16-20261029.log` 用原D断点、原账续行。此处只证明合同与恢复资格，**模型是否据此推进扩表仍待真实回复**。C在当前操作边界排空后也加载同版；未启动新实验或房间。

## B剩余气：新增明确策略验收缺口

已accepted B的Native预算原件 `5ae78d6cf11101477653303ef8c27c10e086af2219182280759f3b842c3bcf80`：2000矿用完，200气用150，50未花且不结转。四张卡45/35/40/30气。原计划/公开选择理由没有解释放弃剩余50气的机会成本。

这是策略比较覆盖缺口，不是把上限当必须花光，也不是合法性计算错误。后续应在**新版本**检验合法追加/替换方案的用途、协同、代价，采纳或给出有依据的拒绝；不能静默改写已accepted B，不能仅列菜单就称存在合法优势替换。B的正式发布不证明策略已经优化充分。

## 后续与验收边界

先观察C/D实际形成完整军表与Plan，不把不断版本增长当有效扩表。D修复若仍无推进，停止重复请求并分析实际选择，不靠再加轮次凑通过。通用产品after-teach和completion阶段仍分开，是否需合并仍待证据，不把已经存在的requirements说成未提供。

正式P6中文全流程报告、六能力完整证明及E/F仍待；本文件只是本轮真实错误与修复轨迹。策略优越性未证明。

`harnessLoopUsed: true`；目标StarCraft；路由strategy_decision / experiment_planner / fact_summary / final_review；真实工具map_summary/map_deployment；本轮无UI、无对局、无真实战史记忆写入；`trainingTruth: false`。任何来源/权限/证明范围回归均撤销对应修复采用，不改旧原件伪造证据。
