# T27 / S272 / C05：同一事实不重复计算，Plan改字不擦除证据

## 交付与范围

C05限定工程门通过；它不是完整军表/Plan生成、模型策略改善或实战性能验收。当前C01/C02/C03/C05共4/12，余8项；C04跨轮到达时间能力仍缺，未以复用功能代替。T27 5/6、T23 33/36、余4 Slice，正式Plan0/6、新局0/12。原B r23/event12227、A和对局仍暂停。

复用只保留**相同物理输入的原始观察**，不是复用战略结论或审批结果。新调用自己的条件检查仍运行。源、候选上下文、父态、座位、参数、规则、工具版本或声明的非Plan依赖变化，必须重新处理；不推测“另一个单位肯定没有影响光环/LOS”。相关性目前由实际工作声明的依赖与完整物理状态决定，不宣称已经实现单模型级任意依赖裁剪。

## 三个具体问题及修正

| 问题 | 实际来源 | 修改 |
|---|---|---|
| 两个队形标签实际是同一动作，却重复算控点 | C04 `64HI22` 两个选项的actionHash和完整canonicalParameters相同 | 保留两个选项身份；同一动作只计算一次控点，两个选项指向同一原始证据。相同hash却参数不同仍返回身份冲突，不擅自合并 |
| 新组合操作不在复用范围；Plan-only改动也可使相同查询失效 | 实际产品执行器同请求连续调用，组合方法执行2次 | 把组合操作接入原空间/概率/火力查询复用入口，统一并发与持久查询身份；移除仅Plan文字的事实失效条件 |
| Plan修订把已完成工作标为superseded，事实因此不可复用 | 原状态机确有退休已完成工作的路径；保存产品结果可复现 | 允许读取物理依赖仍匹配的已退休事实，不恢复工作或旧Plan；needs_repair仍不可当有效事实 |

没有新缓存数据库、第二套规则计算或旧断点改写。使用现有artifact store和operation checkpoint。新组合查询版本`1.2.0`：旧未标此版本的结果不直接作为新实现的缓存命中；原记录仍可读，不重签。

## unknown不会被缓存洗成成功

对`bounded_arrival_control`只额外复用已完成的有限搜索`search_incomplete`（所有返回候选均已测），保持`resultStatus=unknown`、`returned_to_model`、`continuation=true`和`newObservation=false`。它仍未回答“是否存在其它可达路线”。不复用原生执行失败、缺字段或不完整查询当作完成结果，不把已复用样本算成新实验。

原已完成操作恢复仍直接读同一个`completedRef`。本轮未声称解决“进程在一个组合操作的子查询中间退出”的全部细粒度恢复；此时原outcome未核清机制仍生效，不能靠新缓存冒充已持久化结果。该异常边属于C11逐边故障注入范围。

## 一次红绿证据

全部复现使用已保存的真实原生回执作为边界输入；实际运行了生产组合器／工具编译结果的执行器、存储读取、复用及恢复代码，**没有新调用Native、模型或生产房间**。这是工程边界证据，不伪装成新的原生测量。

1. `node scripts/verify-slice272-arrival-dedup-c05.mjs`
   - [RED](../build/slice272-convergence-c05-dedup-ekMLDF/result.json)：实际3次边界调用而非2次。
   - [GREEN](../build/slice272-convergence-c05-dedup-oWkNMY/result.json)：1队形＋1控点；保留2选项、原控点结果逐值不变，有限未命中仍非全局否定。
2. `node scripts/verify-slice272-query-reuse-c05.mjs`
   - [RED](../build/slice272-convergence-c05-query-reuse-GxftCH/result.json)：Plan改字后组合方法再次执行。
   - [GREEN](../build/slice272-convergence-c05-query-reuse-iIKrqJ/result.json)：同一个真实产品执行器后续调用、全新执行器冷读取、completedRef恢复和新调用后置条件；组合方法仅1次，子边界2次。军表/地图/状态/参数/上下文/规则/实现版本改变不命中；同身份并发读共享原结果。
3. `node scripts/verify-slice272-retired-fact-reuse-c05.mjs`
   - [RED](../build/slice272-convergence-c05-retired-fact-niVb41/result.json)：Plan退休后相同事实查找返回null。
   - [GREEN](../build/slice272-convergence-c05-retired-fact-rdZeDp/result.json)：可读原事实；军表变化、失败工作仍拒绝。

每条命令各修前一次、修后一次，旧通过门没有重跑。没有做全量构建或声称整体耗时减少某个百分比。三组报告原件和旧失败结果均保留。

## 修改文件

- `pregame-bounded-arrival-control-v1.mjs`：候选动作去重、证据索引、distinctActionCount、查询实现版本。
- `roster-experiment-progress-v1.mjs`：同一查询身份/可复用结果判定；已完成/并发复用共用；Plan-only与退休事实处理；旧spatial查找入口委托统一实现。
- `roster-workflow-laboratory-v1.mjs`：新组合器接现有复用，未知状态原样返回、新调用守卫不省略；描述符同步。
- 三个上述定点复现脚本，以及当前记录/清单/TASKS。

## 下一步

继续C06军表与Plan联合提交／恢复一致性；C04时间能力保留明确缺口并在C07方法/主张归属中处理，不能凭现有正向固定场景批准跨轮到达主张。最终仍须C12新鲜产品流程生成，不能把本页当收敛结果。

`harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[roster_workflow_tool]`；`harnessToolsCalled=[生产执行器bounded_arrival_control（保存回执边界重放）]`；`uiTraceEvidence=[]`；`agentDecisionEvidence=[]`；`memoryTraceEvidence=[]`；`trainingTraceCandidates=[]`。`rollbackOrDemotionRules=任何物理依赖变化仍命中或unknown被批准，撤销本项结论`；`userVisibleChecks=三个原始红绿结果与修改文件`。离线Teach技能要求使这些注入/重放证据继续trainingTruth=false，未进入实战记忆或Skill。
