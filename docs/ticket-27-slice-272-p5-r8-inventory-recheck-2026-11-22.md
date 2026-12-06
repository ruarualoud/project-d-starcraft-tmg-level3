# Ticket 27 / Slice 272 P5 r8 局部澄清复审

从 r8 冷恢复接续。 r7 的原生中央路径、军表、地图、规则冻结和审核历史保持其原始身份。

## 产品回合

| 环节 | 实际输入与结果 |
| --- | --- |
| 比较作者 | 读取 r7 原决定和复核及 r8 Plan。保留中央首队优先常规路线，Tech Lab 只在合法且能改变控制或补位时使用。 |
| 独立比较复核 | 从目录找到原生见证，读取第二回合突击到达、首支部队符合要求及先手分支。玩家一先手有见证，另一先手尚未完整探索。三个局部审核结果支持当前保留。 |
| Teach | 定点读取 r8 摘要和计分路线。军表、分工及条件触发保持一致，未提交新修改提案。作者决定在 Teach 结束后才入队。 |

- [比较作者实际请求](../build/slice272-p5-r8-review-admission-IJRbXg/role-request-1.public.json) · [作者决定](../build/slice272-p5-r8-review-admission-IJRbXg/role-reply-1.public.json)
- [复核的真实读取和原生证据](../build/slice272-p5-r8-review-admission-IJRbXg/role-request-4.public.json) · [三个复核结果](../build/slice272-p5-r8-review-admission-IJRbXg/role-reply-4.public.json)
- [Teach 实际摘要读取](../build/slice272-p5-r8-review-admission-IJRbXg/role-request-6.public.json) · [Teach 结果](../build/slice272-p5-r8-review-admission-IJRbXg/role-reply-6.public.json) · [产品后继](../build/slice272-p5-r8-review-admission-IJRbXg/verification.json)

## 终审结果

- 作者确认沿用 r8 后才派发六域。库存抽取覆盖29段，12条明确陈述均由产品与原生军表逐项比对。新增五条是 Marine 小编制2队、大编制1队、Goliath 2台，以及两支小编制分别未购和已购 Rocket Launcher。r7 的分组歧义在 r8 关闭。
- 公开摘要也是其他审域实际收到的内容，因此当前复用机制没有直接把 r7 审核结论算作 r8 已通过。其余审域以 r8 输入各自重新保存意见，原生计分、地图、规则和中央见证全部沿用。连续性在部分审域尚待汇总时，只检查自身的 Plan 一致性。
- 比较、Teach、作者、库存与其余审域共21次离线代答，其中包括目录、原件读取以及各职责的最终应答。没有新测量、网络调用、付费模型调用和对局。

| 审域 | 复核结果与证据 |
| --- | --- |
| 装备 | [两项定点复审](../build/slice272-p5-r8-inventory-closure-KfMSYu/verification.json) · [现版库存抽取实际请求](../build/slice272-p5-r8-inventory-closure-KfMSYu/role-request-3.public.json) · [抽取回包](../build/slice272-p5-r8-inventory-closure-KfMSYu/role-reply-3.public.json) · [原生对账12项](../build/slice272-p5-r8-inventory-closure-KfMSYu/evidence-1.public.json) · [汇总](../build/slice272-p5-r8-final-reviews-Je7C5u/evidence-component_choices.public.json) |
| 计分 | [读取冻结计分和路线证据的角色包](../build/slice272-p5-r8-final-reviews-Je7C5u/role-request-11.public.json) · [条件计分结论](../build/slice272-p5-r8-final-reviews-Je7C5u/evidence-scoring_and_timing.public.json) |
| 地图 | [部署与路线条件](../build/slice272-p5-r8-final-reviews-Je7C5u/evidence-map_and_arrival.public.json) |
| 交战 | [损失预算和实战边界](../build/slice272-p5-r8-final-reviews-Je7C5u/evidence-combat_and_losses.public.json) |
| 对手 | [盲写对手仍仅有势力信息](../build/slice272-p5-r8-final-reviews-Je7C5u/evidence-opponent_and_counters.public.json) |
| 连续性 | [同版军表及条件触发](../build/slice272-p5-r8-final-reviews-Je7C5u/evidence-plan_continuity.public.json) |

各阶段目录中的有序脱敏请求和回复可以对照阅读。每次 Native 证据引用仍保有原回执及其适用条件。

- [军表和 Plan r7→r8 逐字段对照](../build/slice272-p5-r7-author-return-PjnKXZ/plan-before-after.public.json)
- [各审域保存状态及实际调用次数](../build/slice272-p5-r8-final-reviews-Je7C5u/verification.json)

## 隔离产品准出和冷恢复

正式接受请求返回 HTTP 200，磁盘保存了军表、Plan v8 与六域审核收据。军表为 2000 矿、200 气。用全新产品实例只读获取，仍返回 accepted，军表和策略正文与 r8 完全一致。首次验收脚本误把草案哈希当成准出哈希，实际产品已经保存成功。冷读验证确认准出将 Plan 状态从草案改为 active 并重算哈希，收据保留草案哈希；没有重发接受请求或再执行审域。

- [已准出的脱敏军表与 Plan](../build/slice272-p6-r8-cold-accepted-Z3fxoJ/acceptance.public.json) · [冷恢复与六域收据](../build/slice272-p6-r8-cold-accepted-Z3fxoJ/verification.json) · [首次准出响应及验证脚本误断言](../build/slice272-p6-r8-isolated-release-XF8vUM/verification.json)

这是同产品链路的离线工程产物。比较收据记录的是经审核的原案保留，策略提升未证。供应商独立新生成、整套子项目准出、约定分组和对局仍待，整体 3/7。
