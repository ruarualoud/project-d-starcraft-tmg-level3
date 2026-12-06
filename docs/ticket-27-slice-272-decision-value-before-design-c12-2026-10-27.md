# T27 / S272 P1/P2/P3/P5：先审决策问题，再委派实验设计

## 本轮结论

**调度顺序修复已由实际产品验证；策略审核本身尚未合格。** 没有执行新实验、修改军表／Plan或启动对局。原A/B/B r23保持暂停。当前隔离证明仍使用870矿／115气历史军表、Plan r4，不是正式2000分新产物。

上一轮196的请求结构、规则前提均能通过，却含未解决的成本论证。原产品会直接派发方法设计，策略问题的合理性到设计之后才被审核，造成无价值的设计和纠错工作。本轮把已有三项价值审核移到作者提案与设计派发之间，不增加第二套价值判据。

```text
作者提出实际取舍
  → 目标后果／机会成本／结果判别：同产品只读审核
      → 不通过：具体问题交原策略作者；不派发方法、不执行实验
      → 通过：设计落实这份提案
          → 方法前审核对来源、场景、终点覆盖和提案一致性
             （复用已通过的三项价值审核，不重新要求同样的战略论证）
```

这是实现结构示意，不冒充最终正式军表生产流程报告。

## 改动与证据

新增共享`roster-comparison-value-review-v1.mjs`：

- 使用现有`roster_workflow_final_review`和正常来源读取，不引入旁路Provider或伪造审核回执。
- 完整当前提案、当前Plan、同Native规则定义进入审核；旧设计审核正文不自动注入。普通读取仍可查旧历史，历史不是规则权威。
- 审核只处理三项：`decision_objective_consequence`、`decision_opportunity_cost`、`decision_result_discrimination`。
- 当前提案／Plan不匹配不能复用通过；在途同一审核不重复排队。每轮读／纠错沿用原产品限制，三次本阶段审核不收敛即停，不清旧记录和费用。
- 产品协调器和公开`requestStrategicComparisonDesign`入口共用准入；Web／脚本不能只绕开协调器就取得设计权限。
- 负结论交原策略作者；只有通过才可设计，不意味着实验或Plan已通过。
- 后续方法审核只核对设计是否落实被批准的目标／偏好，仍审规则、范围与实际执行条件。改变比较问题不能沿用批准。

唯一关联门禁：`scripts/verify-slice272-decision-value-before-design-c12.mjs`。

1. [8gpXtC RED](../build/slice272-decision-value-before-design-c12-8gpXtC/result.json)：实际196直接派发`design`，复现用户所指出的顺序错误。
2. [7dkg9l中间失败](../build/slice272-decision-value-before-design-c12-7dkg9l/result.json)：顺序已修，夹具误把196的能力索引当完整Native定义。沿实际artifactRef恢复原件，不补数据。
3. [fGlf2x唯一GREEN](../build/slice272-decision-value-before-design-c12-fGlf2x/result.json)：上述路由、来源、在途去重、负反馈归属、精确通过复用与后审不重复价值检查均通过。0 Provider／Native／原件写。

注入的正负审核仅验证工程接线，不证明模型能正确判断策略。未重跑旧通过门禁。

## 真实197–198：比结构测试多发现了什么

进程65158已exit0，原目录`build/slice272-native-design-owner-c12-FgFdWQ`，使用同产品公开入口与安全Provider，模式`--review-decision-proposal`。没有重建房间或恢复原生产。

| 请求 | 实际输入／动作 | units | Provider时间 | 已知估算USD |
|---|---|---:|---:|---:|
| 197 | 147358字符；主动读取Marauder、Medic、Raptor、Goliath、Marine能力及作者／旧审核来源 | 43783 | 4.422秒 | 0.006444990 |
| 198 | 169986字符；返回三项审核，产品结果`decision_value_rejected` | 51183 | 8.331秒 | 0.003845502 |

真实prompt／公开回复为该目录`request-197.json`、`reply-197.json`、`request-198.json`、`reply-198.json`；不含隐含思维链。结果见[result-198](../build/slice272-native-design-owner-c12-FgFdWQ/result-198.json)。

三项模型verdict实际上都为`supported`。拒绝来自第一项仍带`necessary_fact`：它要求获得包括冲锋概率／IMPACT及Creep变体在内的结果。此处不能把“被挡住”说成“正确挡住坏论证”。

两个尚未解决的实际缺陷：

1. **成本审核误认可**：模型复述正确结构字段，却认可旧自由文字中把Medpack混作反应、把Any与Assault当成不同且不相交时机的理由。既有声明与来源相符不能仅凭字段正确判定；相同CP标签或不同phase也不能证明支付互斥。
2. **前置事实与实验待测结果混淆**：它说“这不是设计框架缺陷”，却又把要由实验获得的概率列为必要前置事实，通用检查据此拒绝；还带回本次无Creep条件之外的原问题。不能为了消除该拒绝先执行尚未准入的实验，也不能静默删掉原必要问题。

因此前移审核解决了**谁先执行／谁负责修**，没有解决审核内容正确性。它减少了在未解决取舍之前派发设计的机会；真实语义验收尚失败。没有宣称策略更优或输入压缩策略无损（与196是不同角色／任务，不作等价性能比较）。

## 下一步范围

继续新P1/P2/P3/P5的同一问题，不回旧调查：

- 在共享决策合同中区分实验前可核对的规则／场景前提、作者选定的目标和资源偏好、实验本身负责测得的变量。设计与审核读取同一分类，不能用自由文字重新赋权。
- 减少重复事实权威：Native拥有能力类型、时机、支付定义；作者负责实际取舍，不再以一份正确字段表遮蔽另一份错误成本事实。来源事实正确不代表偏好合理，二者仍独立验收。
- 197–198作为具体失败反例，先复现与单步注入验证再调用；不重买这两次已成功回复，不重审同一未修改提案，不把“待测”自动判为通过或劣势。
- 本轮只读观察器未自动派发负审核后的作者任务。处理以上已知错误后，走产品正常回交，不改旧审核原文或计数。

## 用量、完成度和文件

197–198新增94966 units／已知估算USD0.010290492。至198累计17151162 units／已知估算USD1.828611636＋旧未知费用；不是服务商最终账单。

T27 5/6；T23 33/36；相关剩余S272/S248/S249/S250共4片；工程11/12；正式Plan0/6；新局0/12。没有新增正式验收数量。

代码diff摘要：新增价值审核模块；修改`roster-comparison-grounding-v1.mjs`、`roster-comparison-purpose-v1.mjs`、`roster-hypothesis-cycle-v1.mjs`、`roster-decision-workspace-run-v1.mjs`；新增上述定点复现脚本；观察器`run-slice272-native-design-owner-c12.mjs`增加仅审提案的操作边界。不提交、不安装、不删除、不更新官方数据、不启动子代理。

## Harness记录

harnessLoopUsed=true；targetGames=starcraft_tmg；promptPackRoutes=roster_workflow_final_review；harnessToolsCalled=普通来源读取与产品审核提交。uiTraceEvidence=无新UI验收；agentDecisionEvidence=197–198真实原件，未作新战略采纳；memoryTraceEvidence=独立假设／失败与来源记录，不入真实战史；trainingTraceCandidates=无、trainingTruth=false。rollbackOrDemotionRules=错误事实解释、把待测结果当先决条件、事后扩大判据均不得据此执行实验。userVisibleChecks=能区分工程路由通过与语义尚未通过，不用测试／报告替代最终军表Plan。
