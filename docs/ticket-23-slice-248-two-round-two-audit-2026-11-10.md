# 两局第二回合检查（T23 / Slice 248）

两局沿原v4房间继续；原军表、Plan、记忆、骰子历史、计数及费用均保留。终点为第三回合初始化，不进行第三回合普通行动。此文检查本回合实际执行和可见异常，不是全规则完备性证明。

## Daybreak：第二回合完成

第三回合初始化停在r114，比分1:1。第二回合63条记录均有回放一致结果。射击4个完整批次：Marauder Quad K12击杀1只Roachling；Marine1火箭弹0击杀、C14步枪击杀3只Swarmling；Marine2火箭弹0击杀。5个ranged_attack动作标签包含1次防守方伤亡选择，不能计作5次独立开火。无整单位被消灭，Native本轮击杀Supply得分0。

双方各控制一处任务点：Terran标记3（有效Supply4）、Zerg标记4（有效Supply5），各得1VP。第二回合Supply池双方8，第三回合初始化双方10。进场2、普通移动6、Run7；还执行了Creep Spread、Ventral Sacs、Wild Mutation、Go! Go! Go!、Roachling召唤、Adrenal Overload。回合末运输指示物确实派发了部署选择；有限摆放查询无结果后模型选择放弃，不能据此证明全域没有位置。

关键策略样例：r82的真实查询认为Swarmling的17号和4号模型可争夺标记5（前提是局面不变）；r86的C14批次恰好移除了17、4、6号。Supply仍为1，但触点资格丢失，所以回合末标记5无人控制。模型预测“后方模型仍能保住资格”失败；这是几何风险判断不佳，不是查询与计分口径不一致。完整条件和证据存于round2-audit/daybreak/control-loss-case.json。

待复盘的表述问题：r66召唤理由称Roachling Supply1，冻结卡和Native均为0，r82后续理由已使用0；r86防守方理由误称Rocket Launcher，实际是C14伤亡批次。两者没有改变Rules执行。7条队形unknown均为有限搜索未得结果，不应转写成全域不可达。记录中没有完整战略Plan替换；有持续反思和当前目标更新，不能称没有思考，也不能称已战略重规划。

运行异常：4次provider_transport_failed，另r94一次provider_worker_result_timeout。最后一轮先ECONNRESET，再等待worker约50分钟无完整结果；费用未知记录保留。原房续跑成功到r114，没有重新开局。长尾保留为性能排查资料，不把它计作规则器计算时间。

![Daybreak 第二回合后](../build/ticket-23-slice-248-standard-2000-aa-live-v1/restart-20261110-daybreak-r1-v4/screenshots/0698-r114-player1-choose_first_actor-complete-board-applied.png)

证据目录：build/systematic-repair-20261110/round1-restarts/round2-audit/daybreak/。当前未见新明确非法执行或回放不一致；不据有限审查声称所有策略、所有Rules都已验证。

## Daelaam：第二回合完成，但回合末发现一项规则缺陷

第三回合初始化停在r156，比分1:1；第二回合91条记录全部回放一致。7个完整射击批次、1次冲击和2次近战；Artanis成功冲锋Marauder，Adept另一次冲锋失败。Goliath主炮移除1名Zealot，Artanis近战移除1名Marauder；没有整单位阵亡，所以双方击杀Supply得分0。双方各有1点任务分。Supply池从第二回合8增加到第三回合10，未上场的预备队仍保留，不能以未上场推断增援流程未执行。

**确定的High：Shade被错误地允许供任意友方Adept使用。** r68/r89/r90分别由Adept-6/7/8创建三个Shade；r150正确移动Adept-6，r151和r152却仍移动Adept-6，连续借用了其他两队的token。来源绑定本来正确，消费菜单生成错了。计分在r147完成，不受这两次后续移动影响；r151起的位置结果不能作为有效策略经验。

修复已完成同产品工程验证：三个token仅对应三支原创建单位；Room拒绝异主使用；真实Scene队形查询→Preview→Confirm→Native Apply→冷恢复只消费一次；放弃剩余机会后正常进入cleanup后继，签名回放匹配。并补上“Shade充当领队”的全底盘范围与连通性，采用单位特性的3/4寸；不再只检查真实领队离Shade3寸。额外4项明确几何反例通过。此次0真实模型、0原房改写。详[Shade修复与验证](ticket-23-slice-248-shade-source-and-leader-2026-11-10.md)。

![Daelaam 第二回合计分后、Shade错误前](../build/ticket-23-slice-248-standard-2000-aa-live-v1/restart-20261110-daelaam-r1-v4/screenshots/0892-r147-player1-score_mission-complete-board-applied.png)

截图中的Protoss单位仍显示纯色底座、缺少单位头像，记录为Medium展示问题；Native单位身份和模型数量仍在。未把它当作规则执行失败，也未在本轮扩展UI修复。

当前原房仍保留r156暂停和旧Rules绑定。没有把新规则静默塞入旧房；后续须从受影响边界显式版本化恢复，再继续模型选择。r150原摆放全体在Shade范围内；最早已确认错误动作r151。

运行记录另有r92一次传输失败，后续已恢复，没有持续停机。查询共26次队形exact、58次实例化exact；一次deferred是未即时实例化，不等于执行成功。公开计划目标有更新：Marauder向中央争点并保留火力；Artanis冲锋；Zealot撤离已知火力；回合末Shade重摆。它们是战术目标/反思，不等于整份开局战略Plan重写。其中文字“阻止本阶段Quad K12射击”出现在Marauder已射击之后，应作为时序判断错误供复盘，不是工程自动篡改事实。

证据目录：build/systematic-repair-20261110/round1-restarts/round2-audit/daelaam/。回放一致仅证明执行可重现，不能证明规则实现必然正确；本次Shade错误正是反例。


## 复盘下一步

F3原SkillOpt适配与F4数值检索/实际Planner消费工程记录已完成相应边界，详同日research目录报告。F4执行1个隔离Native，外部回复注入、0真实学习模型。下一F5主动探索和独立评价，之后F6统一四路产品入口、F7真实效果比较；四路完整验收仍0/4，T23仍33/36，余248/249/250。
