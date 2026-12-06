# Ticket 27 / Slice 272 P6 暂停工作流逐步报告

正式报告原先必须先读到验收文件。用当前 R1-DS 产品停止点复现时，导出在读取验收文件的第一步退出，因而无法审查实际保存的首轮请求和工具原件。

同一导出器现支持显式 `--checkpoint`。它读取持久化暂停旅程，确认当前存档未验收、草稿修订一致、没有正在运行或待定的工作单。正式导出仍要求该工作流的同一草稿已经验收。只有暂停和恢复事件、原请求及当时记录一致，且两处派发记录没有对应迹象时，报告才显示“尚未发送”。派发状态有迹象而回复无法配对时，保留未知用量。

| 产品工作流 | 当前草稿 | 浏览器读出的首轮 Prompt 字符数 | 已核对工具原件 | 当前阶段 |
|---|---:|---:|---:|---|
| [R1-DS](../build/slice272-p6-checkpoint-report-MIz8vH/R1-DS/index.html) | r0 | 266,731 | 2 | 已准备，尚未发送 |
| [R1-known-enemy](../build/slice272-p6-checkpoint-report-MIz8vH/R1-known-enemy/index.html) | r0 | 371,444 | 2 | 已准备，尚未发送 |
| [R1-other-opponent](../build/slice272-p6-checkpoint-report-MIz8vH/R1-other-opponent/index.html) | r0 | 266,274 | 2 | 已准备，尚未发送 |
| [R1-other-map](../build/slice272-p6-checkpoint-report-MIz8vH/R1-other-map/index.html) | r0 | 266,901 | 2 | 已准备，尚未发送 |

四份报告均在离线 Chromium 打开。逐份核对完整编码输入与原件相等，回复页显示外发前停点，工具页可打开登记结果。浏览器夹具最初引用了不存在的工具列表选择器，改为页面实际选择器后完成核对。隔离账本增加派发迹象后，报告保留一条未配对请求及未知用量。未准出的 r0 不能生成正式报告。用历史已验收 r8 重新导出，77 份请求及回复、26 份工具原件和源文件摘要均一致。

四份当前工作流仍停在空军表的首轮作者请求。本批没有模型回复、正式军表、Plan 或实际对局。完整中文运行报告还需纳入正式运行的新证据，从真实的每次查询、修订与审核一直追踪到验收产物。

[浏览器、来源和准出证据](../build/slice272-p6-checkpoint-report-MIz8vH/verification.json)
