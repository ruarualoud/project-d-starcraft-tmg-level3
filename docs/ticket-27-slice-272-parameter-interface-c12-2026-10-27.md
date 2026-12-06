# T27 / S272：模型参数与工程封装分离（2026-10-27）

## 范围与结论

P2/P3 产品工作，非旧大调查恢复。具体真实失败：E7Jbhw 的 `ebf4b38d…` 将骰子描述对象放进 `chanceReveals` 数组；时序输入校验只看数组外壳，实际进入 Native 搜索。上一轮 `e388b737…` / `6dfde399…` 则把骰子合同当结果，后续仍要求整单重写。

已完成两个工程交付物，尚不证明策略优化或正式 Plan 准出：

1. **统一源端校验**：Native 动作与有界单单位时序共用 `pregame-native-chance-input-v1.mjs`。原生规则仍判断骰数、顺序、范围、结算；输入模块只统一表示，不选骰、不采样、不把字符串或描述对象猜成结果。编译器统一标记尚未执行，避免源模块抛错漏标而绕过已有局部修改入口。
2. **参数输入 Interface**：产品角色的当前骰值补参只接收 `initiativeRolls`，Host 原样继承工作单、实验范围、单位、目标、绑定和完成点，按源定义组装 `initiativeOutcome.chanceReveals`。原字段错误整体替换，不解析自然语言、不替模型选值。参数提交仍走原编译器、证据权限与 Native。可读取材料或明确归还策略负责人，不强迫选择骰子。

底层参数映射 Module 可接其他源合同；**本次已接入的参数-only 情形为时序工作单的先手参数错误，包括编译拒绝，以及同源、单查询、已完成但未解决的只读运行时失败**。不能宣称所有工具首轮输入都已完成简化。一般未执行编译错误可进入既有保留工作单编辑入口，不再因错误漏标而退回整单生成。

## 实际输入与工程接缝

保存请求：`build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226/artifacts/ef957ef29fa76ae6887bf380a4b4a6892a2afb7488abec4d11acba3032166d77.json`。

原输入25块、promptNodes 200,146字节，Provider实际输入53,049 units。模型需重新输出完整工作单和内嵌 `argumentsJson`。

新接缝：原失败单 → 同一源校验定位参数 → 专用局部请求 → 模型显式参数 → Host 封装 → 原编译器。策略目标与未知问题不因补参而结案。新请求保留当前实验用途/条件、其他参数、当前操作权限、所请求的实际读取结果和来源检索入口；全局军表/历史菜单不自动重注入。

## 定点验证（非真实模型决策）

- RED：`build/slice272-parameter-input-c12-W3Vn5Y/result.json`。实际错误嵌套结构被接受，实际产品角色没有参数-only入口。
- 修后：`build/slice272-parameter-input-c12-oNATNb/result.json`。源校验/编译前拒绝通过；新 Schema 的整数范围超出现有注册器支持，角色门失败。
- 修正 Schema 后：`build/slice272-parameter-input-c12-7tHETK/result.json`。`map(structuredClone)`误传索引为第二参数，角色门失败。这是本次实现错误，非模型失败。
- 按明确修复后一次追加授权：`build/slice272-parameter-input-c12-FX8lW5/result.json`。仅未过角色门通过，已过源校验未重跑。

产品角色使用真实保存任务和输入，经原 `createRosterWorkflowReadRoleExecutorV1`，注入 `[2,2,2,2]` 作为传输探针。逐值断言输出仅替换先手参数；原工作单其余字段不变。拒绝嵌套描述对象、数字字符串、夹带单位修改。无新付费 Provider、Native、生产写入。原付费输入输出不变。

新 promptNodes **21,473字节，较同任务旧请求减少89.27%**；这是字节比较，不是实测Token/时延/策略等价。注入探针完整请求见上述 FX8lW5 的 `request.json`，投影见 `result-projection.json`。

## 当前运行边界

08:18:32Z实查 PID40059仍活，event1937仍是旧码已经派出的时序搜索。已向此精确 PID 请求 SIGTERM，产品停止标记只在当前操作结束后退出，不丢弃结果；尚未重新启动。该请求不是付费模型调用。不能因等待超时清 pending、改断点或重复执行。

当前实现没有覆盖旧在途代码。正式 Plan 0/6、新局0/12；T27 5/6、T23 33/36、相关余 S272/S248/S249/S250 四片。单单位路径仍不证明整军顺序或未来得分；无见证仍不代表方案更差。

## 真实 Flash 单次证明及运行时接线

08:26:21Z用保存的同一任务、相同产品角色执行器和安全Provider边界，做一次隔离真实调用，不注入模型输出、不写原workflow、不运行Native搜索。目录：`build/slice272-parameter-input-live-c12-zGEmqf`，含 `request.json`、`reply.json`、`result.json`、Provider公开事件及隔离操作记录。

模型实际选择 `supply_parameters`，只提交 `initiativeRolls:[2,2,2,2]` 和公开理由，明确是条件假设、非预测；原编译器通过，`failedWorkOrders=[]`。Host只组装该参数；其余工作单内容保留。单次无纠错，deepseek-flash，输入8339/输出109/总8448 units，耗时4674ms。旧保存请求输入53049，下降84.28%，但任务已缩为局部参数操作，不能声称全局策略等价提速。冻结计费快照 `b1656881…`、peak，估USD0.002481972，非服务商账单，旧费用不清零。

旧PID40059在拟定点终止前已自行完成并按安全停止退出。保护检查得到STOP_BOUNDARY_CHANGED，**没有执行SIGKILL**；日志有finished/stopRequested，PID已ESRCH。真实终点event1940，原结果 `aee7cac0590e5efc274a944188535d8b3ba2b5632c0f2d7951bc616860118ec0`：168状态/180动作尝试/13条Native骰子输入错误，无到达见证，不能据此评价路线或策略。

此真实运行时入口原未走新参数接口，`build/slice272-runtime-parameter-c12-aAYC2I`复现RED。新增只读来源恢复：核对repairOf、原作者结果、相同scope、原参数、单个只读query、13条同类输入错误；取回作者原工作单，不从文字重构，不复演多步前缀/Native动作。`build/slice272-runtime-parameter-c12-T4xMOd`唯一GREEN，0Provider/Native/生产写，原方法除参数外逐值不变。之前通过的门未重跑。

08:35:54Z PID73748从同产品E7Jbhw event1940用普通`--resume`续行；无pending、无重置、无历史回复导入。日志 `product-parameter-c12-2026-10-27T08-35-54-590Z.log`。

### 正式产品实际采用

event1947保存真实产品结果 `bbc37bda90f8bc9bcacbed1c463e6bb7be815bff633dea743735299eb285b8af`；请求 `7ed0e4baba99179a3775a7c8bc56a67af337590a879e056e450b69dae64649b0`，回复 `8a665625fd6ab4dda703c0fd23fb1b7a462c785cbee0570ab7f046c0ba748e39`。模型真实选择 `supply_parameters`，值为四个2，明确是条件假设而非预测；这不是导入隔离实验回复。

原编译器无失败，原stateRef绑定仍引用415；结果明确 `source_owned_parameter_assembly_v1`、`acceptanceGranted:false`。模型输入7359/输出120/总7479 units、4468ms，promptNodes16339字节。相对原整单请求53049输入减少86.13%；只证明此补参职责的开销减少，不把全局策略质量或整段搜索速度等同。

按同冻结peak费率，这条估USD0.001523796；连同隔离一次，本次两条新增15927 units、估USD0.004005768。E7Jbhw当前158条唯一已返回产品调用合计10359480 units，旧账/未知费用保留，完整旧费用总账未在本次重新估价。

当前event1950为模型新参数下的真实Native时序查询，PID73748活，尚无到达见证，不重复启动。下一观察该查询与P4/Teach实际采用；不能将参数通过或搜索启动当作策略闭环/整流程准出。

## 本次文件变更

- 源合同与校验：`pregame-native-chance-input-v1.mjs`、`pregame-single-unit-temporal-v1.mjs`、`pregame-scene-laboratory-v1.mjs`。
- 原产品编译/角色接线：`roster-workflow-laboratory-v1.mjs`、`roster-workflow-read-role-v1.mjs`、`roster-work-order-edit-command-v1.mjs`、`roster-workflow-semantic-repair-v1.mjs`。
- 参数 Interface：`roster-tool-parameter-command-v1.mjs`。
- 两个具体缺陷复现脚本及一次真实调用脚本：`verify-slice272-parameter-input-c12.mjs`、`verify-slice272-runtime-parameter-c12.mjs`、`run-slice272-parameter-input-live-c12.mjs`。
- CURRENT_WORK、根TASKS、根PROJECT_MEMORY和本文；保留其他游戏编辑。无提交、推送、安装、删除或官方数据更新。
