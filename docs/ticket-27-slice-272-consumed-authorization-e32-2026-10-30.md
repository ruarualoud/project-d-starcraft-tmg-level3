# E32：已消费授权与新明确授权

T27/S272 P5。用户已允许C在E30/E31工程修复后追加一次作者修订与复审，保留四审、费用，不强制改表、不启动对局。

## 合同与最小修改

旧实现把同Plan上所有非superseded授权都看成活跃，虽然其唯一一次审核已经结束。改共享`authorizeRosterComparisonContinuationV1`：由同cycle、同授权、同作者、同Plan/revision、同审核窗口及下一attempt的已完成审核证明旧授权已消费。没有这条来源记录的授权继续阻止叠加。只有新的显式产品恢复调用能申请下一次；随后仍核对指定当前拒绝审核，原四审和旧作者原样保留，不清计数、不自动续额。

## 同产品工程验证

- PPj2Ff RED：实际Product Journey以新授权恢复C，错误返回`ROSTER_COMPARISON_VALUE_ALREADY_AUTHORIZED`，0Provider/Native/原生产写。
- ZNEPVj：新授权、旧四审逐值保留、窗口5/5、同授权幂等、错源和活跃授权叠加拒绝均通过。尾段负例替换了内存状态却仍用已缓存Run，夹具未观察到注入，失败保留。
- zoGQKO GREEN尾段：仅重建隔离setup并复用前段已过证据；新Product实例观察无消费凭据负例并拒绝。实际作者请求携r15全文、第四审意见及previousAttemptCount4；冷读取不再派发、不改稿。0Provider/Native/原生产写，未重跑旧已过门。REPL等待超时但子进程已保存passed结果，未重新执行命令。

测试`debug-slice272-consumed-authorization-e32.mjs`仅复现上述真实bug，保存新检查点。源修复只有一个产品文件，不改变审核判据或策略输出。

## 真实运行

已通过原Product Journey启动新授权`user-authorized-C-post-E30-E32-once-20261030`。控制器PID65092，日志`build/slice272-product-generation-v645-4NftZx/runtime-e32-author-review-1793337825499.log`。每次公开回复／工具边界暂停调度以观察，原工作流与费用连续；不得自动进入普通最终审核或对局。实际结论待记录。
