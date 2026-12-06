# T23/S248：终局分支历史与 Skill 引用导出修复

2026-11-10。原房 repair-20261109-r1-daelaam，权威终局 r448，第5回合，6:2，player1 胜。本次不重打、不调用新模型、不清旧账。

## 原因与修复

1. 导出器把每个 Native 变化都当成新模型动作，要求448条bot trace；实际有446条连续trace（r2–r447），前两步是fork-provenance已明确记载的合法初始化回放。新增 terminal-decision-history-v1.mjs，用原公共Native回执逐项绑定两步前缀；标记 replayed_prefix、不计为新策略决策。其余缺失、重复或不符仍报错，未造模型记录。
2. hosted-bot-seat-runtime 的 strategySkillRefs 来源是 intent.skillsUsed，即模型语义ID；导出器却只接受id@hash，并要求引用全部加载Skill。现在 bindDecisionStrategySkillRefsV1 由本席冻结typed refs绑定版本，区分模型声称使用的子集与可用Skill清单。未知ID、hash/version冲突、重复仍拒绝；不会把加载当使用，更不把模型自报当因果证明。

## 影响范围

- serve-ticket-23-slice-248-agent-agent-web-v1.mjs：读取完整存储历史，分类前缀后调用原导出。
- terminal-decision-history-v1.mjs：原件完整性及来源分类。
- live-match-evolution-export-v1.mjs：有提供来源时纳入导出身份，旧未提供路径不变。
- player-view-trajectory-v1.mjs：每步decisionOrigin；语义Skill引用由冻结版本解析，另存availableStrategySkillRefs及agent_reported_not_causal_proof。

不改变游戏规则、骰子、地图、原始Plan或模型Prompt。原记录只读，导出新增材料不覆盖原回执。

## 一次定点验证与实际恢复

证据目录 build/systematic-repair-20261110/daelaam-terminal-history：
- red-result.json：复现旧448/446误判。
- green-result.json：448 Native /446 trace /2已绑定前缀，缺失后缀、错hash与重复均拒绝，0模型/0原房写入。
- skill-refs-red-evidence.json：真实产品在第3步遇到compact strategy Skill reference is invalid。
- skill-refs-green-result.json：446条真实引用一次通过，子集/空引用不强制扩成全部；错误引用仍拒绝。
- resume-skill-refs.json：原r448终局导出恢复，不发模型决策。

实际外层编译已越过原r2/第3步失败；仍在继续完整448步Native Replay与写出。尚未得到完整summary，不宣称导出最终通过。最终状态读原房 terminal-export-progress.json 和 training/summary.json；不得因旧failure.json再启动第二个导出。

下一步：导出完成核对summary及头三步来源；随后其他仍在跑的房间只在动作边界加载这一导出修复，保持原房/旧费用。T23仍33/36，剩248/249/250；T27 5/6，P0–P6 3/7。


## 2026-11-10 达拉姆终局报告收口

原房r448已完成训练导出，但最终报告把446条席位动作与448条含初始化前缀的总变更直接比较，错误停止。新增 `inspectTerminalActionAccountingV1` 使用真实决策历史逐步核对：446条席位动作＋2条带原回执、forkPrefix和replayedWithoutProvider来源的前缀＝448条；缺来源、错误席位计数或伪造前缀回执仍拒绝。

实际448步记录定点验证后，原终局经正式外层runner续起并退出0，report.ok=true；原training/summary.json逐字节不变，未重跑导出、未调用模型或再执行游戏动作。最终第5回合6:2，645次历史调用、记录费用¥162.654994未清零。证据 `build/systematic-repair-20261109/four-room-rewind/daelaam-terminal-count/result.json`。

只读监控将progress.complete误当非completed另有显示缺陷，现同时识别已存在两枚举，并仍要求driver_completed且进程退出；真实红例stopped→completed通过，只重启监控。其余原房未因此重启。
