# E272：资产配合关系不等于动作产物

T23/S248，对应P6实战链路。r76 player2三次真实Planner都选择Ventral Sacs，理由说该入口complements the Omega Worm Entry Edge；共享审核把早先deploying谓词跨越配合关系绑定到Omega Worm，错误报动作身份冲突。原件见 build/slice248-effect-relation-e272-FNf7Q4/input.json 与 failure-summary.json。

责任/入口：Native候选给effectKind；模型给候选与公开理由；Host live-flash-decision-port-v1.mjs的effectReferenceIsSelectedResult负责断言归属。Planner/Action、首次/纠错/已付费回复恢复均调用同一检查。仅新增关系从句边界，并更新本地保存答重验版本；不改规则/策略/prompt。新的产生谓词、被动产生和属性断言继续检查。

复现真实原答被拒绝；本次真实原答和20个与此缺口直接相关的Planner/Action正反例通过。产品门复用原r76隔离副本与付费答，经正式HTTP消费到下一Provider暂停，并核对SQLite冷读/原件不变/0新模型；尚在执行。旧验证不重跑。三场请求在边界排空，Daelaam时序查询不依赖此模块，继续。

## 本次产品结果与恢复

05:53Z result.json通过：真实HTTP消费原r76已付费Planner，所选Ventral Sacs不变，达到下一Provider暂停门；SQLite保存结果、原回复和三次纠错/费用保留，0新模型/Native。夹具首次误假定K3也用DS的provider-attempts.sqlite，在服务启动前失败；现使用原生K3文件账本，单独记录fixture-storage-failure.json，不算产品缺陷。已过局部检查未重跑。

05:54Z三场原房同版恢复：DS r296/R4movement、K3 r76/R2movement、known r186/R3movement。实际driver23782/23768/23769；network23766/pdf23767，Daybreak原有效r13继续排队。原房实际后继尚待观察，不能用隔离门代替。Daelaam原生产Native时序查询继续，不启动新Plan或该组对局。

06:00Z原房后继已证：r76原付费Planner本地消费，保留原三次纠错/回复/费用，仅新增Action21.456秒，正式Ventral Sacs至r77，Native回放一致，截图0598-r077已保存；live-original-result.json。已继续r78，非仅隔离门通过。
