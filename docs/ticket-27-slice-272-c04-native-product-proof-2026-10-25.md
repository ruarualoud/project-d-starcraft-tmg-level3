# T27 / S272 / C04：当前动作到控点的真实产品查询

## 结论与边界

当前动作组合查询已经由正式工具编译器、执行器调用真实原生求解器和控点器，不再只有注入证据。修后查询收到2个合法候选，对同一候选逐一计算，2个均不具备目标点争夺资格。保存实际原因并返回方法负责人；不把有限样本未命中当全局不可达，不应用候选，不发放VP。

这是**开发者指定的固定场景工具实验**，不是模型自己形成的战略，也不是新军表/Plan生产。后续已完成真实命中分支和当前快照时间标签的防误用修复（见下节）；跨轮到达／最早到达能力仍缺，C04不整体签完。C05–C10的复用/决策/收口工作仍在原清单。总体3/12、余9子项，T27 5/6、T23 33/36、余4 Slice，正式Plan0/6、新局0/12。

## 后续真实分支与时间语义（2026-10-25）

1. **相同部署候选的后续场景**：恢复已通过的两步前缀，不重演；仅首次将保存的Goliath候选通过Native部署应用到私有副本。随后明确声明Assault阶段假设、保留位置，查询当前Run。原生两候选到marker1最近底盘距离仍约3.878英寸，均不合格；[实际结果](../build/slice272-convergence-c04-native-product-Qj1IGs/08-product-result.json)为`search_incomplete`，不是工程报错，也不证明全部路线无解。没有自动补走整回合。
2. **明确的正向合同场景**：为测试命中出口，恢复上一步保存的Native部署结果（0重演），显式假设Goliath已经在marker1位置、处于Assault；使用原地图及原其它单位，由现有场景工具评估摆放。此位置是假设，不是从预备队到达的证明。随后同产品工具查询Run，得到两个真实合法候选中心(11,24)、(12,23)英寸，均`unitQualifies=true/sideControls=true`，原生Supply总量2:0。[实际请求](../build/slice272-convergence-c04-native-product-aqz1qF/07-product-request.json)、[结果](../build/slice272-convergence-c04-native-product-aqz1qF/08-product-result.json)、[摘要](../build/slice272-convergence-c04-native-product-aqz1qF/report.json)。候选只预览未apply，原状态不变，没有VP结算。
3. **具体表达缺陷**：命中回执原先只有`conditionalArrivalRound:1`及通用未来免责声明，没有把“这里的1只是已选快照轮次，不是从预备队最早抵达轮次”作为结构化时间证据。新增`timeEvidence`，保留原父态、轮次、阶段和动作类型；明确历史未证明、阶段可能是假设、未执行动作、未来和最早到达均未证明。不是把未知消掉，也不改原生规则。
4. **定点一次红绿**：`node scripts/verify-slice272-arrival-time-scope-c04.mjs`使用正向真实原件重放组合器边界，修前[RED](../build/slice272-convergence-c04-time-scope-nRPJRj/result.json)，修后一次[GREEN](../build/slice272-convergence-c04-time-scope-EfFM6u/result.json)。它没有重调Native、模型或旧成功门；不能把回执边界重放称为新增原生测量。原件未修改。

本次源代码变化：组合器的时间字段/公开说明；现有Native探针增加保存前缀恢复与明确的正向固定场景；一个仅复现时间表达缺陷的脚本。原B/A/对局仍暂停，0Provider费用、0原断点写入。

**未完成项仍是TG06**：要回答“从给定部署前提何时可达”，还需要覆盖相应合法时序的有界证据；要说“最早”，还要下界／完备性证明。当前正向场景只能证明在已给定局面的一步行动结果。不能把以上结果升级成历史问题已经解决，也不能为了凑结论自动假设对手pass或模拟整场。

## 实际输入

- 保存源：`build/slice272-product-generation-v645-8aBuEV/workspace/laboratory-sources/efbaf6c1b41dda111e5f9d01be82e932b6c1d6ea3c73b58e0c6e07b19fd4a060.json.gz`，仅只读；源状态hash `adabe1f138b6cfffa6d366d64dd8190fb539b776ffa49681ace92fdcb6f3d1b1`。
- 独立实验：选择player1先行动、Goliath 1当前deploy域、mission-marker-1（12,24英寸），最多2个队形候选；其它单位、地形和军表保持原样。双方其它单位仍在预备队，不能据此推断有敌军在场时的策略效果。
- 原生阶段前缀：同一产品首轮准备→明确选择任务开轮→明确选择player1先行动。没有自动pass、多回合全军演练或模型请求。
- 原暂停B r23/event12227完全未写入；没有建立真实房间、修改原军表或启动对局。

## 步骤与原件

| 步骤 | 实际做什么 | 观察/产物 |
|---|---|---|
| 1 | 用产品加载器核验已有冻结数据 | 规范化数据hash `b2579b83bb9a77b6119730009725a34d4e828d92d302248243bab33863551067`、快照hash `8828471846f5befa2e7eb464d64dfebf834e7aba5c1908381a44b29f5529e105`，无下载/替换 |
| 2 | 隔离场景明确完成原生开轮/先手两步 | [前缀目录](../build/slice272-convergence-c04-native-product-AEkAPT/steps.json)；之后恢复保存后态，不重演这两步 |
| 3 | 编译新工具工作单 | 首次验证脚本遗漏`experimentScope`，在调用工具前被正确拒绝；修脚本边界声明，不放宽产品合同 |
| 4 | 首次真实组合查询 | [原结果](../build/slice272-convergence-c04-native-product-Nbn4PP/08-product-result.json)：原生返回2合法候选，但组合器错误检查`queryReceipt.precision`而非公共回执的`status`，报`incomplete_native_result` |
| 5 | 修公开回执消费与登记 | 不改原生求解/规则：改为校验`ok=true/status=exact`；新增`current_action_arrival`证明类型；接既有比较参与者配置守卫，作者新合同1.19.0 |
| 6 | 仅续验失败的新组合查询 | [修后结果](../build/slice272-convergence-c04-native-product-64HI22/08-product-result.json)：1次真实求解＋2次控点，2候选均不合格，`search_incomplete`；无工程错误字段，不宣称无路 |
| 7 | 核对源状态与结果范围 | [零修改证明](../build/slice272-convergence-c04-native-product-64HI22/09-source-immutability.json)：原状态/Builder/规则身份未变；候选未apply，未得VP，未证明未来/最早到达 |

修后实际[产品请求](../build/slice272-convergence-c04-native-product-64HI22/07-product-request.json)、[描述符](../build/slice272-convergence-c04-native-product-64HI22/06-product-tools.json)、[结果摘要](../build/slice272-convergence-c04-native-product-64HI22/report.json)均可查。没有LLM调用，因此本实验没有模型prompt/回复；不拿工具参数冒充模型决策。

## 控点结论具体是什么

- 当前原生控制阈值3000 milli-inch（3英寸），标记半径630 milli-inch，全部竞争单位仍纳入计算。
- Goliath的候选底盘到marker1最近距离约4.446英寸（来自同候选原生关系结果）；原生不合格原因是`no_model_within_three_same_elevation_and_line_of_sight`。
- `unitQualifies=false`与`sideControls=false`分开保存；未部署的单位逐个保留`not_on_battlefield`原因。
- 两个候选本次有相同`actionHash`。这是求解器返回的不同选项身份对应同一动作，组合器仍查询了两次；列为C05可复用/去重项，不能算两个独立策略或更强证明。没有因此重复实际应用动作。
- 整体`search_incomplete`表示此次有限搜索没有正面见证，不是回执传输失败；其它合法候选和后续行动仍未知。必要事实不能直接因此批准，后续由C07所有者出口处理。

## 已修问题与定点证据

1. **真实公共回执字段误用**：新组合器按内部adapter的`precision`消费公共service回执；此前注入夹具也使用了该内部字段，未能发现接线差异。以真实失败原件定位后修消费字段，夹具改回公共形状但不重跑旧已过门。修后以真实产品查询验证，不补造回执。
2. **新工具无法被调查合同诚实表达**：补`current_action_arrival/conditional_witness/current_state`；未来和最早到达仍不宣称支持。当前不是改写旧问题来凑工具，而是允许新作者明确申请确实存在的当前动作查询。
3. **比较参与者配置守卫遗漏新操作**：将新操作接入既有检查；显式比较意图的small/large配置不符必须在原生查询前返回，不把选择说明当已经改表。

第2/3项定点命令`node scripts/verify-slice272-current-action-registration-c04.mjs`，一次[RED](../build/slice272-convergence-c04-registration-m9JPoF/result.json)→一次[GREEN](../build/slice272-convergence-c04-registration-SF2hOt/result.json)，未重跑C01–C03或前轮Supply门。

## 验证环境问题，不是产品修复

最初交互执行接口10秒超时后会话被重置。改用长调用后，又发现该交互环境的`structuredClone`产生不同对象原型：JSON及hash完全相等，严格深比较仍不相等。两次实验室开轮尝试由此被拒；对同状态直接调用任务内核可成功，进一步证明需隔离执行环境。诊断记录位于`build/slice272-convergence-c04-native-matPAQ`。

最终改用普通`/usr/local/bin/node`子进程，产品开轮和先手均成功，未改任何规则判定或放宽`isDeepStrictEqual`。随后脚本只补自身缺失的实验范围并恢复前缀。真实组合查询失败后，修改消费字段再做一次对应查询。**不把环境错误、脚本输入错误与产品接线错误混为一个模型纠错循环。**

本轮新增真实Native证据，无Provider费用；没有重跑原B、旧审核或任何对局。

## 冻结材料前置结论修正

导出报告的4项“原字节不等”保留原结论，导出ZIP与原字节均不改。但产品锁对Firestore按`canonicalHash`校验；同加载器还核对规范化dataset/snapshot常量，本次成功。故**不能将导出的原字节差异直接列为本机产品执行阻塞**。原始字节复现要求与产品规范化数据一致性是两个验收口径。未读取/导出API凭据，也未替换冻结文件。

## 下一步与harness记录

继续C04的TG06有界时间能力；当前动作真实正反分支和时间标签边界已分别有证据。C05复用当前操作重复候选与保存证据；C07负责把有限搜索结果交回策略决策，避免同一问题无限重试。不启动生产，C12仍须新鲜完整真实生成。

`harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[roster_workflow_tool，无模型调用]`；`harnessToolsCalled=[bounded_arrival_control,space.solve_formation,mission_marker_control]`；`uiTraceEvidence=[]`；`agentDecisionEvidence=[]`；`memoryTraceEvidence=[]`；`trainingTraceCandidates=[]`。`rollbackOrDemotionRules=任何状态/候选错配即撤销本工具证据；有限未命中不授全局否定`；`userVisibleChecks=上述真实参数、候选、控点与零修改原件`。
