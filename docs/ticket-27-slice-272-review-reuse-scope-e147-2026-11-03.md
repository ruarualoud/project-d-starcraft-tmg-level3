# E147 审核复用与实际职责对齐（2026-11-03）

归属T27/S272 P1/P2/P5。E146三门通过，不重跑。D r30只部署声明改变，军表不变；全局carriedQuestions从43到45使11子审全失效（实际diff：build/e146-r30-review-dependency-diff.json）。库存旧审实际只读库存/用途/Builder，scope未携全局账本，结论supported。不得因全局历史增长重复购买已通过的无关审核。

## 合同
producer：当前审查义务、实际claims、机械事实、解释证据及旧审核真实请求/读取。
consumer：同一selectReusableRosterReviewsV1，用于调度及最终复核。
仅当全局账本不同且每条实际原请求可证明scope采用既有职责投影、prompt未直接携全局carriedQuestions/strategyQuestions，才把该未交付背景从该审依赖中剔除。保留具名原请求与前后数量作为证明。
原职责/义务、claimPaths、实际文本、军表/规则/地图、事实与解释边界及全部实际读取依旧逐项核对；旧未投影请求和不可读取原件不豁免。实际读了历史背景也沿原依赖门检查。失败审核不能复用。该改动不回答未知、不批准Plan、不改原判词/费用。

## 工程门
真实r30已排但未发请求，原D只读。实际库存应复用却失败的RED；源码修复后一次GREEN：正常复用、未投影旧输入/改变义务/新增工具事实拒绝；同Product requestFinalReviews登记原回执（0新calls），冷恢复与最终门仍阻塞必要项，原D原始字节不变。0Provider/Native。


## 工程结果

实际 RED：vqBnHB。to1alx 的局部门已通过：未送达的全局历史可排除，改职责、新事实、旧未投影请求与缺原件仍拒绝；不重跑。随后两次产品门失败来自夹具实验室不完整：只补 labDescriptor 仍缺实际方法、mapQueries、nativeInterventions，产品正确发布了不同工具合同并撤销复用。此两次失败保留，不能算生产通过。

改用完整 createRosterPlanningProductModuleV1，并在隔离目录使用原冻结场景和只读内容寻址原件，T7Fc9e 一次通过余下两门：产品调度复用 6 项原通过结论且 0 新 calls；受影响审核仍待办、必要事实仍阻塞；完整产品冷重建保留原判词、来源与阻塞，原 D workflow 字节不变。合计 3/3，0 Provider、0 新 Native，已过项未重跑。结果：build/slice272-review-reuse-scope-e147-T7Fc9e/result.json。

生产仅修改 roster-review-reuse-v1.mjs；debug-slice272-review-reuse-scope-e147.mjs 是该具体缺陷的验证。新输出的 artifacts/laboratory-sources 仅链接原不可变原件，mutable workflow 独立写入；不能移动导出此目录后误认为链接是自包含包。本次没有调用原 D 新审核，D 仍 r30 未验收。完整战略收敛不由这些工程门证明。


## 原D实际续行（同次仍在执行）

86813确认live；reviews已在原r30实际复用6项，无重买。五条受影响/未过审核的首次advance已依次排队，不能重复发送。地图首答38ff0f37→a2aad369要求读取既存地图/卡规则/联合回执，11读已保存，结果551eb8d7为needs_model_choice而非审核通过；51,981 units，Provider5.212秒。计分首答已返回50,911 units、5.183秒，处理仍在进行；其余三条首答未据排队算完成。0新Native/无网络重试/军表Plan不变。

调用前后本地处理明显占主要耗时：地图从request 08:14:54到advanced 08:16:58，Provider本身5.212秒；下一计分request为08:20:06。当前workflow约117MB，checkpoint先structuredClone再store.save序列化的重复拷贝已从源码确认；具体各阶段归因及根修尚未完成，不能声称已优化。见build/e147-live-observation.json。正式仍3/7，D未验收。
