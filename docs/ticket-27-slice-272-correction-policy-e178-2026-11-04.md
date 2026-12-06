# 新请求纠错目标与当前要求一致

Ticket 27 / Slice 272。只修 C/DS 已观察到的要求冲突。

## 原因与范围

E177 更新了 assignment 的预算要求，但 read-role 从旧付费纠错继续项恢复 active errors 时仍携带必须花满气的旧指令。真实请求 095eda79… 中，currentResourcePolicy 明确 gasExhaustionRequired=false，local_contract_feedback 却要求 fill BOTH。这不是 Native 军表计算错误。

Producer：当前用户要求及 Host 预算政策。Consumer：新生成的纠错消息。保存的付费请求、模型回复、原错误原件均只读。投影只识别 construction_required_work_has_no_next_step 的 typed resourceTargets/budget；删除已撤销的气目标，混合目标中保留矿物；来源错误和其它错误保持。retiredRequirements 记录撤销原因与旧 reply 身份，不能冒充纠错成功。

## 实现

- roster-workflow-readiness-v1：统一反馈投影，不凭文本关键词认定规则或合法性。
- roster-workflow-read-role-v1：只对新请求接入；原 pending 重试、保存回复重验不改。
- debug-slice272-correction-policy-e178：使用真实 C 的旧停点隔离副本，经同 Product 读取当前 Plan、保留原失败与费用，再检查冷恢复。无真模型、无 Native 重算。

## 当前证据

原请求定点 RED：build/e178-real-request-red.json。首个产品夹具错误选中后来停点，那里已经没有旧气目标，TBbtJr 失败如实保留；它不是根因复现。改为原先保存的四调用 r22 断点，qfan2F 验证中。只有受影响产品门通过才续真实 C/DS；其它已通过门不重跑。

## 工程最终结果

qfan2F 已通过3/3：同Product新反馈与真实Plan读取交接；混合目标保留矿物与来源义务；冷恢复、原始生产字节与调用前缀保持。0真实模型/Native。第一条注入回执用了decisions而当前接口要求questionRepairs，被准确拒绝；只修夹具字段，从同一测试断点补余项，已通过输入检查未重跑。保留两份注入记录及失败。

生产代码只改2文件。C/DS允许按既有“明确修复后追加一次”授权从原r22继续，仍须正确处理来源与当前预算，不能把本工程验收当军表/Plan最终通过。C/K3和D已有请求不改写。
