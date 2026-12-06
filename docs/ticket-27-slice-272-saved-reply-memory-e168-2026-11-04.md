# E168：替代候选回复消费阶段内存中断

归属 T27/S272 P2/P5。E167 原生失败事实交接已3/3通过，不重跑。此处是新流程实际阻塞，不是模型重新生成任务。

## 已发生的事实

- 磁盘外部恢复至约349 MiB后，仅恢复K3一路，避免两路同时保存约128 MiB的工作流。没有删除任何原件；7份测试副本压缩/还原SHA256已通过，移除原副本仍待用户确认。
- K3 turn39实际返回`submit_work_orders`，公开理由保留当前臂已测值，提出先创建替代候选上下文，再求解第五队Marine与Stalker的同条件静态编队。是尚待编译/审计的提案，不是已生成替代场景、策略胜出或最终Plan。
- 本次317262输入＋6314输出＝323576 units，延迟111079ms；格式Schema通过。原请求`6b05e650…`、原回复`76f99557…`已存，outputHash=`620cf6a8…`。不重买。
- PID1336随后SIGABRT；日志明确`JavaScript heap out of memory`，堆栈位于JSON.stringify。checkpoint仍可完整解析，pending=null/calls=4，原回复已落盘。
- 使用既有E26产品冷恢复机制、6GiB进程容量、无推理Adapter，仅消费保存回复。PID10831正确选择原回复，之后仍在JSON.stringify阶段OOM；0新增Provider、0Native查询。不能把增容当作修复或继续提高容量盲试。
- 原D r31、旧B、A–C不动。D正式产物未接受，3/7；T27 5/6、T23 33/36，余272/248/249/250，新局0/12。

## 证据

- `build/e167-kimi-oom-observation.json`：两次真实退出及最后完整断点。
- `build/e167-kimi-single-lane-recovery.log`：真实返回后的第一次OOM。
- `build/e167-kimi-paid-reply-recovery.log`：零模型恢复的第二次OOM。
- `build/e167-kimi-paid-reply-recovery.json`：最后保存到coldRecoverySelectedSavedReply=true；status=initializing是进程中断前的旧状态，不代表仍在运行。
- `build/e167-usage-ledger.json`：仅E158隔离对照，按真实回执去重；DS 4789124 units，K3 4712710 units。原未知费用保留，无计费凭据不伪造金额。

## 下一步诊断边界

已查看保存器：prepareCheckpoint先JSON.stringify完整状态，再将持有该字符串的写任务排队。Core检查点调用均await；目前没有证据认定存在未等待的连续排队。必须进一步定位实际调用栈、队列并发、对象放大与存活副本，不能凭OOM栈直接归罪某个模块。

待区分三个来源：持有多个状态/请求副本造成峰值；回复解释生成过大的派生对象；写队列并发保留多个完整checkpoint。只做针对这份已保存回复的有界工程诊断，不再调用模型、不执行候选Native实验、不重跑E167。

修复后应沿同Product消费原回复，证明calls/receipt/draft不变且没有模型重买，并确认方法实际编译结果或明确的局部参数反馈。第二次中断后的恢复资格须由既有产品接口核对，不手改running、计数或回执凑通过。

## 来源定位与修复合同

只读诊断 `build/e168-read-only-diagnosis.jsonl` 实际消费原付费回复，在同一微任务批次触发四次 `control.readEvidence`。路径为 read-role 的来源补读 `Promise.all`（原2898行）。这些不是纯文件读取：Core 每次记录已读事件并准备完整128,219,751字节检查点，写盘串行却提前并行持有完整字符串。模型格式有效，与该内存故障无关。

Producer 为角色显式选择的证据编号/精确指针；Consumer 是 Core 的持久读取授权及角色来源确认。三个批量入口统一通过 `readEvidenceBatch` 逐条等待持久化。读取顺序、原件、错误、待作者确认状态保持；没有缩短模型输入、删除历史或更改实验语义。单一批次不再积压多个完整检查点。其他运行时内存开销仍须产品验证，不能据局部峰值宣称总内存问题全部解决。

第二个缺口是一次本地回复恢复再次中断后，旧 E26 按回复编号永久拒绝恢复。现在只允许当前 dispatch 尚无结果、确有上次 revalidation、原 request/reply/receipt/scope 身份一致且当前 dispatch 未恢复过的本地重入。保留历史和调用次数，不重新调用 Provider，不接受已提交结果、错请求或同 dispatch 重复恢复。

`build/e168-backpressure-red.json` 已实际复现并发峰值4和恢复返回null；修后 `build/e168-backpressure-green.json` 两项一次通过：同四条来源/顺序，峰值1；精确未消费回复可恢复，三个负例拒绝。均零模型/Native。此项使用明确标注的注入读取边界，尚不代替真实产品读取和冷恢复。下一门为 `debug-slice272-saved-reply-product-e168.mjs` 的同Product隔离单步，使用真实来源，保持原E158断点原样。

## 同产品验收：环境停点

`build/slice272-saved-reply-product-e168-5OuWNN/result.json`：PID28571已exit1，首次打开Product保存恢复检查点时ENOSPC，尚未完成任一产品验收项；不是内存修复已验收，也不是模型失败。0 Provider/Native；当次采样峰值1142.6MiB仅覆盖初始化，不能作为回复处理的性能结果。原E158未改，隔离副本和失败报告保留。

脚本已增加从这一现存副本继续的参数，保留失败尝试，拒绝重跑任何已通过项；预留检查点之外256MiB给进程/系统。只读诊断、定点RED/GREEN不重复执行。待释放磁盘后仅续该尚未通过的产品门。7份旧已过测试状态无损压缩已验证，移除原副本的本次确认待用户回答，未删除。

### 本次 diff 范围

- 生产仅 `packages/roster-strategist/roster-workflow-read-role-v1.mjs`：三个批量证据读取共用逐条持久化；严谨恢复再次中断的本地付费回复处理。
- 三个只针对已发生故障的脚本：只读定位、定点RED/GREEN、同Product读取/冷恢复门。不扩大全量测试。
- 本报告、CURRENT_WORK、根TASKS同步。未调用模型、未执行Native、未重跑E167、未删除文件或提交Git。

## 2026-11-04 获准清理后：工程验收完成

用户明确批准后，已删除清单7份旧测试workflow原副本，释放850.78MiB；全部已校验压缩件与还原清单保留。除此之外没有删除文件。清单状态见 `build/e167-verified-compression-TNjOy8/manifest.json`。

同一5OuWNN产品门最终3/3通过，保留两次旧失败：首次ENOSPC；第二次已真实完成回复消费，但夹具误要求恰好4个读取。完整产品的当前工具合同按字段交付，实际为31项（两单位原文及工具合同字段），而最小诊断使用旧整块合同。修正夹具为核对真实来源、指针、读取状态和返回数量；仅从已保存b3da09ff结果继续检查及冷恢复，没有重放31项读取或首次恢复门。

实际证据：并发检查点峰值1，采样堆峰值2271.45MiB；旧6GiB仍OOM，本次越过原点并保存。calls仍4，原76f99557回复不变，0Provider、0Native、原E158字节未变；草案仍r31。31项读取全部真实返回，来源补读结果为needs_model_choice，待模型确认，不自动批准提案或实验。

验收包括：精确付费回复恢复；实际读取/保留调用和草案；冷恢复结果、读取和计数一致。`build/e168-current.json`指向通过报告；双Provider manifest只更新read-role源hash并新增E168门，旧manifest保留。

正式隔离K3恢复PID3724正在经原 `recover-slice272-saved-reply-e167.mjs` 消费同一原答，禁止新增Provider/Native；见 `build/e168-kimi-paid-reply-recovery.log` 和原恢复report。旧恢复报告另存e168-kimi-recovery-before-source-fix.json，不覆盖旧OOM证据。此步骤不是再跑已通过测试，是把已验证修复用于原隔离运行。

**剩余边界**：最终候选上下文/编队/替代火力和策略取舍尚未完成。逐字段保存全工作流仍有I/O成本，列为后续性能项，不为此扩大本项验收或重跑成功首臂。正式产物仍3/7，T27 5/6、T23 33/36，相关余4片，新局0/12。
