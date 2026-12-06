# E98：作者回交使用增量命令，既有范围由工程保留

归属 T27/S272 P1/P2/P5。当前原 D r24/event7695，军表与 Plan 未改；原 A/B只读，C既有补验边界不变。

## 真实失败与原因

- paid 2d2477f8 与 72092efd 连续把同一必要问题的 Marine1 换成另一个 Marine 单位；Host正确拒绝，没有执行新伤亡动作。
- 原问题的 typed scope 在现有授权里已确定。原回交输入确实包含诊断，因此不是漏传，也不是网络失败。
- 作者回交没有 local_contract_feedback/evidence_delivery 时，增量 author_command 不接管，退回整份 strategy_decision；旧拒绝提案再次作为正文发送。工程表单仍允许覆写已知范围，执行后才拒绝。

## 本次最小接口改造

1. 作者回交、纠错、来源确认共用已有 author_command；原题目由Host保留，模型只增量更新理由/分类或追加问题，不删除旧题。
2. 对已有范围的调查，模型选择 preserve_assigned，Host根据当前题号与 Plan 路径从已保存授权填入 observation/proofRequirement/roundScope/spatialScope；不让模型重抄这些控制数据。
3. 需要不同对象/时间/观察范围，必须显式追加新的有界问题，并选择 new_bounded 填其新范围。原问题未获回答；新局部结果不能消掉原义务。
4. 模型仍可基于真实证据保留/修订计划或报告缺口；工程不选策略、不选伤亡、不把假设当事实。
5. 旧付费请求仍用其原合同解释。新投影保留来源与模型选择记录，不改原件、原费用或调用计数。

## 验证顺序

先以真实72092efd前的请求复现回交未进入增量命令；再验证范围来源选择、拒绝静默换对象、明确新子问题、旧合同原判。随后同Product注入一次新子问题选择，核原问题未闭合、后继方法收到新范围、军表/Plan/原账不变；落盘冷恢复捕获后继实际请求。仅此路径，0真实Provider/Native，不重跑旧门。工程通过后才恢复原D。

状态：设计与失败定位完成，源修/工程/真实结果待追加。

首个修后工程尝试mg4taQ在注册前失败：我新增的scopeSelection.scope嵌套超过既有Schema深度12，0注入/0Provider/Native。已改为直接在obligation上用kind区分保留范围/新范围，没有提高全局限制；该错误保留，不称为夹具问题。

## 工程结果

VZiHDA为真实回交缺口RED；mg4taQ为本次引入的结构深度失败，已记录并修正。oqNkuM三项最终通过：scope-command-wire、product-owner-to-bounded-method、cold-method-request；只对本次改动验证，未重跑其他已过门。1次明确离线注入，0真实Provider/Native、0原生产写；原D workflow字节不变。单步后新子问题5入方法队列、原问题1仍necessary_fact、原军表/Plan和旧paid调用保留，重开捕获到后继实际请求。

代码仅改 packages/roster-strategist/roster-workflow-author-command-v1.mjs；新增该具体bug的debug脚本。本结论不证明模型策略收敛或最终计划通过。

已启动同原D控制器PID 50578，日志build/e98-d-live.log；只具名提交一次原frontier，不prepare、不清计数、不重放工具，等待实际结果。

## 真实作者结果

新1.9.0一次真实Flash返回并接受为d3371e084b9df5875efc2269e018e4762ad24258353ff2af21ec5962e737c13c；303950 units，16782ms。原D r24/event7707；调用/费用未清。作者选择preserve_assigned，Host准确保留Marine1范围；没有追加新题，原必要问题仍未答。下一方法任务已ready。

**边界**：文字仍拟结算另一Marine分支的伤亡，范围与方法目的是否吻合尚未证明；不能把本次字段/调度成功称为整体战略收敛。保留原Plan，不执行未经检查的结论。下一先观察现有方法角色是否准确处理已知范围，只具名推进一请求，不重放攻击。

原始request ace6ecbd84906f9a0a59786ef0e7e59badffdb1bd45a0397989e1af999607431；原始reply 01f5de40565382a95472d3c6188e5f46afe90952c4d7e7b3a9869310c57844bf。本用户回合截至此处2次实际Flash共606349 units（修前302399、修后303950），费用沿原账。

## 本轮实际推进到结果

方法90101992已自行读取实际分伤菜单、选择移除携带AGG-12的model-1，并通过现有工作单提交：没有Host代选、没有重放旧攻击。

| 步骤 | 原始产物 | 实际状态 |
|---|---|---|
| 分伤 | 0635fc0d81d380794e04ea22ba8a0d15afff9abe59427cab785b662dc2cf399a | Native ok，1次转移；e123b85e→c8ba4357；目标Marine 6→5，Supply1，移除model-1 |
| 后态占点 | 0e13ff03f2125535d7d5c5c2f6362fc981f1a2a6954f52aadcdfbf6c958605e1 | ok，无unknown；marker1/3各player1 Supply2、对方0；其余无争夺 |
| 后态Supply | 99e78479f457461867c0bc8e12455d780ab255ce81c2c50c11d07917e8950605 | ok，无unknown；受损单位5模型，四个具名上下文effectiveSupply均1 |
| 实际事实汇总 | c4c8bc9d416150d8b6455c4941b9c3f653ef0797e992f7517fb462540b0b7272 | 已返回，明确局部假设场景，不证明未来控制/VP/其他伤亡；不是最终来源/覆盖通过 |

原D现r24/event7767/draft534b13ba，正式军表/Plan未改。下一已有方法ready：

`review-resolution:r24:combat_and_losses:method:df868c88d381eaf7:source-revision:order0:scene-reduced-1:input-repair:repair-policy-owner:v1:investigation:method:250062295e6a4ed5:source-revision:strategy-frontier:investigation:method:23d35005e84a552e`

下一仅处理这些已保存事实的解释与原问题覆盖；不得重做三工具或把单模型观察推广到R5累计6模型。作者选择保留Marine1原范围，实际损伤在另一个Marine分支；这一适用范围仍须明确处理，整份Plan与策略优越性均未证。

E98新码6次Flash共915897 units；加修前本轮一次302399，本用户回合7次合计1218296 units；旧费用全部沿账，不虚报人民币。原控制器50578当前空闲，无在途或已排后续命令。未安装/清理/提交/新建子代理/启动对局。

最终差异：1个生产模块（增量作者来源＋范围选择映射）；1个仅复现本bug的单步脚本；本报告与CURRENT_WORK、TASKS、PROJECT_MEMORY同步。工程三门passed，真实菜单→明确选择→分伤→后态查询→事实汇总已走通；原问题闭合和最终Plan准出仍待。
