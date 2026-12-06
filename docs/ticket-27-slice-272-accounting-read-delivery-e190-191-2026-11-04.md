# E190 / E191：金额提取与分块读取交接

Ticket 27 / Slice 272；正式3/7，T27 5/6，T23 33/36；剩余272/248/249/250；未启动对局。K3按用户要求暂停，两原进程exit0。

## E190 已完成

C原句“2000/2000, 0 unspent”同时表达目标、已花和未花，提取器第一次回复正确，Host旧单标签判断错误地把所有数都解释成未花金额；通用审核纠错又要求它输出本角色不负责的判断。

修正复合金额口径，专用提取只使用本角色纠错合同。产品可从同来源、同身份的原付费回复重新核对；仍由Native Builder比较事实，不让模型批准金额。

证据：build/slice272-inventory-accounting-red-e190-jEAta4；build/slice272-inventory-accounting-e190-mzxRBD/result.json，4/4，0Provider/Native。C实际E190续行已自动复用第一次正确回复，component_choices:check:1=evidence_ready，calls仍3，未重买请求。最终Plan尚未准出。

## E191 已完成

D原DS49请求的完整父对象已以156子片送达，但读取进度只认祖先路径，旧反馈持续声称evidence2792/actionSpace未读。复用E174的实际值完整覆盖判定，统一到进度和新请求反馈；只解决传输诊断，不批准模型对场景的解释。

首次产品门暴露参数接错：用了已分片送达记录作为原件基准。已改用真正fetched原件作为形状/值基准，是否送达仍核对实际请求正文。

证据：build/slice272-read-progress-red-e191-QyZjlQ；build/slice272-read-progress-e191-ZBxU4m/result.json，3/3，0Provider/Native。局部通过后未重跑；只续产品请求与冷恢复两项。缺实际正文仍拒绝，不把fetch当delivery。D原r31已以现有Product CLI接管并续行，PID82417，日志e191-live.log；不新建军表，不启动K3。

## 后续

C下一缺口是E192：显式交回的retain已保存，但旧purpose存在导致调度不消费它。先做独立审核和收尾完整工程门，再恢复C。历史失败、未知费用、计数与原件均保留。
