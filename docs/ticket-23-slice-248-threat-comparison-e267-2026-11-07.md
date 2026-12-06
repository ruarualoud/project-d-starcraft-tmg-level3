# E267：比较性威胁理由不等于零威胁

T23/S248，同时服务T27/P6完整产品对局。known原r117四份Action回复被同一词法误拦，旧请求与费用保留。

验收行为：模型可以认为某备选“威胁并不更低”；明确否认已查得射击范围的事实仍应纠错。共享函数claimsNoIncomingStationaryThreat收窄no/zero的修饰语，不通过自由跨词匹配将no better/no meaningful/no more than转成零威胁。Planner、Action、队形与资产选择均调用同一inspectStarcraftTmgFormationThreatClaimsV1。模型语义/工具事实/Native合法性不改。Action v71和Planner v43仅开放已有保存答本地重验，不清历史。

失败原件与范围：build/slice248-threat-comparison-e267-QxreSB/input.json为原回复和实际关系图；red.json复现rejectedAlternatives[3]误拦，green.json已保留原全文通过。remaining-claims-result.json八例通过，其中真实武器范围否认仍拒绝。首版反例夹具用selectedReason且无option facts，不能计比较表达已验，修为真实rejectedAlternatives.reason消费者后一次通过。

产品门：product-gate.mjs复制原known r117真实数据库，保留末级runId；HTTP drive复用原答→实际Native Run→后继暂停→冷读，禁止外部模型。正在运行，未将helper通过当完整产品准出。失败时原房/历史/费用不变；已通过边界存档后只续未过项。

当前三场共享工程暂停；非实际DS额度耗尽。实现已修改、局部门已过、产品恢复门尚待。终局0/5，不宣称策略改善。

## 工程结果与真实续行

result.json通过：实际HTTP保存答消费，选择不变，r117→118真实Native Run；后继paused，两个Provider物理请求数65/124未变，原文件摘要不变，SQLite重新读取保留原safeOutput/outputHash/usage/纠错次数。仅一个新Native动作，未重新购买答复。新源码SHA256 2f020ef9e903659202316ba4c89edf637fddab69c1725d9ef555a0484e39dcf1。

原DS232、K349、known117已同版恢复，详情matrix/e267-restart.json。E252余验也通过并恢复Daelaam原r2生产。真实后继另观察；终局0/5。
