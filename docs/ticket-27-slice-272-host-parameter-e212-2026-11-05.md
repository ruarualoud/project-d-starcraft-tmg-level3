# T27/S272 E212：无参操作、Host校验及已保存回复恢复

属于P2/P3/P5。P0–P6仍3/7、T27 5/6、T23 33/36；剩余272/248/249/250，新局0/12。本项不证明战略提升或最终Plan准出。

## 原件与原因

原C/DS r26，方法`5c1faa893f39c9ec`：

1. 请求`aca8fa10…`、回复`1663d317…`选择只读`map_deployment`，但附加空`parameters:{}`。该无参操作被共享解码器拒绝；没有任何待补的语义选择，本应由工程消除空占位。
2. 模型随后正确修订，请求`e4112cef…`、回复`091cd99f…`均已保存，176772 units。Host内部校验误用Provider的128KiB发送限制：实际发送Schema128502字节合法，内部补标签后的Schema131219字节超限。错误发生在本地回复消费，不是Provider不可用或模型拒绝。
3. 外层把本地异常归unknown；恢复器原先只对进程中断接受“回复已保存、当前派发尚无结果”的证明，对普通本地异常不接受，导致无法消费已付费答复。

`build/slice272-host-parameter-e212-Wupg5M/red.json`用两份原回复分别复现，含字节数和真实堆栈。四支E211进程已全部exit0后进行源码修改，原运行不手改。

## 源修与责任链

| 文件 | 修改及消费者 |
|---|---|
| output-contract-registry-v1 | 增加Host内部值校验：保留相同Schema节点/类型/字段检查，不套Provider发送容量。Provider合同注册与发送检查不变 |
| roster-host-step-kind-v1 | 仅当删除空parameters后唯一匹配一个完整无参操作时消除占位；非空/歧义/缺必要字段仍拒绝 |
| roster-operation-step-repair-v1 | 局部纠错合并使用Host校验，不改变修订语义 |
| roster-experiment-operation-command-v1、roster-work-order-edit-command-v1 | 首次/编辑共享Host校验；仍使用原工具编译和执行器 |
| roster-decision-envelope-v1 | 相同无损映射可被保存答恢复识别，不要求额外付费纠错 |
| roster-workflow-read-role-v1 | 已保存回复的精确请求身份、派发、作用域、回执及未消费证明适用于本地unknown异常；未知在途请求不重发，同一失败消费不无限重试。保留原有调用前恢复分支 |

模型的单位、场景、方法、顺序、未知项及语义选择不变。没有删除Provider容量检查、放宽实际规则或替作者批准结论。

## 实际验证

唯一脚本：`scripts/debug-slice272-host-parameter-e212.mjs`。
证据：`build/slice272-host-parameter-e212-Wupg5M/green.json`，最终进程63792 exit0。

1. 两份真实回复均通过相同完整解码器，产生相同工作单；非空多余参数及缺上下文仍拒绝；Provider容量限制仍有效。
2. 保存答恢复具有精确原件证明；在途请求、已消费答、同答再次失败、回执身份不符均不授予恢复。
3. 从原C工作流隔离副本经正式Product启动自动恢复，消费原`091cd99f…`，旧调用、费用及原错误保留，进入真实工具说明补读。
4. 实际确认请求收到保留提案。一次明确标注的离线`submit_retained_work_orders`注入后，同Run生成原`map_deployment`工具步骤；不另造生产接口。
5. 实际冻结地图查询返回`certified_deployment_geometry`：standard-d6-1，player1=`red-entry-1`、player2=`blue-entry-1`。后继事实汇总实际输入包含`deploymentGeometry`。这不证明三单位联合到达。
6. 冷开同Product，原回复消费、工具结果、后继输入与费用保持；准备未发送的汇总请求正确恢复ready；原C工作流字节不变。

总计0真实Provider调用、1离线确认注入、1实际只读地图查询，未执行对局或重算火力/时序搜索。正式生产的后续确认仍由真实模型选择，不能把注入当模型策略证据。

验证缺陷也保留：首次夹具误要求补读后直接evidence_ready，实际正确是needs_model_choice；第二次夹具语法错误，未执行任何产品操作。修正后从已保存消费断点只续余项，前两项通过证据不重跑。源码修复和夹具修正分别记账。

## 同版恢复范围

- C/DS：本项覆盖原保存回复恢复→工具说明补读→确认→实际地图查询→汇总输入→冷恢复；后续联合时序沿E209已有授权/接口证据，原中断不能当不可达。
- C/K3：r24分项审核/读取；E210完整无效回复恢复证据复用。
- D/DS：r31实际比较结果`b2a45bb2…`和真实摘要`ea736d2d…`已返回；下一方法`dbd524736b88de0d`负责读取已有两臂证据并形成局部结论，不表示已批准战略。
- D/K3：r32来源审核分项已返回，父级审核待汇合；没有新改表结论。

运行参数及源码版本记录于`build/e212-live-current.json`。原B r23/event12227、A2/B2、新局不动；未安装、提交或清理。既有通过门不重跑，本项完成不增加P验收数量。

### 原生产首次观察

`build/e212-live-observation.json`：原C/DS已自动消费091cd99f保存答，correction=null，原两次调用及175237/176772 units均保留，没有新增包装纠错请求。真实补读/确认交接原件为41ad0f19…，尚未宣布地图查询或联合实验完成。四个66571–66574真实句柄仍存活；这是生产恢复证据，不是完整收敛。
