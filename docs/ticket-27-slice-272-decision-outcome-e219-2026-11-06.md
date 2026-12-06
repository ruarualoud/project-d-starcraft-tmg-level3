# E219：记录当前保留决定，与修改草案分开

归属T27/S272 P2/P4。不是重开实验或解除D的三审；当前只修实际请求中错误的Host元数据。

## 原件与失败

D r31最终请求95c500a1…已交付四条future_condition及作者理由；但22条currentQuestionDispositionContext entries均appliedToCurrentDraft=false。作者非修订结果e3a9623c…正确记录status=retain、draftUnchanged=true、applied=false（未改表/Plan）。消费端却用applied=true作为“该决定对应当前草案”的唯一标准。此错误独立于作者/审核对未知的判断；不能据修复它就声称D收敛。

## 唯一字段责任与覆盖

| 边界 | 实现及责任 |
|---|---|
| 保存决定 | createRosterWorkflowNonRevisionOutcomeV1：保留applied=false的正确含义，不改旧原件 |
| 当前决定作用域 | roster-workflow-decision-records-v1新增纯投影：验证实际决定/结果与当前绑定；区分已记录和确有修改 |
| 审核实际输入 | projectRosterWorkflowReviewContextV1：用decisionRecordedForCurrentDraft、draftMutatedByDecision替换有歧义字段，context版本2；原文判断与unknown不改 |
| 首次、纠错、补读和冷请求 | 共用roster-workflow-read-role-v1的上述投影；旧付费请求原样保留 |
| 准出及调度 | 不改变审核通过规则、计数、Native事实或任何策略选择 |

## 最少验证

从实际D状态和原件重建共享投影，先复现未记录，再验证真实retain已记录且未修改；改绑定/伪造结果不得被认可。后续须捕获同Product实际后继请求及冷恢复，局部通过不授权依赖路径真实调用。E218余验等待用户确认，C/D保持停止。

## 实际完成（2026-11-06）

局部实际D反例 RED→GREEN 3项已过。1Cp1N2同Product首次请求交付通过；首次冷验夹具在onRequest抛异常而不是正常返回停止，留下prepared标记，直接advance没有捕获请求。保留product-attempt1.json后只续余项：既有产品冷开接回未发请求，onRequest正常返回后由before_provider暂停，实际请求内容一致，原生产字节不变。product-attempt2.log / product.json为2/2通过；0真实Provider、0Native、0只读查询。没有改产品恢复实现；夹具修正不算运行源码修复。未重演首次请求检查，未重置D审核次数。此证据仅证明当前保留决定元数据与冷恢复交付，不证明模型改判或Plan最终准出。
