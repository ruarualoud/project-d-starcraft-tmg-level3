# T27 / S272：不可执行设计回交与真实模型验证

2026-10-26 17:35。所属 P2/P5，产品消费者 P6。本轮是进展，不是正式产物完成。

## 结论

此前存在可复现的合同矛盾：设计提示允许报告测量能力缺口，但 `finish` 强制提交一个完整实验。现在允许互斥的两种完成结果：提出一个可验收设计，或者返回具体能力缺口／没有有效比较点。后者保留原选择、假设、障碍、所需变化和原件引用，交战略作者；不执行实验、不批准事实或 Plan、不计策略比较成功，不自动再买相同设计。

真实 Flash 已完成新接口验证：先读源卡和工具；第二次返回能力缺口；因为引用了尚未读到的旧设计／审核，系统按既有来源交接补读，再由第三次确认。没有格式纠错、没有 Native 执行。**这证明诚实回交可用，不证明缺口已补齐或策略已改善。**

T27 5/6、T23 33/36；相关剩余 S272/S248/S249/S250 四片；工程11/12、正式Plan 0/6、新对局0/12不变。原 A/B 与原 B r23/event12227未修改／恢复。

## 修改内容

| 文件 | 行为 |
|---|---|
| `roster-comparison-design-return-v1.mjs` | 单一结构化返回合同、互斥验证、来源投影；`reasonVerified=false`，不因能解析就批准缺口理由 |
| `roster-workflow-read-role-v1.mjs` | 设计合同1.3.0、普通／综合／局部反馈路径可诚实返回；沿用真实来源读取与确认，保留公开原文 |
| `roster-comparison-purpose-v1.mjs` | 提示与输出能力一致；合法控制返回不当作旧格式故障重试 |
| `roster-hypothesis-cycle-v1.mjs` | 当前事实绑定下识别返回；一次性交回战略作者；冷恢复不重复排队，不借旧实验批准新问题 |
| `roster-comparison-redesign-v1.mjs` | 作者显式重设计也可接替“没有 purpose 的返回”；同来源／当前版本／在途写保护保持 |
| `roster-decision-product-journey-v1.mjs` | 网页产品早期Teach即消费返回，不必等军表满分才回交 |
| `run-slice272-decision-test-proof-c12.mjs` | 明确记录一次修复后第4版；原第3版pending和未知费用不动；新请求用共享产品Provider Boundary；诚实返回不被送去实验前审 |

没有新战术偏好、自动军表选择、观察值手填或全局循环放宽。

## 定点工程验证

### 设计输出 → 调度 → 显式重新设计

`scripts/verify-slice272-design-unavailable-c12.mjs`

- `M5PKch`：真实Schema矛盾RED，`comparisonDesignReturn`被拒绝为额外字段。
- 实施时新增nullable Schema的说明放错层，注册失败；按现有子集把说明放进对象分支，不放宽注册器。
- `Dui4qL`：夹具错误地用空对象代替产品默认操作状态，修为null后由产品构造默认状态。
- `cVoS4E/result.json`：一次有效GREEN。实际read-role执行器接受注入返回；产品cycle一次性交回；冷调度不重复；作者显式重设计可接替；在途操作仍阻止新写。

只有1条注入回复、0真实Provider、0Native、0生产写。注入不是模型选择，不是实际测量。

### 网页产品消费者

`scripts/verify-slice272-design-return-product-c12.mjs`

- 原产品早期入口仅在 `comparisonPurposeReady` 时允许作者决策，已扩为也接受明确designReturn。
- 首两次 `FoQQBq`、`yQODWf` 夹具错误沿用了旧Teacher的Plan绑定，返回被正确视为过期；因此不能把它们包装成纯消费者缺陷的有效红绿对照。
- 修为与产品设计构造器一致的当前事实绑定、不绑定Plan；增加前置断言确认返回确已识别。`M5w19Y/result.json`有效GREEN：真实journey/start/nextStage提前排入唯一战略决策，而非另起普通Teach；模拟Run不执行模型或Native。
- 同门检查“无有效比较点”、混合操作、空原因／来源和伪造批准标志。没有重复已通过的上一门。

## 真实步骤（完整脱敏请求／公开回复）

目录：`build/slice272-decision-test-proof-c12-YwajZ1`。

| 步骤 | 请求与返回 | 实际含义 |
|---|---|---|
| 1 | `request-1.json` / `reply-1.json` | 读取Marauder、Raptor、Zergling能力和原始工具合同；没有实验执行 |
| 2 | `request-2.json` / `reply-2.json` | 返回capability_gap：现有单攻击估计不能回答减速对冲锋／IMPACT的影响；拒绝换成无关伤害比较 |
| 来源交接 | 第3请求的 `evidence_delivery_handoff` | 原返回引用791/792未读原件，正常补读并等待作者确认，不改写模型结论，不是语法纠错 |
| 3 | `request-3.json` / `reply-3.json` | 确认结构化缺口与原选择；最终结果 `150e58f51cd0e9c6543daa9d9a60ea92da44b4194a8636b7edcb5360398389ff` |

公开问题：针对敌方冲锋，比较Goliath站位＋Medic减伤与Marauder的Concussive Shells反应。作者没有把任一方案说成已优；其设计仍有混合组合及具体场景待定，不是可执行实验。

原件核对：Marauder源卡确有1CP反应，当敌方声明冲锋友军且满足8寸条件时施加Speed(2)减益；Raptor/Zergling源卡确有成功冲锋后IMPACT，并有2D6取高的Metabolic Boost。冻结工具 `compare_observations` 的可投影指标目前只有单次攻击期望伤害、模型损失和Supply；不能由它推出冲锋成功率。

**边界：不是“规则器没有冲锋”。**`official-selected-roster-melee-action-runtime-v1.mjs` 已有原生冲锋声明、Speed／修正、骰子合同；`native_action` 及保存场景比较也存在。缺的是Teach可选择并引用的精确终点／比较投影。后续应复用实际Native动作与状态，不手写另一套Rules；固定骰子场景结论不能冒充概率。概率若需要，须覆盖明确概率模型与结果分支，有限队形搜索未找到不能当成不可达。

## 用量与停点

- 新PID65535于09:28:46Z正常退出，3条回复均保存；无后台证明请求在跑。
- 新用量156,857 units，按冻结价估算USD0.025491744；服务商账单优先。
- 两证明目录累计17条已知回复854,307 units，估算USD0.171921684，另保留原HKuUk3第15条未知费用。不是全项目历史总账。
- 这是明确记账的一次修复后追加第4版，不是清零重开；原HKuUk3 workflow及原B源文件结束时逐字节核对未变。
- 当前真实证据到设计返回为止；战略作者消费与重设计的完整实测仍待。工程注入不替代这段实际调用。

## 下一步

1. 补最小、同Native来源的条件冲锋结果测量／比较接口，覆盖实际关心的反应与收益时机；具体场景仍由模型选择，不用预制胜者。
2. 将真实返回交战略作者，完成必要工具选择／重设计与独立前审，再执行有区分力的有限实验、采纳或有依据保留、受影响复审。
3. 完成A固定表和B联合表Plan正式生成，补六能力/P6最终中文报告，之后才启动已约定对局。

`harnessLoopUsed=true`；targetGames=StarCraft；promptPackRoutes=local_comparison_design；harnessToolsCalled=真实只读证据；uiTraceEvidence=无，网页消费者仅注入；agentDecisionEvidence=三条原始公开回复；memoryTraceEvidence=无晋级；trainingTraceCandidates=无；trainingTruth=false。回交不授予Rules、策略或最终准出权，这是本轮两项Project D技能约束对实现的影响。
