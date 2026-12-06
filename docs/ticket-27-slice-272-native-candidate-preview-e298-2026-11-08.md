# E298：提交前原生候选预览

T27/S272 P1/P4/P5。实现候选，未验收前不调用真实模型。

真实失败：空表r10→r11，作者命令删240矿Marine、加190矿Marauder，公开理由写净增190；Native正确提交1580→1530。原始模型命令与Host执行一致。缺的是提交前真实候选差异交付，不是规则器算错。red-result.json引用原答/Native回执，不重跑旧生产。

合同：所有正式Agent军表写入共用Run.applyDecision。未选已读审计候选的直接军表变更，先用既有applyRosterWorkflowDraftV1纯计算得到Native审核，再record_draft_outcome(candidate_preview_required)，原表与Plan不变。Host发布真实Builder候选，并交给同一策略作者确认或重改；无新角色/模型Schema/强制涨分策略。固定表及Plan-only不加此步；原已读分支/候选选择沿现有读正文确认与Native重审。

字段所有权：Native提供前后成本/合法性；Host计算净差和added/updated/removed并持久保存；模型选择候选和Plan意图。选回同一已交付预览或现有精确候选接口后按原提交端口执行。新候选必须有新预览，失效draft不能沿用旧预览。历史费用/结果不改。

消费链：Run.applyDecision（正常/修订/恢复统一）→保存真实preview outcome→synchronize发布候选及enqueue原角色→现有read-role/construction-command→既有Native/提交→后继Teach。第一次中断在保存后发布前，可冷恢复按固定ID发布和接线一次。原生产/旧B不动。

工程门：隔离保存的真实r10前态和已完成作者命令，正式Product应先派预览，当前预算仍1580；读取确认后允许明知净减50的1530候选一次提交；实际后继与冷恢复可见，未准出。再核对新候选、旧draft及固定/Plan-only条件不绕过原事实边界。使用现有Provider注入，不制造Native回执，不调用真实模型。仅此受影响门一次。

工程实际结果：preview-result.json证明原作者命令经Native预览1530、净差-50，未写入原稿，并自动进入作者。confirmation-result.json证明实际读取→明确接受降低预算→提交一次→真实Teach后继→冷恢复。两门均首次通过，0真实模型；Schema不改、原生产r11字节未动。原工具读取/候选选择的已有验证不重跑。

Medium待观察：连续提出不同预览时question.originalTask会多套一层；不会改变事实或权限，若真实发生应扁平保留原任务，避免输入增长。此项不阻塞当前准入，不称全链无缺陷。

## 2026-11-07T17:35:34.812Z 真实后继证据

同一原空表已连续两次读取Native预览并提交：r11→r12为1530→1560（净增30），r12→r13为1560→1640（净增80）。实际结果均为draft_committed，未清历史、未手填军表、未重建流程。公开理由采用正确的预览成本并保留2000矿尚未完成的缺项；real-preview-progress.json保存原请求对应结果引用、预览与提交。普通Teach实际允许无新提案，不再为每次加升级强制重复原比较。

这只证明提交前成本反馈已在真实生产消费；尚不证明最终2000矿收敛、整体策略优越或无人干预稳定。原固定表仍在旧进程的有限Native查询，不能算E298准入证据。预算候选代码在混合生成后再次按槽位溢出与目标差额排序，实际返回nextPage与有限范围；不能由生成器的中间排序或第一24条没满分认定工具找不到合法完整军表。
