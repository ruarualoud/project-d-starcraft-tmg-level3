# Ticket 27 / Slice 272 / P2–P5 — Plan v9 计分复核与证据导航

从隔离 Plan v9 真实提交点调用正式终审调度。Builder 与生成条件就绪，调度生成六审域。此隔离分支未继承原 r8 的六域准出记录，复用结果为零。仅实际执行计分审域，其余 11 个审域及原子子工单未执行。

## 重复导航的来源与修复

计分审域已拿到当前修订的证据目录，正式请求首先将它投影成已登记的紧凑导航。后续审域过滤又把这个导航推到背景包 `#89 /inputs/decisionEvidenceDirectory`。实际一次读取只得到另一个地址 `#87 /entries`，仍无可选择的来源条目。

在 `packages/roster-strategist/roster-workflow-correction-context-v1.mjs` 的 `focusRosterDomainReviewRequestV1` 中，保留已登记、编号和内容地址匹配、正文未读的紧凑导航。完整审域背景、旧修订、未登记或非紧凑目录仍走原路径。导航依然不充当读资格或事实授权。未改规则、Plan、复核标准及旧请求恢复。

## 对同一审域的一次验证

1. 实际首轮 Prompt 直接提供 `#87 /entries`，少一层导航，背景包仍存在。当前例首轮结构化请求 JSON 从 216,583 字节增至 218,772 字节，本次没有测量服务商 token 或时延。
2. 第二轮实际选中两个当前来源，按编号读取五条控点原生字段和完整对照条件，全部读取成功。项目未重算路线、重建房间或结算任务分。
3. 以计分复核角色一次代答，结果保存为 `conditional / future_condition`。控点读数仍是 Cleanup 条件预测，累计目标依赖实际双点控制，当前无实得分。正式 Core 将短句柄映射回计分审域，冷读同一结果。未准出 v9。

第一次实验停止于重复导航的下一份准备请求，保留该失败证据。修复后只验证计分工单，从同一终审准备状态开始。三次离线回复分别是目录读取、批量原件读取和复核结论，零付费、零动作、零建房，11 个兄弟工单和原检查点未改。

- [正式终审核准入与六域结构](../build/slice272-p5-r9-review-admission-20261122/review-admission.public.json) · [修前实际多读一层](../build/slice272-p5-r9-review-admission-20261122/scoring-review/double-navigation.public.json)
- [修后首轮完整脱敏 Prompt](../build/slice272-p5-r9-review-admission-20261122/scoring-review-compact-fix/review-1.request.public.json) · [目录读取后的请求](../build/slice272-p5-r9-review-admission-20261122/scoring-review-compact-fix/review-2.request.public.json) · [原件送达后的请求](../build/slice272-p5-r9-review-admission-20261122/scoring-review-compact-fix/review-3.request.public.json)
- [实际答复](../build/slice272-p5-r9-review-admission-20261122/scoring-review-compact-fix/review-3.reply.public.json) · [计分复核结论](../build/slice272-p5-r9-review-admission-20261122/scoring-review-compact-fix/review-result.public.json) · [读链对照](../build/slice272-p5-r9-review-admission-20261122/scoring-review-compact-fix/scope-and-navigation.public.json) · [冷恢复](../build/slice272-p5-r9-review-admission-20261122/scoring-review-compact-fix/verification.json)

P0–P6 仍为 3/7。地图、反制／连续性及其余审域的正式处理、策略效果、独立生成、最终报告及分组开局仍待。Wave3 主线保持 W3-10。
