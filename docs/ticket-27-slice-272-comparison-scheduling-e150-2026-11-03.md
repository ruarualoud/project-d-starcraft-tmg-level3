# E150：策略替代比较被普通修订循环推迟

所属 T27/S272 P1/P2/P5。原 D r30、503 pending 和全部旧账不动；原 B 暂停，A–C 只读。

## 已查明

D 满2000分后的周期 product:strategy-hypothesis:v1:3bd6662e29c07a8c687a 只有 Teach，没有 question:decision、比较设计、替代候选审计或实验。原产品 journey 在 r23 已记录 awaiting_owner/comparison_design 缺失，后续单步控制器直接排最终审核。旧1145仅允许正成本追加，不能证明删除Goliath后换Marine/Marauder更差。

自动 nextStage 在机械建设完成后先普通Teach、普通作者，再比较。普通作者每次修Plan会产生新revision，新的Teach又在比较之前。没有丢失提案原件，但缺少及时接管它的明确任务。后续人工单步直调reviews进一步绕开阶段编排。

## Producer / consumer 合同

- 已完成假设Teach → 同产品阶段调度：判断现有草案、建设缺项、正在执行的作者及当前比较周期；不从提案文字决定赢家。
- 阶段调度 → 已有 comparison question 作者：机械建设完成且无其他作者持有操作时，优先使用已有 progressRosterProductComparisonV1。返回原Teach、当前完整Plan、同源事实；允许设计条件比较、有依据修改或有依据保留。
- 未完成比较 → 后继：保留现有阶段，先执行已有任务，不重新排普通Teach／最终审。已完成比较沿原产品次序继续。
- Web自动循环与单步控制器调用同一个阶段函数；显式检查不是验收或新的实验结果。

## 具体缺陷验证

使用原D真实r30草案、Builder和原Teach结果，在隔离Product工作区注入“当前操作已经结束，只保留已完成Teach”的调度边界。此夹具不伪装原D恢复点，不修改原件，不复制审核通过。先在原逻辑看到它错误排普通Teach，再修唯一分支，验证比较作者入队、当前Plan和原Teach传递、冷恢复不重复，以及在途操作保持。真实Provider/Native执行均为0。

尚未验证模型会选择哪个方案；工程调度通过不等于策略比较已经完成。

## 本轮结果

- 修前隔离证据：`build/slice272-comparison-scheduling-e150-ncHjRu/result.json`，唯一新任务仍是 `product:teach:r30:subject-v1`，比较作者未排。该脚本随后清理误用 `product.close` 报错；保留原日志，没有重跑修前门。夹具改用产品真实 `closeDecisionWorkflows`。
- 修后一次验证：`build/slice272-comparison-scheduling-e150-q6wjYy/result.json`，3/3：同Product优先比较作者；实际角色请求准备；冷恢复保持唯一pending和原D字节一致。0真实Provider、0新Native、0原D写入。已过检查不重跑。
- 实际请求的 `originalTeach.status=read`、`frozenParticipantSource.status=read`；当前完整Plan、当前军表和初始比较义务均在输入中。详同目录 `delivery-summary.json`、`owner-request.json`。这不是模型理解或实验成功的证明。
- 当前真实D仍r30，原503请求及未知费用不变；本轮没有恢复生产、改军表、给候选贴合法结论或调用K3。

## 文件变化

1. `packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs`：原nextStage提取为共享prepareRosterProductNextStageV1；建设完成后优先处理未决比较，等待已有操作而不排下一轮普通Teach。仍使用原比较作者/保留审查机制，不强制改表、实验、赢家或清次数。
2. `scripts/run-slice272-cd-contract-recovery-e48.mjs`：stage/comparison-progress/reviews共用正式阶段编排；比较未处理时不再直接新排最终审核。现有具体动作续行与旧记录保持。
3. `scripts/debug-slice272-comparison-scheduling-e150.mjs`：只针对已知调度缺陷的隔离复现及同产品请求/冷恢复门。

## 还没有完成的内容

- Goliath→Marine/Marauder没有实际替代审计与比较。因此不能宣称任何一方胜出。原1145正成本追加页不适用删除后替换。
- K3组件审核原请求只有组件用途文字的claim分块，机械门未逐项要求升级覆盖；该原子审核没有直接提供固定对手清单。K3的supported不采纳。此覆盖缺口尚未修复，本轮不把调度3/3当它已通过。
- 通用作者r20→r21曾实际读到完整固定对手，却声称没有对手证据：这是模型解释错误。工程应把已知组成与未来对手动作分开，并核对依赖的事实，不以换模型保证正确。
- 下一步先补组件审核的确定性范围/固定事实传递，再沿同Product比较作者处理候选、条件/指标与有据选择。必要比较若有工具缺口明确回交，不能拿文字修订当策略提高。原D在途503须保持原账并按已有Provider恢复合同处理，不覆盖成K3请求。

正式接受仍3/7；T27为5/6、T23为33/36，余S272/S248/S249/S250共4片；新对局0/12。
