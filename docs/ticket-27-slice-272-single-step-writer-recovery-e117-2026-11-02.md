# E117 单步控制器的同产品只读恢复

归属 T27/S272 P3/P5；E109 实际查询停点，不新建任务分母。

## 具体失效
D r26/event9829 的2000状态/60动作联合查询进程33827消失，没有结果回执。pending仍保存原请求b1a6c3e0。中断原因未证，不能写成网络或内存故障。原生搜索未保存内部frontier，因此只能重新计算同一只读查询，不能声称逐步续算。

## 最小接口
复用 decisionJourney 已有 claim/release 单写锁。增加仅服务端的 withWorkflowWriter(id, callback)，在持锁期间才向回调交 ownership；结束或异常释放，清除该实例可能过期的Run缓存。单步CLI把原open/命令循环放入同一租约，显式recover-reads调用已有Run.recoverInterruptedQueries。不开启自动start，不生成新模型请求，不改查询参数、Plan或计数。

Producer：已确认退出的查询进程与原持久pending。Consumer：产品租约→原Run恢复→原执行器同源同参检查。无真实锁拒绝；已有活写者拒绝；冷恢复仍保留原pending及失败历史；已排队不重复发放。查询完成前不批准任何可达/控点结论。

## 定点验收
先复现当前控制器没有产品锁入口，再验证真实Journey文件锁＋实际WorkspaceRun恢复：拒绝活锁、排队不派发、请求/原计数/Plan保留、冷恢复幂等、异常释放。使用原D只读材料构建内存断点；仅保留dispatch事件以隔离锁/排队边界，不重放历史Native。零Provider、零Native、原D逐字节不变。既有C12同参执行器与拒绝条件、E115/E116原生守卫已过门不重跑。

待实施、待定点验证。

## 实际修复与定点证据
- 两处修改：decision-product-journey新增复用原claim/release的服务端withWorkflowWriter；原C/D单步控制器把整个打开/命令生命周期置于同一锁内，新增显式recover-reads命令。无HTTP新路由、无新模型角色、无新的规则运行时。回调结束ownership立即失效，Run缓存失效以免后续读到旧状态。
- RED：build/slice272-single-step-writer-e117-gxGBD3/result.json，准确缺少产品锁入口。
- 唯一GREEN：build/slice272-single-step-writer-e117-gDEgjY/result.json，4项通过：真实文件锁拒绝两个活写者；实际WorkspaceRun原D只读查询恢复保留pending/attempt/draft；冷恢复一次性及失效租约；异常释放与后续重新持锁。0 Provider/Native/原D写。已过不重跑。
- 这只证明恢复排队与单写边界，不证明未保存的搜索进度可续算，也不证明D控点命题。下一只恢复原D同一查询，原模型回复不重买。

## 原D采用
2026-11-02T14:47:54Z，43713同原D在真实Journey租约内冷恢复，原pending变为DISPATCH_OUTCOME_UNKNOWN。14:48:15Z显式recover-reads仅排当前具名联合查询（0 Provider/Native），14:48:33Z只派发一次同请求。控制器为--no-model，已加载E116/E117，不可能借此重发Flash；当前等待Native回执，原草案r26不变。日后若再次中断，本次once许可保留，不能清计数重复恢复。日志build/e117-d-recovery-live.log。

只读复查确认搜索子实验室已有有限scene缓存与相等不可变子树共享，本轮未据内存猜测再改算法。

## 本轮等待核验
14:56Z再次确认43713仍存活并消耗CPU，累计约9分钟；未出现查询终态或新的Provider请求。1秒只读采样保存在build/e117-live-query-sample.txt，观察到序列化/哈希/GC活动，不能据局部采样推断全程占比或确定完成时间。属于verified wait，不是终止/新恢复理由；保持原同次请求运行。
