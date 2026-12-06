# T27 / S272：设计条件直接传到方法与工具

## 本项交付与结论

所属 P1 / P3 / P5。实际121已证明：工具参数可以合法，但不是原设计要求的场景。本项把几何条件从反复文字转述改为设计拥有的结构化输入，接入现有工作单编译、绑定后的执行前检查、Native候选结果检查和保存结果读取。没有新增规则计算器，没有运行模型或恢复原生产。

**定点工程门已通过，不是实验成功、策略改善或正式 Plan 准出。**新条件仍需真实设计作者填写并经同一前审；旧r16没有这些字段，保持历史原样，不自动把“8寸”转换成某个容差。

## 实际缺陷

来源：`build/slice272-native-design-owner-c12-FgFdWQ/request-121.json`及`reply-121.json`，保留原件。

1. 原设计Raptor到Marine约8寸，方法实际传0–8000 milli-inches。
2. 方法声称Goliath/Medic保位，实际五支单位全部进入区域重排。
3. 声称保留分支，却未指定父态，实际回到根场景。
4. 这些输入能通过旧工作单编译；不是单纯模型返回格式不合法。

原查询的128次评估、0候选不是无解证明，也不是策略假设被反驳。此次没有重算这条查询。

## 实现

- `static-formation-relationships-v1.mjs`：共享Native关系字段Schema和输入形状归一化。底盘测距、接战图、队形搜索算法未改。
- 新 `roster-comparison-scene-contract-v1.mjs`：统一设计几何条件、显式源要求、方法参数运输及候选结果核对。方法可省略重复的关系字段，由绑定的原设计准确传递；若主动提交不一致的范围则拒绝，不覆盖原回复。
- `roster-comparison-purpose-v1.mjs`：新作者输出purpose v3，加入`sceneRequirementsByArm`；v2仍可读，不静默升级或沿用旧前审为新执行授权。
- `roster-comparison-decision-test-v1.mjs`：同一前审/后审决策合同携带这些条件，不产生第二份策略目标。
- `roster-comparison-observation-v1.mjs`：共享/单臂工作单从原purpose派生实际条件。共享步骤要求两臂条件相同，不能误合并不同实验。
- `roster-workflow-laboratory-v1.mjs`：编译时运输；动态绑定后、调用前再次核对；结果中核对完整Native关系测量。无候选和条件不符保持未完成。保存结果读取也做同一候选判定，不重放Native。
- `roster-workflow-order-failure-v1.mjs`：缺设计条件走已有设计责任回交，不生成另一个只会猜参数的纠错任务。
- `verify-slice272-design-scene-contract-c12.mjs`：真实121复现及本次直接相关异常注入。

### 两种“保持位置”明确分开

`preserveSourceUnitIds`只表示本次选定源场景中这些单位不允许重排。它**不是**“未来两臂位置相同”：后者应先构建公共场景，再分支并使用已有完整状态比较。

原r16只要求Goliath/Medic跨两臂相同，不因此被Host改成全程不许移动。本次测试中把它们列入保位集合是明确的合成设计输入，用来复现121局部方法的文字/参数矛盾；没有写入真实设计。

## 定点执行记录

命令：`node scripts/verify-slice272-design-scene-contract-c12.mjs`。

| 次序 | 保存目录 | 结果和处理 |
|---|---|---|
| 原缺陷RED | `build/slice272-design-scene-contract-c12-kpOEvC/result.json` | 真实121被旧编译接受，未阻止条件/来源缺失 |
| 修后首次 | `build/slice272-design-scene-contract-c12-OLIPQe/result.json` | 新Schema的nullable分支外多写description，不符合现有子集；本次实现错误 |
| 定点修后 | `build/slice272-design-scene-contract-c12-KlXffB/result.json` | 新数组未声明该子集要求的minItems；本次实现错误 |
| 集中修正后一次补验 | `build/slice272-design-scene-contract-c12-fZZYz5/result.json` | passed，exit0；按用户既有“明确修复后三轮外补一次”授权执行，之后不重跑 |

最后一次实际穿过：

1. 原121→同产品编译→设计责任回交分类，未调用Native。
2. 显式注入设计条件→实际设计读取器接受v3，旧v2仍可读。
3. 缺源被拒；显式源和省略重复条件时，准确运输原设计条件。
4. 放宽距离、重排明确保位单位被拒。
5. 实际executor执行入口注入绑定后0下界，调用Native前被拒，Native调用计数0。
6. 只读既有RRUHZP真实Native八寸候选，核对实际测量通过；篡改测距的注入即使保留passed也不通过；空候选不算反驳或无解。
7. 原121回复、原工作单和workflow文件未改变。

这些合成故障/作者条件仅是测试输入，不是新模型选择、原生测量或正式生产证据。0 Provider、0新Native查询、0原生产写；没有无关测试重跑。

## 仍需推进，不得冒称完成

1. 真实作者明确几何范围/容差与有决策意义的条件，使用新合同；若这个实验不能影响实际选择，应退回战略责任人，不继续付费摆场景。
2. 完整场景应用后、首个干预前的条件检查，以及旧候选被后续步骤直接消费时的覆盖，仍须进一步接线与实际证明。本门证明的是编译、实际执行前参数检查和候选结果核验，不是全部场景生命周期。
3. 无掩护/无Creep、阶段、支付、反应时机不由距离/未接战证明；仍须从对应Native来源核对，不能因新几何合同通过而略过。
4. 两臂完整测量、来源审核、作者取舍与真正Plan修订仍未发生。本次不对Goliath/Medic投资排名，不把几何可摆放称为策略更好。
5. 后续真实运行必须继续分块同产品链路，不直接续旧121的候选应用，不手填原作者回复或清历史。

当前仍121请求，已知估费用USD1.029815148＋旧未知，本次新增模型费用0。原A/B及B r23/event12227保持暂停。

T27 5/6；T23 33/36；相关余S272/S248/S249/S250共4片；工程11/12；正式Plan0/6；新局0/12。不增加最终验收数。

## 后续定点交付：实际入场快照与干预前检查

`verify-slice272-scene-entry-c12.mjs` 已完成一次 RED→GREEN：

- RED：`build/slice272-scene-entry-c12-8aOVBx/result.json`，旧冷恢复没有检查实际入场条件。
- GREEN：`build/slice272-scene-entry-c12-yJwppt/result.json`，PID57841 exit0；没有重跑此前通过的门。
- 实际只读恢复保存的18模型合法队形，Native测得最近底盘距离4463 milli-inches，且Raptor与Goliath接战；这不是注入设计所要求的8000 milli-inches/未接战场景。工程现在将其标为not_ready，而非测量成功。
- 实际executor在该错误入场上拒绝观测，Native查询分派计数0。
- 同一Native关系核检查已有八寸完整候选。注入的合法动作后态/冷恢复传递测试保留已验证的初始场景条件，不错误要求冲锋后仍然八寸；换设计或重新构造几何不能借用该见证。
- 注入设计与动作后态仅是工程测试材料，不是新作者选择、真实冲锋或策略证据。0 Provider、0新Native动作、0旧动作重演、0原生产写。

实现文件：新增`roster-comparison-scene-entry-v1.mjs`；更新`roster-comparison-scene-contract-v1.mjs`、`roster-comparison-observation-v1.mjs`与`roster-workflow-laboratory-v1.mjs`。共享步骤不能合并不同的两臂入场条件；聚合需各臂对应的已核验入场来源。

### 不能由本门推导的结论及剩余接线

实际入场几何、执行合法性、可测效果、决策价值是不同层次。本门不证明阶段/掩护/Creep/支付时机、完整端到端恢复与错误责任回交均已通过，也不证明作者新合同可正式生产。只读复核另发现：`assessRosterComparisonDecisionPreflightV1`要求purpose v3，但`rosterComparisonDecisionTestErrorsV1`在requireCapabilities时仍限定v2；这是下一次真实请求前必须定点修复的版本接线矛盾，本轮未修，不能据解析门通过宣称完整前审可用。

### 用户明确的实验价值边界

实验须从当前真实策略选择及可证伪假设出发：预先说明适用场景、可选方案、测量能区分的效果、资源/机会成本，以及支持、反驳、无实质差异分别如何影响选择。有效测量须能给出限定范围的结论；非法场景、工具失败、缺测不是成功Teach，也不能以保存未定资产替代设计合理性。直接规则查询即可回答的问题不应膨胀成多步实验。

当前“任何正的冲锋成功率下降都值得1CP”只是原作者声明的偏好，不自证战略合理。应先论证其保护的具体Plan目标、替代资源用途与取舍依据；原局部反应实验不允许排名未变化的Goliath/Medic军表投资。前审、执行、后审使用同一设计判据；后审发现真正设计错误可拒绝结论，但必须指明原判据/证据的问题，不能另增无限成功要求。不能保证替代方案一定更优，也不能强行制造更优结论。

真实停点仍121，原A/B及B r23/event12227不动；无新增模型费用，整体计数不变。下一是修复已定位准入版本矛盾并核对实际设计的决策价值，再决定是否执行同题比较；不盲续旧121候选应用。
