# T23/S249：SkillOpt 无损恢复与 DS 视觉核对

2026-11-11；仍属 Ticket23 的 S248/S249，33/36，剩 S248/S249/S250。工程通过、模型产物、策略收益分别计。

## 本次修复

1. 原 analyst 的 938186 字符被装入有 65536 字符上限的 userMessage，发送前拒绝、0 charged。长材料改到 skillopt-original-user 节点，原 system/user 文本完全保留，短消息与短请求不改变。
2. 原 recover 对保存的失败回复直接 normalize，不能恢复。本地旧 v1 长消息＋准确合同拒绝＋0 charged 才可迁移一次 v2；网络未知/v2失败不借此重发，原操作和费用进入 history。
3. 真实恢复分析11.05秒返回317007 input/534 output。回复缺最外层右括号，已有无歧义 JSON 归位能恢复，但原适配器把 skillopt 包装原文给 Trainer，导致 patch 隐藏、错误 skip。这不是没有修改建议。Host 现归位后解包，不修改模型选择或原始回复。
4. 同产品 step 对最后一个尚未进入评价的 SkillOpt 方法支持原付费回复重消费：持久恢复日志保留旧 RPC/complete；父级保存旧候选/阶段并退回该方法。只重算消费，保留两段57/63 Native。若已有依赖后继外部调用则拒绝静默回退。下一次产品冷恢复用同一日志，Web/CLI同入口，不建新研究。

代码：postgame-skillopt-provider-port-v1.mjs、postgame-skillopt-original-runtime-v1.mjs、postgame-learning-methods-v1.mjs、postgame-learning-product-v1.mjs。注入辅助脚本补齐实际 Worker 的 typed 失败协议；这属于夹具修正，不计产品修复。

## 验证与限制

证据目录：build/ticket-23-slice-249-skillopt-wire-recovery-20261111。

- red.json：实际长请求、发送前拒绝，0网络/0费用。
- green.json：原 Trainer 复用前缀→迁移→实际网关封装→保存后中断→冷消费→编辑后 rollout 入口；7条通过，1注入/0真实模型/0Native。单patch原算法直接进入编辑，无单独merge模型调用。
- reply-red.json：本次真实已付费原答的外层包装导致patch被隐藏。
- saved-reply-product/result.json：产品step→纠正RPC/撤回错误skip→冷恢复→原Trainer→新候选Native入口，5项通过；截在新Native前，0真实模型/0Native。不是仅调用内部helper。
- 首项夹具两次失败：字符串转义错误、注入器把typed传输拒绝错当IPC错误。已修正，失败原件保留；绿门一次通过。未重跑过去已过门。

真实恢复沿原 three-goals-RS-20261111-v1；同一付费分析被重消费，未重购。原分析实际提出1条追加，包含证据引用、保护占点与目标缺失时推进等内容。它还包含过强措辞（如已占点单位保持不动、advisory不得称expected value），需要事实/条件及效果审核，不能视为已证策略提高。错误skip产物已被标记替代，未发布。

## 视觉核对

实际 Provider 配置 model=deepseek-flash，baseUrl=https://api.deepseek.com。官方2026-11-11查询显示映射DeepSeek-V4.1-Flash-1017，支持视觉；Pro不支持。来源：[Vision](https://api-docs.deepseek.com/guides/vision/)、[Models](https://api-docs.deepseek.com/quick_start/pricing/)。
最新成功VISTA Meta（12:08:25Z）保存4张PNG，按实际字节进入visualInputs→providerVisualContentV1→user image_url，Provider回复成功。详ds-vision-evidence.json，未存凭据/隐藏思维链。第三路是视觉+规则工具+轨迹，非纯截图；Wiki/SkillOpt以文本/轨迹为主。送图成功不证明视觉理解准确或策略因果收益。

## 恢复范围

RW与RMV原进程已退出，分别因超时/DNS失败；原驱动恢复后真实Native继续推进。Daybreak一直运行，不重复启动。RS先完成上述工程门再恢复。保留原房/研究/账/失败和原始模型回复，无清理、安装、代理、K3、提交或提醒重启。

后续：观察原SkillOpt候选评价和RW/RMV独立评价；事实/适用域审核；混合实验和四路独立效果；中文最终报告/版本选择。六步3/6工程交付，第4真实进行中；策略效果仍0/4。

13:22:47Z真实后继确认：RS同研究新候选分支已执行第1条Native（f039b92e…），PID27944仍运行；不只是进程已启动。新候选尚未验完，0路线被计为策略提升。
