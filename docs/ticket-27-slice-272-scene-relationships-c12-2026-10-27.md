# T27 / S272 · P3/P5：可执行场景关系与候选引用

日期：2026-10-27。仍属新P0–P6流程，不恢复原生产A/B或B r23/event12227。上一轮为实际工程进展；本轮新增共享工具能力和一次真实自动纠错，不是完整策略验收。

## 为什么做这项修改

FgFdWQ真实85–111反复把“8寸底盘边缘、未接战”写进实验说明，但静态队形接口只检查底盘/碰撞/连续性，并允许已经接战。合法静态候选不一定满足实验条件；不能让模型无限猜坐标，也不能将场景准备当策略结论。

原假设及准则不变：指定条件下比较不使用/支付1CP使用Concussive Shells，按同一Native冲锋概率及声明的局部资源偏好作决策。不能用这个局部比较排名固定未变的Goliath/Medic投资。环境、动作时机、反应资格仍需原生检查，不因几何约束通过而自动获批。

## P3交付：同一静态工具支持显式关系约束

`space.solve_static_formation.relationshipConstraints`：

- `baseEdgeDistances`：两个明确单位的最近底盘边缘距离，使用明确的含端点上下界，单位为毫英寸；不是中心距离。
- `unengagedUnitIds`：复用正式接战图，核对所有敌方单位及地形/高差，不只看测距目标。
- 精确anchors不被移位。只有明确指定anchorRegions时，允许在同一地区内对已经构成的完整队形做有界平移，寻找距离边界；这类候选可不落在原网格节点上，保留原锚点、平移量及约束来源。
- 平移后的全部底盘、连续性和关系重新检查；旧队形的战术指标不冒充新位置指标。Host不选候选、不改权重、不批准移动或冲锋。
- 有限搜索未命中不是连续空间无解证明。精确坐标不满足条件可以返回0候选，不能偷偷挪动。

生产文件：

1. `packages/online-agent-session/static-formation-relationships-v1.mjs`：公开条件合同、Native距离/接战核对、区域内平移候选生成。
2. `packages/online-agent-session/static-formation-query-v1.mjs`：单单位/联合查询共用条件过滤，联合最终态再次检查。新增实际回归覆盖单单位18模型场景；未据此宣称所有联合组合已实际验收。
3. `packages/online-agent-session/spatial-query-contracts-v1.mjs`：正式调用方、实验室说明及纠错引用共用字段来源。

### 真实定点证据

命令仅一次修后执行：`node scripts/verify-slice272-scene-relationships-c12.mjs`。

- 前两次是夹具错误：kL8EdM没有使用原工厂冻结Builder资料；rF78Aw仅从当前work结果寻找被后继替代的历史失败场景。均在目标查询之前停止，0模型调用。纠正为现有冻结工厂及明确不可变回执，不伪造场景。
- 实际RED：`build/slice272-scene-relationships-c12-avyqnd/result.json`，原Native接口对新关系字段返回unknown。
- 唯一修后GREEN：`build/slice272-scene-relationships-c12-RRUHZP/result.json`。
- 原场景父态：`572efb191cc751705b21ee09d302c7fe554b616bb399fea3e4a4d1a444b4cc76`，按实际a49af4db回执恢复，不重演动作。
- 真实18模型候选锚点为(39.648,20)英寸；Native最近底盘边缘恰为8000毫英寸，接战图确认未接战，完整底盘和连续性通过。原模型仍需显式选择整个候选，不能仅复制锚点后重新排队形。
- 该查询30114ms、30次锚点评估，区域357个网格点，有界求解只取1个结果。另三条直接相关检查分别1597/1500/2ms：精确坐标不挪动、约束不满足不给候选、错误目标引用拒绝。
- 总4个真实Native查询，0Provider、0原生动作重演、0原生产写；源workflow和布局逐值保持。已有通过门禁没有重跑。

这个结果只证明条件场景工具可用。**尚未执行两臂冲锋概率、IMPACT结果或策略采纳。**

## P5交付：候选引用的失败分支与角色共用说明

真实112不是新几何工具失败：它仍在修旧工作单的候选引用，`argumentsJson:{}`配`bindings:/selection`，因缺少显式`selections`再次被拒绝。缺容器分支只有模糊的“来源/编号”提示，而已有容器分支说明更完整；不能要求模型从错误提示猜出不同协议。

新增`roster-formation-selection-contract-v1.mjs`作为共享说明，编译器与局部编辑角色共同使用：

- 位置明确为`step.argumentsJson.selections`；已经保存的工具来源与本工作单前序来源分开。
- `/selection`、`/selections`及子路径都不能作为通用字段绑定；它们是模型显式选择命令。
- 缺容器和错误容器都返回同一说明、实际stepId及冲突字段位置。
- 历史失败原件不改；新编辑请求提供当前接口，不从publicReason推断选择。

对应修改`roster-workflow-laboratory-v1.mjs`及`roster-work-order-edit-command-v1.mjs`；原编译器、观察候选后确认与Native门仍保留。

实际112定点门`verify-slice272-missing-selection-feedback-c12.mjs`：q2yRWi RED→PfZnZg一次GREEN。实际原错误继续拒绝且反馈准确；显式正确写法能编译；混入单数/复数绑定拒绝；0模型/Native/原生产写。

### 真实产品纠错，不手填原回复

观察入口`run-slice272-native-design-owner-c12.mjs --resume <同FgFdWQ> --execute-reviewed-study --repair-study-stage`只对实际112停点和对应通过门开放一次纠错，保留旧账/失败/请求；返回后停在工具执行前。

PID13594已exit0。真实113请求含`currentOperationInterfaces.formation_scene`，模型主动返回：

```json
{"operation":"formation_scene","argumentsJson":"{\"selections\":[{\"fromStepId\":\"solve-raptor-formation\",\"optionIndex\":0}]}","bindings":[]}
```

公开理由明确只修改引用、不改变来源/场景/军表/Plan。原编译器接受，方法结果`f5ccf0cfbc0a6dfb4656c658113eaa8ea4bdc705af9ef0e34b8cb62b399f4636`；状态`evidence_ready`，下一`solve-raptor-formation`为ready，停在`stage_edit_returned_for_inspection`。这证明修复实际作用于模型，不仅是注入测试。

## 当前停点与未完成项

- 方法113仍沿用旧区域x42–46/y16–20，**没有主动采用relationshipConstraints**。不能因工具新增就声称当前方法已满足8寸条件，也不能把此旧区域查询成功当实验成立。
- 下一必须让当前方法作者获得最新场景条件能力，并基于同一假设显式表达条件、选择可行区域；不能由Host偷偷改其坐标/工作单/原回复。若旧方法范围与条件冲突，按正常责任回交修订，而不是无界局部纠错。
- 之后才是实际场景核验、同场景两臂Native测量、来源/适用性审核、作者采纳/驳回及Plan实质变化。完整正式生产与P6中文报告仍未完成。
- 原A/B及B r23/event12227未恢复，军表和Plan未改；T27 5/6、T23 33/36、相关余4Slice、工程11/12、正式Plan0/6、新对局0/12不增加。

112/113新增87177units、已知估USD0.006871512；FgFdWQ至113累计8323430units／已知估USD0.926454474＋旧未知费用。不是发票或项目总费用。Native定点检查无模型费。代码未提交、未安装、未删除或刷新官方材料。

Harness记录：`harnessLoopUsed=true`；game=StarCraft；role=experiment_planner/局部方法编辑；工具=同产品静态队形/原生底盘与接战核；无UI或真实对局事件；未生成可晋级Skill/训练真值。降级条件是来源/条件不一致、约束遗漏、测量缺失或越界推导策略；不能因任一GREEN自动批准完整实验。
