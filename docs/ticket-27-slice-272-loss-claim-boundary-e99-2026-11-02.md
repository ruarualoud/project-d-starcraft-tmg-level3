# T27/S272 E99：损耗意图与事实证明边界

状态：设计与具体缺陷复现准备中；不是最终 Plan 验收。

## 已定位的来源
原 D r24 的 combat_and_losses 审核 6575bdbf 明确认出损耗上限是作者声明，但仍依据通用审核题的“losses affect models, movement, weapons, supply and control”把整条说明升级为必要事实。原请求 f3f13cd0 已收到 loss_budget_quantity_basis；不是说明漏传。声明“R5 前最多承受 6 Marine 损失”没有给出谁在何处被移除，不能唯一推出损失分布或占点后果。当前工具实际完成的是另一 Marine 分支一次 6→5 的有界实验；不能拿它冒充全军累计损耗证明。

## 本项修改范围与数据流
- Producer：当前 Plan 的具名损耗字段、Native/规则事实、原审核的精确问题。
- Consumer：现有作者/Teach/方法/审核；不增角色。
- Host：只投影声明口径，不创造伤亡分布、不选择战术、不将旧失败改成成功。
- Reviewer：核对 Plan 真正采用的数值/规则/因果声明；提出必需事实时指出具体原句和依赖。损耗目标本身不是预测、伤亡分配或控制阈值。对目标/风险的不同偏好不构成事实错误。
- Author：解释目标与取舍；可以修改或保留。已有实验继续按原授权收口，其条件性证据保留。
- 旧审核原件保留；通过既有 reviewRound+1 做仅该域的显式复核。原未完成任务不由 Host 删除，须由同产品后继消化新判决。

## 验证计划
1. 真实旧请求/原审核及同一复核入口，复现复核仍保留无条件通用损耗证明要求。
2. 修改共享审核题与类型化投影；同产品注入正常、具体事实缺口两类回复，证明意图不会被 Host 当事实批准，必要事实仍阻塞；检查旧原件保留。
3. 保存并冷恢复该复核，核对实际请求及父级 readiness。0真实 Provider/Native；已过检查不重跑。
4. 工程门通过后，原 D 同版做本域真实复核。另一个已执行局部实验不重放；不声称准出/策略提升，直到真实判决与收口完成。

正式产物仍 2/7，T27 5/6，T23 33/36，剩余4 Slice（272/248/249/250），新局0/12。

## 源修与当前检查

RED：j56umd，原复核入口仍继承无条件损耗题，0 Provider/Native。现改共享审核题/显式复核入口与 loss_budget_quantity_basis v3，损耗分布、预测和控点阈值未由 cap 提供；已有实际事实仍须原件。工程 GREEN 正在执行。

本次真实局部进展（修改前代码）：412a3ac1 方法结论完成；056d92b2 四条来源审核 supported。仍待局部问题覆盖与父级收口。控制器50578已正常closed/0，无在途。军表/Plan保持r24/draft534b13ba。

GREEN首次停在夹具整请求相等断言：产品重开会注册能力目录，计数60→61导致contextHash变化；当前Plan、事实和审核合同没有变。改为逐项核对真实assignment/input delivery/事实边界/wire及userMessage，从保存断点只续未通过门；不重跑已过声明检查，0 Provider/Native。

## 工程结论

FuQD3H三门全部passed：声明与测量区分、同Product实际请求/冷恢复、正常及必要事实缺口注入→父级判决→冷恢复。2离线注入，0真实Provider/Native，0原D写入，原workflow字节一致。已过不重跑。局部意图判定通过未自动发布：其余component/map/opponent/continuity问题仍保留；真实模型语义尚待。

## 实际入口补修（新暴露的控制器接线错误）

93048的loss-recheck未发模型，立即报NOT_ELIGIBLE。原因是旧C专用命令扩展到D时，选择器只按reviewDomain找最后工作，选中了事实调查而非审核。核心工厂正确拒绝；实际入口覆盖不足。直接执行该控制分支复现RED，补role过滤并按reviewRound选择后一次GREEN；0Provider/Native/原D写。工厂/同产品门此前已过，不重复。该问题属于本次扩大控制器适用范围暴露的问题，如实保留。

## 真实定点复核

95950同原D成功入队final-review:r24:combat_and_losses:round2；实际请求9429ef93/首次原回复c6241e6c指出旧审核扩大证明责任，补读3来源后第二次确认。最终44f4a116为supported，requiredData=[]、requiredDecisions=[]，2次Flash/314710units，保留旧6575bdbf及全部旧账。r24/event7851/draft534b13ba不变；没有改表/Plan或新Native。

这只关闭该损耗审核域，不是全Plan/策略质量通过。原局部实验4条来源通过，问题覆盖和父级旧任务尚需按现有流程收口；component/map/opponent/continuity等其他域不能因本项通过自动清除。

父级finalAssessment已确认采用round2：combat_and_losses已从semanticIssues移除，readyForRelease仍false。剩余是其他域7项，以及原损耗调查下尚未结束的旧工具/修复/覆盖任务；没有把它们删掉或伪称完成。下一先沿已有局部覆盖回交，若仍无合法收口边，则单独修状态机，不能重放旧满编实验凑完成。

原局部实验的question_coverage也已真实通过：02b280dc supported，requiredData=[]；2Flash/243494units。只确认一次分伤后态及其占点/Supply，不外推累计6模型或未来得分。真实同版累计4Flash558204units；连同本续轮此前4次来源/方法，共8Flash1054088units，原账持续保留，未重算人民币。

## Harness 记录

- harnessLoopUsed: true；targetGames: StarCraft TMG。
- promptPackRoutes: roster_scoped_workflow_v1；final_review 的损耗域和现有局部 question_coverage。
- harnessToolsCalled: 同产品 enqueue/advance/finalAssessment，已有原件读取；本项没有新 Native 动作或网页对局。
- uiTraceEvidence: 本项非 UI 验收，未制作新网页截图。
- agentDecisionEvidence: 44f4a116与02b280dc；公开理由、原请求/回复和费用保留。
- memoryTraceEvidence: 当前 Plan 未变；实验保持条件性来源，不写真实战史。
- trainingTraceCandidates: 没有自动升级为正式 Skill/训练真值。
- rollbackOrDemotionRules: 若新合同放过实际被采用的规则/数值矛盾，或把意图当成原生回执，按具体反例回退/修复；本次负面注入仍阻塞。
- userVisibleChecks: 该损耗域已不在父级semanticIssues中；其他未完成领域仍阻塞准出。

最终同步已产生下一作者investigation:decision（完整ID见CURRENT_WORK）。原D r24/event7867，95950空闲，无在途。检查到持久inputs无显式最新域复核引用；实际请求投影还待确认，不能先宣称漏传或已送达。下一先核新判决到作者，再关闭旧任务；不盲调用沿旧问题重复实验。
