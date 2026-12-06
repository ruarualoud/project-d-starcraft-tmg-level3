# T23 / Slice 248 · 第三回合续跑与两处恢复接线

2026-11-11（北京时间）。目标：两局继续至第四回合初始化，随后审查第三回合。原签名历史、费用、模型原回复保留。

## 版本化恢复边界

Daybreak 从原v4 r114继续；达拉姆从原v4 r149恢复，排除后来已证明异主Shade消费错误的r151/r152及后缀。新目录本地revision从0计，不是新开局。共享历史边界恢复合同核验匹配绑定/签名；记忆仅引入该边界以前记录，另一席不读越界后继。未静默改原房的规则身份。

当前目录：
- build/ticket-23-slice-248-versioned-charge-room-forks-v1/daybreak-shade-runtime-20261110
- build/ticket-23-slice-248-versioned-charge-room-forks-v1/daelaam-shade-r149-20261110

监控与启动记录：build/systematic-repair-20261110/round1-restarts/{run-status.json,status.html,round3/}。两个driver均设置checkpoint-after-round-initialized=4；监控30秒读取，聊天推送尚不可用。

## Daybreak 原付费Action误拒

实际纠错回复已经承认Corpser位于敌方火力带；同句另说任务点距离 beyond one Move。旧检测器把beyond与任意位置的fire词拼接，误判为宣称离开射程。

修改：逃离措辞必须修饰同一分句中的火力对象，不能跨逗号、句号或转折；保留实际零威胁错误的拒绝，并补incoming修饰词。共享Planner/Action规格版本更新。

证据：build/systematic-repair-20261111/daybreak-threat-clause。真实原句红灯；原句与明确虚假安全反例通过；最后incoming反例单独补验通过。product-local-replay.json实际Room/LegalSpace一致→原付费Action本地消费→Preview/Confirm/Apply→r3到r4（隔离内存），4项通过、0新模型；原房随后用同代码继续。此前夹具缺依赖、错误字段和版本未更新的失败各保留。

## 达拉姆缓存查询回复重复消费

有限摆放搜索四次未找到候选；第五条Planner请求命中旧失败缓存。旧代码只给真正执行查询的Planner登记消费身份，未登记缓存命中。格式版本变更后，这条已经反馈失败的付费回复再次被恢复选择器选中，重复失败且没有发出新模型请求。

修改：新增统一placementSearchConsumptions，同时覆盖原查询与缓存命中；旧记录由原模型语义经同工程编译转换，与保存的计算参数和求解器版本精确匹配。只排除已消费回复，不删除旧失败、不清计数、不修改军表/Plan/模型回复，也不把有限搜索失败说成全域不合法。保持既有无进展停止边界，不强制模型放弃摆放。

证据：build/systematic-repair-20261111/daelaam-cached-search-replay。
- selector-red.json复现旧缓存回复被版本升级误选。
- product-remaining.json前两项通过原Room/动作空间身份、修后选择器；后续夹具失败。
- successor.json第一项实际外层decide从原停点进入新Planner→Action完成，2份注入回复、0真实模型、0队形重算；历史回复、失败查询及纠错数保持，序列化状态冷读一致。
- 冷启动余项现已通过（本轮用户明确先修好达拉姆）：按实际构造合同补齐夹具 spatialQueryPort.query，外层 decide 从已序列化结果恢复，0模型、0查询、0状态修改。cold-result.json 保存通过证据；前述夹具失败保留，不重跑已通过检查。

此前猜测Shade几何缺口的候选修法未证实，已撤回；诊断两次都没有返回候选，不构成全域不可摆放证明。资料在build/systematic-repair-20261110/shade-solver-token-boundary，不能用作合法性结论或训练真值。

## 影响面与限制

修改集中于共享恢复边界、版本化记忆回交、Planner/Action句法事实范围、已消费查询选择。未改本轮策略偏好或加入收益分数。F5的可选策略程序没有加载到这两局。

Daybreak最后一个已观察长尾动作从r9到r10约7分钟；确已成功落地，不能称性能达标，也不能凭一个样本归因于本次修复。留给后续分段耗时分析。

两局第三回合结束审查尚未到停点。T23仍33/36，余248/249/250。无新代理、K3、安装、清理或Git提交。
