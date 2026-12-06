# T27 / S272 / P3 r5 首支 Marine 的中央点见证

使用 R1-DS r5 隔离军表和 Plan v5。军表为 2000 矿／200 气，冻结 U71／C69／R48，地图 Standard D6-1，任务 Hold Position，部署 Gauntlet。完整 Teach 的问题限定为首支 Marine 整队在第二回合内到中央任务点 5。本次由 Codex 代实验编排在隔离副本执行，正常作者回交仍停在已记录的旧离线传输未决。

## 查证顺序

1. 复用已保存的当前 Setup 和地图部署原件，以完整 `stateRef` 初始化同一军表的私有首轮起点。玩家一使用顶部 `red-entry-1`，中央目标点为（27，18）。初始化未移动单位或建房。
2. 原生有限查询只允许指定 Marine 行动。对手只通过合法 pass 或必要阶段选择参与，其他单位位置和血量保持，未使用 Tech Lab。查询上限为第二回合、36 个状态和四个单位行动，先手分支由原生规则枚举。
3. 查询在 36 个状态内保存一条见证。第 1 回合移动阶段部署，突击阶段 Run；第 2 回合移动阶段 Move，突击阶段 Run。第二回合突击阶段，本 Marine 在原生控制查询中具备资格，隔离场景下中央点可判给玩家一。见证经过通向第二回合的玩家一先手判定获胜分支。玩家二获胜分支未完成，回执没有整体到达概率。没有执行这条见证的后续计分，也没有验证另一点同时受控。
4. 产品事实角色从同一回执视图读取范围与先手覆盖，再单批读取到达回合、阶段和四个动作。夹具首次将读取中间态标为已保存摘要。核对工作流证据后，只从读取断点继续一条结论回复。正式结论已是 `evidence_ready`，原生查询没有重算。

## 可用于 Plan 的信息

这条路径支持一个条件性安排。当首轮部署和后续先手条件与该见证相符，常规行动已经能给首支 Marine 提供中央争点的办法，可暂留 Tech Lab 给其他用途。若先手或现场条件变化，应重查当前合法行动。另一先手分支、敌方实际干预、双点目标、最快到达及实得分仍待证。

从写入工作单到保存回执约 309 秒。两条事实角色离线回应，零付费调用、零开局。军表与 Plan 原件未修改，作者采用、比较与终审待完成，P0–P6 维持 3/7。

- [工作单与绑定](../build/slice272-p3-central-arrival-L24ZdY/bounded-work-order.public.json) · [原生首轮准备](../build/slice272-p3-central-arrival-L24ZdY/native-setup.public.json) · [完整有限到达回执](../build/slice272-p3-central-arrival-L24ZdY/native-arrival.public.json)
- [事实角色首轮实际 Prompt](../build/slice272-p3-central-fact-return-izzSdk/fact-request-1.public.json) · [精确读取选择](../build/slice272-p3-central-fact-return-izzSdk/fact-reply-1.public.json)
- [读回后的实际 Prompt](../build/slice272-p3-central-fact-finish-MGJYlm/fact-request-2.public.json) · [事实代答](../build/slice272-p3-central-fact-finish-MGJYlm/fact-reply-2.public.json) · [保存的正式事实摘要](../build/slice272-p3-central-fact-finish-MGJYlm/fact-summary.public.json)
- [前一轮完整 Teach 和调度诊断](ticket-27-slice-272-p4-full-teach-central-admission-2026-11-22.md)
