# E276：原房服务异常恢复准入

T23/S248，原DS r324出现provider_upstream_failed，known r206出现provider_response_empty_content。来源egress transport将服务端5xx和空消息分别分类，鉴权/额度另有类别；共享decision-recovery-policy漏了这两个投影代码，网络监控因而也不能当作既有可恢复中断。

改动：只加入共享历史显式恢复与成功Apply后关闭集合；同次新失败仍High，旧费用/失败不抹去。既有Live/网关继续核对原request和retryApproved，不跳过结算、不重放成功动作。

准出：两份真实finding先red，加入后验证旧/新时间、显式恢复、Rules/鉴权/额度反例；复用E273既有HTTP/SQLite恢复结构，在known r206隔离原房运行实际Web driver --reconcile-only，要求房间revision和调用次数不变，0模型/Native。两类共用同一谓词，DS不重跑同一外层。证据 build/slice248-service-return-e276-qbExMS；K3在共享工程暂停边界排空，非DS额度耗尽。

原房实际续行与Apply关闭待工程门通过后观察，不能以读门代替新动作成功。

## 验收与真实恢复结果（2026-11-07）

- local-pass.json：14项直接相关准入/拒绝边界；monitor-policy-pass.json：10项原房单次恢复边界。
- outer-entry-pass.json于07:16:56Z通过：实际CLI与浏览器只读恢复known原r206的隔离副本，authority/调用数不变，0模型、0Native、0新动作；原源文件未改。未以读门宣称实际新动作成功。
- 07:20:28Z三场原房同版恢复，见E275/live-resume.json。DS在原r324再次收到provider_upstream_failed；known在原r206也收到新服务失败。这说明恢复入口已进入新请求，但服务尚未给出成功结果，不能宣布这两场已执行下一动作或关闭原High。
- K3在途请求完成原r89→r90，Marine3的finish_activation，原生回放一致并保存截图；随后共享服务暂停生效。其外层driver把主动暂停表现为COMPLETED_DRIVES_WITHOUT_PROGRESS，属于展示/停止分类待优化，不是新非法动作。下次应复用r90，不重放这一步。
- 07:29:21Z共享owner=provider-outage-7219383236287阻止后续发送，非额度耗尽。原失败、未知费用、成功动作与房间全部保留；没有再次循环重试r324/r206。
