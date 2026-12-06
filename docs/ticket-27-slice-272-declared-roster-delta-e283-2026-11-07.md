# E283：联合变更声明核对军表路径

T27/S272 P1/P2/P5；真实P6 r12→r13→r14，军表仍1830矿但公开声明重复购买已有装备/单位。现有rosterWorkflowDeclaredPlanChangeErrorsV1只检查Plan章节，跳过/candidateInput/units，文字变化使新版草案进入下一建设轮。

本项不判断哪支单位更好，也不由Host改Plan。统一核对声明路径对应的实际前后值：Plan路径与candidateInput路径；只拒绝明确声称改变而实际未变的字段。真实变化、无军表变化声明的Plan-only修订保留。当前原Run通过既有驱动SIGTERM→Product pause在r15安全停止；最后在途合法修订已到1880矿/115气，原稿、原答、费用不改。

生产/消费：作者semantic strategicChanges+mutation→共享applyRosterWorkflowDraftV1→Run.applyDecision的draft_input_rejected→既有bounded author repair→Product Journey下一请求→冷恢复。首次、编辑、纠错均复用共享提交；保存答经同Run消费。固定表禁止改军表逻辑不变。

唯一验证：真实r12候选与原声明、精确原生审计作RED；修后同输入拒绝，真实改表/Plan-only仍过；隔离原工作流的已保存作者边界经Product HTTP自动消费→具体事实回交→冷读。注入仅代替Provider，不造Rules、军表或通过回执。复用E282已过队列和后继基础证据，不重跑无关门。

当前：原因已定位，尚未实现/通过门，原P6不恢复。

## 10:27Z 局部结果

真实原答 RED 证实提交被接受但 armyChanged=false、Native1830；修后一次 GREEN 拒绝/candidateInput/units虚假新增声明，返回原选中清单和1830矿/75气。真实变化、Plan-only事实修订、/plan前缀、卡牌路径边界均通过。仅改共享 roster-workflow-draft-v1.mjs，不增加角色/运行时/模型重试次数。

产品门位于 build/slice272-declared-roster-delta-e283-b0R1w8：隔离重建当前P6已保存的r12提交边界；原生产r15不动。沿HTTP自动消费原作者答→原有有界修复→冷读，正在执行。此重建只作工程复现，不冒充当时保存的完整检查点；原件/旧失败保留。门未通过前不恢复P6。

## 产品门与原Run续行

product-result.json passed：HTTP消费原r12作者结果，在提交前返回ROSTER_WORKFLOW_DECLARED_PLAN_CHANGE_UNCHANGED；原有repairGeneration=3后继实际收到Native1830矿/75气和确切未变军表字段。冷读取一致、原r15字节不变，0Provider、0新Native对局动作。未重跑E282旧门。

原P6于2026-11-07T10:26:48.656Z使用新源码续原r15，PID7221，production-e283；真实后继/最终产物待观察，不能将本工程门算策略优化。
