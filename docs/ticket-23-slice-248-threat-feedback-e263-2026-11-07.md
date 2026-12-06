# E263：Action 威胁事实纠错漏传

## 实际停止
已知敌军组原房r68，三次真实DS Action均宣称选定Swarmling队形位于所有Marine静止射程外；原队形回执却明确列出marine_3的Rocket Launcher当前回合静止威胁，最近底盘距离17557 milli-inch。不是暂停尝试耗尽语义纠错，也不是本次索引恢复错误。三次真实回复与旧账保留。

## 来源缺口与修复
Planner路径已传threatCorrectionIssues，但Action选择、队形选择、资产摆放三处只传压缩错误码。已让三者都复用已有事实映射器，带field、claimText、source、threatKind和完整facts；不改规则计算或模型策略，不替它选择退让。

复用既有source_bound_action_correction_context_repair_v1：只在原authority、旧反馈确实无结构化事实、实际原付费回复重验产生同类事实错误时，补上下文并允许最多一次新修订；旧轮次记录保留，不允许无限循环。

## 工程准出
/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice248-threat-feedback-e263-Snohky/result.json与context-repair-proof.json。实际HTTP drive从原失败副本自动进入恢复与后继发送边界；完整Marine/Rocket事实已进入持久continuation context；暂停门拦下发送。0新物理模型调用、0Native，原choice未修改，旧输出hash保留。

单次HTTP后夹具把68个房间回执误当成52个本分支实行动作；16个来自重放前缀。仅从保存断点修正这个断言并完成余项冷读，未重跑HTTP。

## 真实续行待观察
三场已同版原房从DS184、K3 35、known68继续；matrix/e263-restart.json。K3已真实进入首回合Assault，r32一次恢复成功至r35；旧未知费保留。known只获已有机制的一次事实修订，不提前宣称模型会接受纠错。Daelaam E252仍待许可，Daybreak新r13排队，实际DS未额度耗尽。

T27/S2725/6、P0–P6 3/7、T23/S24833/36，终局0/5，余272/248/249/250。

## 真实结果

一次新Action响应15.998秒，明确承认Marine3/Rocket静止威胁，同步修正intent、expectedOwnOutcome、selection.publicReason与risk；自主保留原队形、接受暴露风险。实际r69 move已apply/replay一致，回执fd7e85521e118f8c2d341fa5e7ac70dd6305cce98c6ee761a0c30c6337451e02。0476-r069-player2-move-complete-board-applied.png已目视。完整记录见证据目录live-model-correction.json；只证明本次事实纠错有效，不证明所有叙事/策略最优或整局稳定完成。
