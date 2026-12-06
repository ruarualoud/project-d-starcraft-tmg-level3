# T27 / S272：比较审核交付与已存证据续接

## 范围与结论

继续新 P0–P6 工程单步链，原生产 E7Jbhw、旧 B/209/A–F、房间和费用不动。所有角色回复明确为离线注入，不算真实模型生成、战略提升或正式 Plan。原生测量则通过实际产品 Laboratory / Rules 执行，不能用注入值代替。

本轮先修复两处实际控制/传递缺陷，不重跑已通过场景、六域终审或旧查询。T27 5/6、T23 33/36，余 S272/S248/S249/S250 四片；正式 Plan 0/6、新局 0/12。

## 第一个缺陷：作者已改设计，调度没有接下去

- 实际 step49–51：负责人读取新序列能力和旧场景，提交新比较目标；结果已保存。
- step52 没有可执行工作。不是请求失败，也不是设计形状错误。
- 原因：方法退回战略负责人时没有交付当前预执行审核；解析器要求该原件，认定旧审核，随后没有安排补送路径。
- 修复：共享战略输入投影确切当前审核；旧缺送请求使用单独、有来源的补送任务，负责人必须重新确认/修改，不替模型批准。
- 定点 RED：`build/slice272-comparison-redesign-delivery-c12-QQx2Ed`。
- 唯一 GREEN：`build/slice272-comparison-redesign-delivery-c12-Wfz1dM`，8项：安排一次补送、无静默批准、真实审核正文、伪正文拒绝、不重复任务、错军表拒绝、错设计拒绝、旧请求不改。

实际产品步骤随后继续：

| 步骤 | 实际完成内容 | 仍未证明的内容 |
|---|---|---|
| 53–56 | 补送当前审核；读取能力与已存场景；负责人确认新设计 | 未测量、未选赢家 |
| 57–58 | 新比较价值审核保存 | 不是最终 Plan 认可 |
| 59–61 | 方法读取新能力并形成明确双臂序列 | 未执行规则 |
| 62–64 | 预执行审核读取实际合同与共同场景 | 不替代原生合法性 |
| 65–67 | 方法读取原件，保存双方各36样本工作单 | 均值与标准误尚待 |
| 68 | 调度未执行，暴露第二个工程缺陷 | 不能把空执行当完成 |

全部原请求、回复在 `build/slice272-comparison-product-step-c12-TuWd9D/step-N-{request,reply}.json.gz`；不是隐藏思维链。

## 第二个缺陷：不可变事实错误依赖旧任务生命周期

作者明示 `fromEvidenceNumber:652`，选择已保存完整共同场景。编译器却把 `tool-view` 变成 `source:work`；旧 producer 因方法替代已 `superseded`，新工作继承这一状态，两个 measurement 都未发出。其 Native 回执、场景身份和军表/地图/规则来源仍匹配。

修复不是重新激活旧 producer，而是：

1. 已完成编号证据统一解析到对应的完整不可变 `tool:` 回执。`tool-view` 只有展示资格；缺少真实原件不能执行。
2. 同一响应里的未来 `fromStepId` 仍等待真实工作，不能提前当证据。
3. 旧断点自动修复限于未派发工作，核对原作者工作单、原参数、原 producer 结果与保存回执一致，逐个记录绑定替换事件；不改已发送请求、不清历史、不产生原生成功。
4. 已发出、显式退役、错来源、缺回执、参数改变等不自动恢复。

定点 RED `build/slice272-saved-source-delivery-c12-NKIrtJ` 精确复现 `source:work` 错误；修复后唯一 GREEN `build/slice272-saved-source-delivery-c12-Au7puK`，13项通过。包括两条未执行任务恢复、幂等、旧 producer/证据保持不变，以及缺件/错规则/不可用/已派发/退役 owner/错来源/改参数拒绝。此门 0 Provider / 0 Native / 0 生产写。

## 已登记实验，不扩大目标

共同初态 `45b57c7956bed8feed2621b4da43ba1cf238bc580ca3bdd989f77bc7a32dc4ed`，54×36冻结地图；两攻击者到同一 Corpser 最近底盘距离均6寸。current 为 Goliath 四批，alternative 为 Marine 三批；各36条固定种子轨迹，实际 Native 后态逐批承接。可选反应全部pass，后行动能力排除，伤亡偏好固定。

指标是 `expectedActivationIncomingDamage`，包含溢出伤害，不是有效伤亡、占点收益或胜率。已声明差值阈值0.5；必须保留样本数和标准误，不能保证分出赢家，也不能将工程失败解释成负策略结论。

## 运行停点与下一步

修复后从同一 `TuWd9D` 的 step68/event4087/r4 继续，已到 **step83/event4221/r4**。PID22101 正常退出，0在途 Provider/Native。下一项是 `purpose:v3:study:method:3d8592e542a27449:order0:summary`，ready/failure=null；实际请求在 `step-83-request.json.gz`。只从该未完成比较汇总继续，不重算两臂或原场景。

### 本次实际测量与比较

step69 共运行两个真实 `querySpatial`，两臂各36/36轨迹、`complete`、`failures=[]`，同一源状态未变；合计656898ms（约10分57秒，含该步宿主处理，不是模型延迟）。

| 指标 | Goliath，current | Marine，alternative |
|---|---:|---:|
| 含溢出伤害均值 | 8.833333333333334 | 4.888888888888889 |
| 该均值的标准误 | 0.4654746681256314 | 0.2866826622829074 |
| 损失模型均值 | 1.9166666666666667 | 0.8055555555555556 |
| Supply损失均值 | 0.6944444444444444 | 0.05555555555555555 |

实际结果 artifact（保存在同目录 `new-artifacts.json.gz` 键值库）：

- current：`a4b1e38ec2efb44d55ca252afa678c46056fa2aa1eb5e5f1ffdd8df529858105`。
- alternative：`b38b220eb452f1e21ef28269e03ad101bb7c34731c3e45d4f534c083ee0f4097`。
- step82 `compare_observations`：`12799a7df58a0d81b1b98cfd4c999c25d0b10338fe4f07badd3ef2cd924c9f84`，`resultStatus=ok`，`unknownReason=null`，right-left=-3.9444444444444446，登记的 greater_than 0.5 为 false；反向算术为 true。

这证明原工具有可比较的返回，并未证明统计显著性、因果控制完备、整体策略优势或原负责人已采纳。原件明确 `hypothesisVerdict/statisticalSignificance=not_assessed`、`strategyApprovalGranted=false`。不能把“Marine更强”这个方向未成立误写成“Goliath更弱”。

step70–77：两个汇总分别读取原生状态、政策、分布、估计、失败和范围，再保存正确数值。step78–81：后续方法收到两个汇总，读取原件和比较合同，仅提交一个差值工作单。step82不重算轨迹，直接完成保存结果的比较；step83准备比较汇总。没有新的测量、修复或模型循环。

该隔离目录累计37条明确离线注入角色回复、0真实Provider/原生产写。工程全链尚未通过：来源审核、比较结算、负责人最终选择及发布仍待；产品 `comparisonStatus=not_started` 指的是审核/结算未完成，不否认上述工具已经执行。不能据此恢复正式模型生产或宣称有效Plan已增加。

性能另记录为非阻塞待办：已存事实的读取、角色交接和保存步骤约12–54秒；尚未细分归因，不冒称全部属于磁盘或历史上下文。本轮不扩大改动、不重跑已过门。下一只从step83继续，把已经保存的证据交回，不重新采样。

## Diff 摘要

- `roster-comparison-redesign-v1.mjs`：当前审核投影与显式补送，不隐式批准。
- `roster-hypothesis-cycle-v1.mjs`、`roster-decision-workspace-run-v1.mjs`：接入补送控制路径/共享战略输入。
- `roster-saved-native-source-v1.mjs`：统一已存回执解析与有证据的未派发绑定恢复。
- `roster-workflow-laboratory-v1.mjs`、`roster-decision-workflow-v1.mjs`：编译和冷恢复使用同一合同。
- 两个具体缺陷的定点 debug 脚本、离线输入、本文与进度记录。

未安装、联网、删除、提交或推送。`harnessLoopUsed=true`；没有训练资格晋升，`trainingTruth=false`。
