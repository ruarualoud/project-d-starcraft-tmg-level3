# F6 统一复盘产品工程记录

Ticket 23 / Slice 249。当前四路整链4/4，RW/RS/RMV/RH均已通过；RH完成双席交替共8个方法阶段及两次独立评价、选择、冷恢复和整包回滚。Ticket23仍33/36，剩余248对局、249复盘、250汇总。此文记录本次代码及工程证据，不宣称模型策略效果。

## 产品流程

冻结注册材料 → 选择RW/RS/RMV/RH → 方法子断点 → 整包候选 → 独立Native评价 → 保留或选择 → 交换学习方 → 整包注册/冷读取/回滚。RW为WikiSkill，RS使用固定版原SkillOpt，RMV为Memento2加VISTA，RH按Wiki、SkillOpt、Memento2、VISTA顺序组合；两席的学习范围隔离。

## 已通过项

|交付|证据（build下）|结果|
|---|---|---|
|Wiki子结果与联合资产|ticket-23-slice-249-f6-wiki-handoff-v1/result.json|2项|
|冻结Memento检索实际进入Planner/Action/Native|ticket-23-slice-249-f6-frozen-memory-v1/result.json|3项；1隔离动作|
|训练反馈与冻结/冷恢复|ticket-23-slice-249-f6-training-product-v2/result.json|2项；1隔离动作|
|认证/安全Provider/用户Key/冷读|ticket-23-slice-249-f6-web-provider-v1/result.json|3项|
|跨Host互斥、来源与地图域隔离、异常历史|ticket-23-slice-249-f6-boundaries-v1/result.json|4项|
|正式Registry整包注册/跨席拒绝/冷读取/Host消费|ticket-23-slice-249-f6-publication-v1/result.json|3项|
|浏览器真实建立→运行→边界暂停|ticket-23-slice-249-f6-web-v1/browser-result.json|2项，桌面/手机|
|CLI读取同一浏览器断点|ticket-23-slice-249-f6-web-v1/cli/result.json|通过，0重复执行|
|移除旧合成控制台后的页面呈现|ticket-23-slice-249-f6-web-ui-v2/browser-result.json|2项；仅读旧断点，0新调用|
|VISTA错误配置在任务创建前拒绝|ticket-23-slice-249-f6-vista-registration-v1/result.json|红绿完成，2项|

所有学习工程验证均为0真实模型费用；注入仅用于外部模型回复，Native执行与存储为真实产品。原有已经通过的门不重复运行。上述数量不得与四路整链的Native数相加当作唯一总动作数。

## 四路整链

- RW已通过：2隔离Native，完整后继、冷读取、跨路线拒绝和整包回滚。result.json旧error字段残留首轮错误，legacy-minimum-failure.json保留原失败；最终status及checks为passed。未重复运行。
- RS已通过：原SkillOpt提交ccfdcdf7ab50456e2556200499f2bccf1e1b43b2；1epoch/1step工程配置，候选不改善保留基线；计5隔离Native（原优化器3、外部评价2）。
- RMV已通过：真实Memento反馈→VISTA观察/保留→独立Native评价→冷恢复/回滚。外部统计2动作，训练动作另存trainer记录。该运行开始于新增来源守卫前；守卫有单独同产品通过证据，不伪称本路线重跑了新守卫。
- RH已通过：前三阶段完成后，VISTA开发与内部选择数据同源导致拒绝。修正为Daybreak开发、Daelaam内部选择、另一独立来源最终工程评价；原父记录、handoff和失败另存，未执行的VISTA配置显式修正，前三阶段candidate/evidence不变。这是隔离验收夹具修正，不冒称真实生产状态迁移。两席均完成评价并保留基线；外部执行器记录10个Native边界，Memento训练动作另存trainer记录；共6份语义Provider注入、0真实模型调用。完整结果在f6-four-routes-v1/RH/result.json，冷恢复没有重发或重做Native。

来源隔离缺口亦从产品入口修复：新任务创建前验证VISTA开发/选择互斥，而非付费执行到VISTA才发现。

## 网页证据

![桌面复盘](../../build/ticket-23-slice-249-f6-web-ui-v2/01-desktop-current-checkpoint.png)

![手机复盘](../../build/ticket-23-slice-249-f6-web-ui-v2/02-mobile-current-checkpoint.png)

截图中的控制权提示来自验收房间重新打开后的旧席位状态；本次余项只读取复盘断点，没有执行棋盘动作。旧Ticket20合成四轨迹控制台已从正式入口移除，保留为显式Legacy开发导出。

## 变更边界与剩余工作

产品改动位于strategy-skills的统一编排、方法适配、来源分区、HTTP、原SkillOpt租约、online Registry，以及slice249 Host/RoomRouter/Native分支/Memento训练入口；网页增加LearningProductPanel并统一客户端请求。原对局Rules、策略prompt、军表及原房计数未改。

Expo两次构建分别对应两版前端改动，均通过。全应用TypeScript检查未通过：已有副官类型/依赖类型及旧房间轮询nullable问题仍在，不将工程验收冒称全仓typecheck通过；见f6-boundaries-v1/typecheck.log，未做无关重跑。

本版VISTA是有界声明式查询/条件策略程序，并非原作者任意Python策略框架；Memento当前为聚合数值特征，不等同完整视觉空间理解。保留这些方法适配差异，F7需检验真实效果。

尚未注册真实生产学习定义，F7未调用。两局完成后先检查终局导出/明确工程污染区间，再固定开发、选择验证、最终评价来源。新评价走同产品完整对局，短窗口不用于证明整局胜率；无提升可以保留原版，不强造赢家。模型公开理由可入报告，hidden chain of thought不导出；Host确定性续步不冒称模型战略判断。

监控每30秒更新两局状态及run-status-events.jsonl，当前没有可调用的聊天唤醒接口，不能保证异常后自动唤醒本会话。未建立假定有效的提醒任务；会话运行期间继续检查。
