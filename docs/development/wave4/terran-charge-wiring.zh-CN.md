# Terran Charge 原生与 Web 接线

`card:barracks__reactor_/terran-charge-any@1` 是现有规则的新组合。本批新增完整原子 **0**，Wave4 累计 **7/18**。按已提交的成功冲锋开放反应窗口，复用现有的行动优先权、反应额度、卡牌耗竭、IMPACT 分配、防御和伤亡结算。

| 实际消费者 | 接线结果 |
|---|---|
| 冻结卡牌来源与军表构造 | 绑定精确来源，按己方 Reactor 和生物单位为已有 IMPACT 目录增加条件入口 |
| 原生反应窗口与冲锋后继 | 校验成功冲锋记录。Nova 在同一触发点声明反应，保存并先结算已有的强制 IMPACT，随后结算卡牌的独立效果 |
| 近战 IMPACT 与防御 | 按原生模型和目标约束分配骰子，走命中、防御和伤亡；原激活只完成一次 |
| Web 参数表与密封预览 | 显示可选模型和目标，核对所选分配与原生首段命中池；保留双席确认和重入恢复 |

原生用卡、拒绝、护甲与 Nova 四个实际军表情景通过 139 个签名动作，均推进至第二轮 Movement。Marine 分配六个模型各一骰，护甲场景实际使用 Infantry Armor 与 TOUGH，Nova 本身四骰、卡牌一骰。18 项边界、4 项参数表检查和 32 项分阶段近战预览检查通过。[原生证据](evidence/terran-charge-native.public.json) · [消费者映射](evidence/terran-charge-consumers.public.json)

Web 使用同一成功冲锋签名前缀开出的两个房间，通过 16 次确认，其中 Marine 的前两次确认从原日志恢复。390 px 场景的六模型分配表单宽 298 px，未横向溢出。两席均通过恢复重入。9 房共 176 个原签名动作在独立实例中只读重建，包含 Root 3.249 的 9 动作旧目录对照，新签名动作数为 0。[双席 Web 证据](evidence/terran-charge-web.public.json) · [回放验收](evidence/terran-charge-harness.public.json)

入口版本为 Root 3.250 与 IMPACT 条件目录政策 1.0。新 Web 包通过本地导出；全应用类型检查仍有 35 条既有诊断。主 Builder 为 102/119，39 条来源阻断维持隔离。后续继续新单位与势力、整版准入和 500／2000 分 Web 双席验收。[更新总清单](../../../coordination/wave4/implementation-plan.json)
