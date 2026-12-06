# E223：来源编号与事实数量分离

Ticket27 / Slice272，C原r27收口，D已准出。

## 原因和职责

C作者原文说明军表合法并达到矿物目标，括号(2399)引用当前Builder。审核三检查/十四前提均supported，但factClaims误把2399选成mineralSpent和mineralBudget。Host只检查数字出现，错误把来源标签当数量，制造两条2399≠2000事实否决。这不是作者计划费用错误，不需要再做战略实验或让作者修改正确原句。原审核结果69d58df5…、原作者1476c3de…保持。

## 统一源修

共享roster-decision-fact-slots-v1要求数字同时匹配原生来源编号、审核实际引用，且所有出现位置均为无单位括号引用时，记录registered_source_reference_not_quantity。其含义为引用选取而非事实数量，不批准战略、不代填作者数值，不删除原答。带单位或括号外数量仍按当前Native事实比较。未注册引用不触发此分类。

## 工程证据

/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-fact-citation-e223-DCoy7q/red.json保存实际两项误拦；local.json一次GREEN：实际审核通过、四种真实数值矛盾仍拒绝，0模型。实际Product验证PID54391正在同原暂停态隔离执行：保存审核→可选比较收口→真实后继请求→冷恢复；不手写completion、不调用模型/新Native实验。旧通过门禁不重跑。

## 下一步

产品门通过后仅resume原C，不重复授权/作者/审核。C与D都准出后启动已prepare-only的A2/B2，分别固定表无旧Plan、空表联合生成。原B/K3/对局保持不动。P0–P6 3/7，T27 5/6，余272/248/249/250。

## 工程完成与生产续行

局部5情形过；Product已自动用原69d58df5…完成收口并到实际终审请求。首次脚本错误在持锁onRequest中await pause导致exit13，未触发模型；保存闭包和实际请求已形成。仅以--cold-only续剩余断言/冷读，56978 exit0，产品2/2完成，0Provider/新Native，原生产原件保持。未重放已过前缀。

原C现在plain --resume，PID58110，日志e223-live-continuation.log；不重置计数、不新买作者/旧收口审核。Dready，A2/B2待C真实终审。

## C真实准出与A2/B2启动

58110 exit0，原C r27达到ready_for_release；原军表/Plan未变，2000矿/195气、8单位/32模型/11Supply。六域和可选比较收口；未来联合到达、计分和火力未测仍标条件，不当成功实验。live-C-result.json记录新增24次调用、2,267,348 units、Provider累计224.514秒；包含分域首次/来源确认、一次库存JSON纠错和连续性局部修订，非24次重写Plan。库存格式和混合读写均由原流程纠正，无手工注入模型答案。

Medium跟踪：Teach完成后连续性范围从13条收敛为10条，引发一次后继复审；结果已完成，不阻塞工作。后续评估能否只验证变化项，不能直接复用不匹配范围或把意见当事实。

A2/B2已在同Product新空工作流开始真实生成，PID74864/74865；A2固定9单位且无Plan，B2零单位且无Plan。已实际返回初始策略角色，仍非最终产物。manifest保存3共享修复文件SHA256，原B/K3/对局不动。
