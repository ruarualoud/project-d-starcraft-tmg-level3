# T27 / S272 / P4–P5 旧传输对账、局部复核和中央路线采用

从 r5 的真实隔离产品断点继续。军表 2000 矿／200 气，Standard D6-1、Hold Position、Gauntlet。完整 Teach 及中央到达的 Native 回执沿用原件，未重算时序。

## 对账和职责边界

1. 旧离线作者在进适配器后的本地断言导致 transport 未决。对账使用该请求、派发键、上下文、源代码指纹及已退出的本地回执。实际外部调用和完成回复均为零。控制器拒绝了不匹配的请求和标明已有外部调用的样本。正确观察把 pending 存进历史，保留旧失败、superseded 状态、计数及来源；正常 Run 冷读后仍一致。
2. 正常产品调度派发初始策略作者。作者按需读取完整 Teach 与原生事实摘要。代答误用了 Teach 的问题分类字段，原错误回复留档。局部纠错只更新原问题编号的知识状态和决策用途。作者保存留案，继续保留预算、常规争点路径及 Tech Lab 灵活性，未覆盖的先手和现场阻断明确为未来条件。
3. 在局部留案复核入口复现提前派发六域终审。原条件把仅共享角色名的复核也视为正式审域。修复后按当前版本的真实正式审域身份推进终审。定点复核三个检查分别核对备选取舍、证据前提以及保留未测条件。三项通过，局部阶段六域提前派发数为零，正式后继为完整 Teach 后的作者。
4. Teach 后的作者实际读取中央点原生证据及事实摘要，保存 r6／Plan v6。变更只涉及计分路线；军表、预算、风险上限和其余 Plan 内容保持。r6 冷读成功，仍处于 draft。

## 实际策略变更

| 方面 | r5 | r6 |
| --- | --- | --- |
| 中央目标 | 等待合法到达见证，具备两点条件时采用累计目标 | 采用原生回执的一个条件路径。玩家一赢得通向第二回合的先手判定、同入口且无人干预时，首支 Marine 经部署、Run、Move、Run 到中央 |
| 路线变化时 | 先保己方点并考虑同侧边 | 真实先手、敌方或队形与见证条件不符时先查当前菜单。仅当 Tech Lab 的合法额外移动可改变控制或补位时采用，再考虑边点 |
| 证据范围 | 双点与分数是目标 | 仍保留双点、其他先手和实得分的不确定性。未将有限见证解释为普遍最优 |

本次代码变更仅涉及工作流传输对账和领域终审调度。验证限定离线同产品入口；付费模型、开局与生产保持暂停。七项正式验收仍为 3/7，完整策略比较、r6 六域终审及实战待完成。

- [原离线观察与对账回执](../build/slice272-p5-retired-offline-resume-JF1b0I/host-observation.public.json) · [对账和冷读](../build/slice272-p5-retired-offline-resume-JF1b0I/verification.json)
- [恢复后作者实际请求](../build/slice272-p5-retired-offline-resume-JF1b0I/author-request-1.public.json) · [读回](../build/slice272-p5-retired-offline-resume-JF1b0I/author-request-2.public.json) · [定点纠错请求](../build/slice272-p4-central-owner-finish-Rv15pU/author-request-3.public.json) · [留案结果](../build/slice272-p4-central-owner-finish-Rv15pU/author-stage-result.public.json)
- [修前提前排队证据](../build/slice272-p4-retention-review-mTtl5O/premature-domain-jobs.public.json) · [修后局部复核 Prompt](../build/slice272-p4-retention-review-scope-gFne2i/review-request-2.public.json) · [三项检查](../build/slice272-p4-retention-review-scope-gFne2i/independent-review-result.public.json) · [有序后继](../build/slice272-p4-retention-review-scope-gFne2i/verification.json)
- [Teach 后作者首轮请求](../build/slice272-p4-after-teach-adopt-oVmloK/author-request-1.public.json) · [读回事实](../build/slice272-p4-after-teach-adopt-oVmloK/author-request-2.public.json) · [采用和理由](../build/slice272-p4-after-teach-adopt-oVmloK/author-reply-2.public.json)
- [r6 军表及完整 Plan](../build/slice272-p4-after-teach-adopt-oVmloK/draft-after.public.json) · [联合来源、保存与冷读](../build/slice272-p4-after-teach-adopt-oVmloK/verification.json)
- [所用 Native 中央路径与事实摘要](ticket-27-slice-272-p3-r5-central-arrival-witness-2026-11-22.md)
