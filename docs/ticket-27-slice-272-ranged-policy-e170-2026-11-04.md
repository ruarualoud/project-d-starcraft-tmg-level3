# E170：射击实验选择与合法停止

归属 T27/S272 P2/P3/P4。此文件先定义接口与门，不代表完成。

Producer 为方法作者，选择实际已观察的武器顺序、一个明确目标、伤亡偏好与停止政策。Host 将单目标武器清单展开为各批次 targetUnitId；多目标或特殊参数仍使用原显式 steps。二者互斥，不能从 casualtyPolicy 猜攻击目标。

Consumer 为原 ranged_activation_probability、同一工作流编译/执行检查，以及网页共用 room-backed spatial adapter。说明、形状校验和展开函数在同一合同文件；实际射程、目标、伤亡与 finish 继续由 Native 给出。

新增显式 finish_after_list_or_lost_target 政策：所有声明武器在初始场景必须可对指定目标合法射击。后续批次因原生状态变化不再有该目标时，记录该分支并通过 Native 的 finish 结束本次激活。不得自动换目标、补造攻击或把损失机会记成失败样本。首次就非法、原生计算异常、没有合法 finish 仍返回真实错误。旧 finish_after_list 保持严格的原语义，不修改旧回执。

准入证据：真实 DS37 原始三批次前缀、固定 seed 与一个样本足以复现本 bug；不重算 K3 的256样本。新政策输出须保留相同骰子、同样移除 model-1，记录第4武器没有目标、通过 Native finish，真实均值仅为这一条件样本而非比较胜负。产品父级/冷恢复通过前不调用真实模型。

## 已完成的定点工程证据

- 形状 RED：`build/slice272-ranged-policy-e170-byRryw/result.json`，旧合同拒绝 weaponSequence。
- 一次局部 GREEN：`build/slice272-ranged-policy-e170-168zEm/result.json`，明确目标展开、旧输入保持、冲突/空目标/重复武器/多余字段边界通过。
- 同产品 `build/slice272-ranged-product-e170-b2ffTk/result.json` 最终2/2，PID98245 exit0。首次调用实际执行了Native，但共享外层返回检查未展开简写，误判 identity_mismatch；随后统一输入/执行/返回归一化，保留旧unknown，只续未过门。原结果与失败记录留在同一隔离工作流和 prior-native-result 文件。
- 实际新政策保持原三批骰子、转移hash、伤亡结果逐值相同；第4批精确指定目标由Native确认 NO_VISIBLE_TARGET_IN_RANGE，记录 activation_ended_target_unavailable，Native finish合法结束。一个固定样本损失1模型/1 Supply，incomingDamage=9。不能据单样本给出胜负或稳定概率比较。
- 本门累计2次Native查询、0真实Provider、0离线模型注入；原生产workflow字节不变，冷恢复结果不变。只证明工具调用与结果持久化；P3完整方法依赖、事实汇总/作者取舍及全工具E171仍未完成，不恢复模型。

## 生产改动

共享 `ranged-activation-query-contract-v1` 负责说明、字段检查、单目标展开；工作流编译/执行、概率执行器和 `spatial-action-query-runtime-v1` 返回身份检查均调用它。原生 query batch 的 targetAvailability 复用与菜单相同的 contextFor，只识别确切的无可见射程目标；其它原生错误继续抛出。未修改伤亡/射程/掷骰规则。
