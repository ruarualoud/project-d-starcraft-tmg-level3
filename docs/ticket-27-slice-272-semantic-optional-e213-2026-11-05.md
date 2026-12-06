# T27/S272 E213：可选参数及增量编辑恢复

属于 P2/P3/P5。P0–P6 仍 3/7，T27 5/6，T23 33/36；剩余 Slice 272/248/249/250，新局 0/12。此次工程通过不等于最终 Plan 准出。

## 已复现的问题与责任

原 C/DS r26 的 f929ee07… 回复已给出明确 saved-scene-2 和完整语义参数，只省略了源合同中可选的 preferredAnchor。Provider Schema 将这些可选项表现为必填 nullable；Host 对旧 argumentsJson 做空占位补齐，却没有对直接 parameters 做同一处理，错误拒绝 12 个占位字段。这是共享映射覆盖遗漏，不是缺失战略决策。

后续 ea62556b… 回复另缺结构化 sceneSource。该选择不能由工程从理由猜测；应保留其它内容，只询问缺失场景。原局部 repair_steps 只覆盖首次工作单，没有覆盖增量 patch，导致编辑纠错仍要求大段重写。

## 运行源码与消费端

| 文件（packages/roster-strategist） | 修改 |
|---|---|
| roster-host-step-kind-v1.mjs | 直接 parameters 与旧包装共用源可选占位处理；仍要求唯一完整匹配，必要值、冲突及未知字段不补造 |
| roster-decision-envelope-v1.mjs | 保存回复恢复识别该无损映射，继续经过完整解码；缺场景的旧答不能据此批准 |
| roster-operation-step-repair-v1.mjs | 局部修复覆盖首次工作单及增量 patch；Host 保留未修改交易，只向模型交缺失语义；沿用一次有界恢复而不清计数 |
| roster-work-order-edit-command-v1.mjs | 编辑入口接同一局部请求准备、回复投影与原编译器 |

验证脚本：scripts/debug-slice272-semantic-optional-e213.mjs。

## 工程证据及边界

证据目录：build/slice272-semantic-optional-e213-uxYpSc。

- red.json：真实原答复现 12 项可选字段误拦。
- green.json：4 项通过。直接参数和拒绝场景；增量局部修复及有界恢复；正式 Journey 自动恢复并消费局部答；实际后继工具输入及冷恢复。
- 0 真实 Provider、0 Native 执行、1 明确标记的离线回复。验证的是联合时序工具收到准确输入，不是联合到达结论。
- 原 C 工作流字节、旧四次调用、失败和费用保留，未编辑生产断点。未重跑已通过前缀。
- 首次产品验证误从内部 Run 期待外层 Journey 的自动恢复，失败记录仍在 green.json.previousFailures。修正的是测试夹具入口，不算新产品修复；仅续未过的产品消费和冷恢复两项。

## 当前状态与下一步

2026-11-05 本次直接核对四个原 child 句柄：66571–66574 均 exitCode=0。build/e213-safe-drain.json 是停止请求记录，不是持续运行证明。本次未重新启动模型。

D/K3 r32 的来源审核已返回，但 Journey 为 blocked；原 comparison purpose 工作被标记 superseded，后续比较流程没有自动继续。已确认状态冲突，尚须追溯依赖新鲜度与合法保留边界，不能简单改状态、忽略旧审核或重新付费试错。其余原件、费用与实验结果保留。

下一步只处理该实际调度缺口，沿正式产品验证后继输入与冷恢复，再逐支核对恢复依据。原 B r23/event12227、A2/B2 和对局不动。

## 执行经验

此次延误来自已存在规范没有落实到所有消费分支：旧包装与新参数、首次与编辑、内部 Run 与外层 Journey 被错误视为等价。已通过证据必须精确对应实际入口；夹具失败、源码修复、真实产出分别记录。重复格式修复没有证明战略收益，不能据修复数或调用数宣称进度。
