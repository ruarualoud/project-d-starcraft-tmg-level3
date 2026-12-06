# E76：局部调查与来源覆盖使用同一问题

T27/S272，P2/P5。E75原生来源选择实际成功f404ee8d，5条来源检查6d0131a4通过；覆盖审核964dacdd一面认可局部菜单观察，一面把整队R2到达/控制要求作为必要缺口，产生尚未执行的source-revision。原D已停止，未发这一重复调查。

## 已定位的合同断口

Producer createRosterExperimentOwnerContinuationV1持久保存originalNecessaryQuestions及methodContinuationOf；当前D局部问题来自原map_and_arrival工作结果的unresolvedQuestions，尚非父级战略问题的答案。Consumer createRosterExperimentSourceReviewV1调用projectRosterWorkflowFactInquiryV1；后者只识别decision输入，未识别已保存的批次续行，因而退回通用task字符串。localObligation投影也漏列originalNecessaryQuestions。原角色有边界，但审核没有同一类型化边界。

## 本次改动范围与验收

1. 从当前、同源的methodContinuationOf及保存结果核对局部谓词，不从本次结论或关键词猜范围；用单独saved_continuation_predicates类型传递，不能伪造作者nextInvestigation授权。父级reviewIssues/目标保留，局部通过不解决它们。
2. 来源覆盖表和语义检查使用同一谓词集合；局部缺前提仍拒绝。当前整队问题只能回父级，不因它未解决重复派局部菜单。
3. 既有source-review修复通道只迁移被证明漏了范围的覆盖审核；保留已过5条来源/原回复/费用/草案，只退役其尚未执行的修复分支。
4. 同Product原断点先RED，再工程读取/明确注入分类/父级汇合/冷恢复；不调真实Provider、Native，不写原D。错来源/过期、在途消费者、缺失局部谓词及真正局部未知须保守处理。通过后仅恢复新覆盖审核。

本文件为施工设计，不代表通过。C停点不动；正式2/7、相关余4、新局0/12。

## 工程进展

初始脚本换行转义错误已修正，未进入产品；taL9Er随后在同Product准确RED：漏了局部范围而不能把错误覆盖审交回。源修复后q8vgX3进入迁移时发现新范围合同版本仍为4，写入端正确拒绝同版本覆盖，未派发模型或修改原D。已按实际合同变更升为5；保留写入端版本与身份守卫，不放宽。按用户明确修复后允许一次追加验证的常设授权，仅补一次本门。

## 本次尚未通过的验证与来源复用修复

mZ54HR在v5迁移后准确发现：原来源五项虽已通过，新的覆盖问题进入原子来源hash后又产生一个source-batch。它在任何工程注入/真实Provider/Native前停止，原D未改。这不是应忽略的性能提醒：本次明确要求不能重派已过审核。

现定点修复roster-workflow-source-claims-v1：仅工程已证明的saved_continuation_predicates范围交接，允许读取同作者同结果的上一来源审核根；每句原文、标题、原件、条件、绑定仍参加原hash验证，且只允许原根中实际通过的检查。不同结论/条件/来源/比较目标不复用；假设类检查不走这条回退。覆盖审仍新做，原父级问题仍未解，不将来源通过提升为Plan通过。源码已改，尚未补验。

三轮与一次源修后补验已达停点，下一仅申请此未通过同Product门的一次补验；无模型费，不重跑E75或其他已通过门。

本轮已发生D真实请求7次，总1064980units，全部保留在原账本；E76工程阶段新增Provider费用0。E75来源选择与五条事实审成功不代表整个D Plan通过。当前无在途。

## 授权定点补验与真实回交完成

用户授权后的sNhxOC同Product门通过（PID39132 exit0）：只重派覆盖审，原五项来源复用；已送达表单/原件读取/明确工程注入/结果保存/父级接受局部证据/冷恢复通过，旧越界回复、伪造/过期来源与在途消费者负例均保留。2注入、0Provider/Native/原D写。此门已过，不重跑。

原D使用同入口零调用同步后，真实覆盖先读取12项保存资料，再返回be14a287fe523d5e259e757c5edb44e9f021b1466c0a2868d859595f4f379b5a：question_coverage supported、requiredData/requiredDecisions空，准确保持父级整队R2到达/控制未解决。原五项来源审没有再次派发。两次Flash共241631units入原账，未重演Native动作。控制器新增sync仅暴露已过的shouldStopReadQuery=true/advance同步，不替代产品状态机；具名新job在同步前尚不存在，一次Named workflow item not found在模型前拒绝，无费用，随后用sync正常创建。

D r24/534b13ba不变，后续原combat_and_losses/plan_continuity尚未完，不称整稿通过。
