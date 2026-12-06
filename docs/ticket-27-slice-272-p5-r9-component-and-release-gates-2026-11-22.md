# Ticket 27 / Slice 272 / P5–P6 — v9 装备汇总与准出条件

沿同一隔离 v9 的五域断点继续，正式 Core 执行剩余六个装备子工单并自动汇总。实际请求、脱敏回复、三个原件和当前 Builder 工件可复核。本轮 8 次 local Codex 回应包括一次目录定位、一次批读取、六个子工单结果，装备父级没有新增回复。未重跑已有五域。

- 组件用途与已购升级落盘 6 项。引用同一冻结数据的 Goliath、Medic、Marine 能力栏，核对 5 种已购升级及价格、适用对象、结算限制。战术收益仍有场景条件。
- 库存抽取覆盖 29 段。与前次逐段对照只有 4 段路线或触发文字有变化。它们没有新增库存断言。12 条保持逐字可在新请求找到，全部由当前 Builder 确定性核验。胜率及抽取之外的完整策略不在该结论中。
- 卡牌限制、实际分配、已说明取舍和机会成本各自通过真实子工单存档。父级共存 11 条。所选军表、Plan 和已有五域保持原样，冷恢复验证通过。

## 六域齐备后的真实准出读取

- 正式评估器读到 6 个已存审域和 0 个机械阻塞，仍返回不能准出。隔离分支的装备与对手审域没有绑定正式冻结对手披露原件。旧 r8 源库中已经定位到同源原件，存储地址通过核验，公开范围仅允许只知势力，`actualRosterKnown=false`、`actualRoster=null`。它还没有挂入本次 v9 工作流。
- 此分支的正式策略比较周期尚未开始，未有可供产品接受的比较结论和作者回交。局部先动对照不能充当已通过的策略比较。
- 离线验收稿仍保留首支 Marine 的初始测试说明“Test marker presence”。公开摘要确实描述了它的中央任务。正式生成产物须由作者重新写出实际用途，不能把这个隔离用 Plan 当正式对战产物。

本轮未改源码，未启动对局，未调用外部服务或发布。P0–P6 仍为 3/7。下一已定位的工程范围是同源盲写对手披露及受影响审域，正式策略比较、独立生成、完整报告、分组开局待完成。Wave3 保持 W3-10。

- [首轮装备请求](../build/slice272-p5-r9-component-closure-20261122/review-1.request.public.json) · [冻结规则送达](../build/slice272-p5-r9-component-closure-20261122/review-3.request.public.json) · [库存实际 Prompt](../build/slice272-p5-r9-component-closure-20261122/review-4.request.public.json) · [最新提取回包](../build/slice272-p5-r9-component-closure-20261122/review-4.reply.public.json)
- [父级 11 条检查](../build/slice272-p5-r9-component-closure-20261122/component_choices.result.public.json) · [冷恢复](../build/slice272-p5-r9-component-closure-20261122/verification.json)
- [正式产品准出条件读取](../build/slice272-p5-r9-component-closure-20261122/acceptance-readiness/product-acceptance-readiness.public.json) · [同绑定的盲写来源指针](../build/slice272-p5-r9-component-closure-20261122/acceptance-readiness/participant-source-pointer.public.json)
