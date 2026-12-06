# E14：恢复已有局部纠错协议的优先级

T27/S272，P2/P5。定点工程门已过；真实局部纠错待结果，不代表模型问题已收敛。

## 定位

D r23最新Teach允许保留条件性控点意图、不要求整场证明，却仍将“整队到达并同时守住两点”标必要事实；作者照此保留并未指定后继。该问题混合了当前可查的路线/底盘事实与未来联合行动/敌方反制结果，不能由Host用关键词删问或统一改成future_condition。实际Plan还保留“卡牌仅槽位”的错误说法，不能因为停止查路线就整体通过。

代码存在另一个明确接缝问题：`prepareRosterStrategyRepairRequestV1`先调用完整作者命令；对一个形状完整、仅缺下一步的决策，完整命令已返回，后面的现成局部`repair/authorize_inquiry/replace_decision`分支永远没有机会执行。局部修改因此重新要求填写整个下一决策。修复只调整该明确窄条件下的优先级，其余作者任务仍用当前命令，不增角色。

## Producer / Consumer 与不变量

- Producer：原产品read-role保存的结构化纠错错误及完整、合法形状的原回复。
- Interface：已有局部semantic repair，模型明确选问题编号补丁、授权查询或替换决策；Host只应用所选字段。
- Consumer：同一read-role原schema、来源、分类/下一步验证；随后同一Product Run父级处理/复审。
- 无相关错误、原回复形状不完整、没有保留问题账：回现有完整作者命令；不能用窄协议补造基线。
- 旧请求按旧合同解码，不改已付费原件。未被补丁命中的问题、军表、Plan及必要未解状态保持；局部修订不批准事实、策略或发布。
- 保持必要事实且仍无下一步必须继续拒绝；不能以“模型返回了”关闭问题。真正的能力缺口仍由作者显式交回，不制造Native结果。

## 工程准入

使用D原r23/e4667和d2813e08回复作为实际基线。隔离同产品Run先复现完整命令抢占，再用明确标记的注入补丁验证：仅一个问题的分类/理由改变、其他问题保留、父级收取原始问题、冷打开不重放；另注入原样保留necessary_fact确认仍拦截。0真实Provider/Native/生产写。通过后才考虑一次真实局部纠错；不启动对局，不恢复B/C。

## 工程结果与实际入口

- `build/slice272-local-repair-e14-1Mddk5/result.json`：实际Product Run仍选择version3完整作者协议，而非既有version2局部修复。首份aSTn5i也失败，但断言被产品错误捕获，随后仅改报告位置保存确切协议，未改生产。
- 生产仅改变`roster-workflow-semantic-repair-v1.mjs`优先级：只对形状有效、恰一个决策且有问题账、错误全部为`strategy_required_work_has_no_next_step`的作者请求使用既有局部协议。其他路径不变。
- tsw0iv已完成同产品局部回复，但夹具把结果封装的value漏读；定点修正后gkAHeB一次GREEN，两个明确注入回复分别验证返回和保持未解的拒绝，原问题与其余分类、草案、费用不变，冷恢复不重放。没有Native或真实Provider，不宣称模型策略正确。
- 真实D原r23一次请求由相同`product.openDecisionWorkflow → run.resumeRoleCorrection → run.advance`发出，收到一份回复后暂停派发。PID23482，日志`build/slice272-product-generation-v645-SHfF8N/runtime-e14-local-repair-1793300123150.log`。未重建工作流或房间、不清失败历史；后续查原句柄，不因观察超时重启。

这次设计采用codebase-design的小Interface原则：原字段补丁复用原校验和持久化，不新增另一条规则/实验执行器。harnessLoopUsed=true，harness_optimizer/fact_probe；无UI/实战/训练真值更新。原P0–P6目标和正式计数不变。

## 真实结果与下一接缝

一次请求已结束：`2d873980…` / 回复`b9d4854a…`，106304 units，Provider9887ms。局部协议实际被使用，作者输出authorize_inquiry，r23/e4679，原稿保持；原问题/其他两个分类保留，新调查仅ready，Native未执行。这不是完整通过：作者把原round2联合控点问题改用current_state/marker_control求证，且推测bounded_arrival_control支持四队。

源码`pregame-bounded-arrival-control-v1.mjs`实际只接受一个unitId、一个domainId、一个markerId，throughRound必须等于当前快照轮次。完整工具描述已有这些参数，但精简作者/Teach能力摘要没有；E13仅补旧proofScope，旧scope本身未表达该单值范围。下一修复应同源保留已有参数选择器/时间限制到摘要，不再另写一套工具语义。源问题保留、不重标签为已答；新调查在方法单步核对前不执行工具。
