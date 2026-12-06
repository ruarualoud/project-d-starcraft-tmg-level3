# E13：调查能力说明不能丢失证明范围

归属 T27/S272 P2/P3/P5；不是新增 Slice。施工状态：定点工程门通过，原 D 有界续行已启动，真实语义待观察。

## 具体缺陷与设计

D 原 SHfF8N r23 的付费请求 `091748ff…` 只交付了 `arrival_round / conditional_witness / bounded_rounds`，没有该操作已有的 `proofScope`。回复 `14b04895…` 因而仍拟用单单位查询证明四队 Marine 在两个点的整体安排。模型此前也见过部分单单位描述，所以漏传不是已证明的唯一原因，不能宣称补说明即可保证策略收敛。

唯一数据流：现有工具证明范围 `rosterToolProofScopeV1` → `rosterInvestigationCapabilityContractV1` 每个已注册 offer → 产品 read-role 的作者请求。地图 offer 原本已有该字段，其余 offer 应走同一投影；不复制另一套范围定义。只读原文没有 Native 计算范围，单独保持 source_fact。

消费者仍由作者选择调查或有据修订 Plan，方法角色参数化，Native 执行与独立来源/覆盖审核保持。Host 不从中文问题猜人数，不静默缩成单单位、不补 candidateQuery、不批准未执行调查。机器匹配仍仅检查观察/证明类型/时间域；本改动不是新语义判定器。

单单位工具移动该单位的全部模型，而非只移动队长；其到达判据是 Native 将该单位列入目标点 contestingUnits。返回的 sideControls 是另一个条件结果。它不证明全军时序、持续控制、实得 VP 或全局最早到达。四队的联合证明依然不能冒充这项能力。

## 验证与恢复边界

复用 D 原请求/工作状态；先复现 offer 丢范围，再在隔离 Product Run 的同一 resumeRoleCorrection → advance 构造实际请求，于 Provider 前暂停。核对原稿/失败/费用保留、冷打开不派发，原生产文件逐字节不变。E12 字段归位门已过，不重跑。

若门通过，只允许原 D 作者一次有界纠错，继续当前产品链路。该回复仍需现有参数/事实/范围审查；不能把补字段或收到请求记为策略有效。B 已发布不恢复；C 三轮比较停点不自动加轮。清理授权已用完，不再删除或压缩。

## 本次结果

- 真实缺陷 RED：`build/slice272-proof-scope-e13-qhPFPc/result.json`。首次 `xLn1vZ` 是夹具误取 laboratory 子描述，非生产缺陷。
- 源投影修复后，`dbmguE` 已通过全部 offer 同源范围检查，但夹具将少量注入端口与完整历史清单比较而失败。只修该夹具，依据已授权的明确修复后一次追加，`BMGJMR` 退出0：同产品恢复请求真正送达单单位证明边界；Provider 前暂停；冷重建/原稿/旧调用保持。0 Provider、0 Native、0 生产写；两次夹具失败如实保留，已过 E12 不重跑。
- 原 D 经 `product.openDecisionWorkflow → run.resumeRoleCorrection` 保存事件4659，r23草案不变、原10条读取保留、旧失败进入 history。读取工具返回等待超时后先核磁盘事件，确认操作已完成，没有重复执行恢复。
- 原客户端 PID10103，日志 `build/slice272-product-generation-v645-SHfF8N/runtime-e13-author-resume-1793299223372.log`。没有重建军表、Plan或房间；后续先核进程/事件，不重复启动。

### 证明边界

本次只证明源说明没有丢失；没有新增机械人数判定，也没有证明模型已经改正四队联合实验。必要事实缺口、卡牌取舍、正式D准出与策略优越性仍各自待验。harnessLoopUsed=true；路由 harness_optimizer/fact_probe；无 UI、真实对局记忆或训练真值更新。

## 真实一次恢复结果：不再误派实验，仍未收口

PID10103已正常退出，D保留r23/e4667、needs_repair；无pending。请求`cf8f2fb082b718cf3ebf654f86323397e61bb60a394219ab1b2b310b022d2e36`、回复`d2813e08d21fa374c1057d6936059c5814fa59b425bfae8e36a4a0804db5d50d`。

1. 真实作者正确引用新proofScope：357/1336只证明Marine1的单单位路径，不能升级为四队/同时控两点；本次没有再申请相同错误调查。说明送达已改变该局部选择，不等于整稿策略改善。
2. 字段问题已消失，providerSchemaValid=true。新的唯一拒绝是`strategy_required_work_has_no_next_step`：仍把问题1标necessary_fact，却retain、nextInvestigation=null、workflowBlocker=null、mutation=null。条件前提不自动关闭必要未解；系统没有接受该计划。
3. 卡牌理由仍称“矿用完所以追加卡必挤掉得分单位”。本次实际请求已完整交付90余气、Dropship40/Factory35气和slotCapacityGranted，且标注需要独立candidate_audit；因此不能再报为这组预算字段漏传，也不能仅凭菜单直接批准可追加。模型未展示实际候选审计来支持其拒绝购买的依据。
4. 本次唯一新增真实调用：deepseek-flash，input93858/output1175/total95033 units，cacheHit50688/cacheMiss43170，Provider8463ms。账保留，未重置；不是完整工作流耗时。

有界追加已用完，不再原样恢复付费循环。下一先离线核对“必要事实/条件计划/能力缺口”的职责与当前Plan声明：是真实方法缺口还是过宽审核义务；若需改合同，依旧工程单步后才有资格再调用。卡牌声明也须由作者/独立事实审查处理，Host不手改选择或用关键词强迫花气。C的三轮比较亦保持停点。
