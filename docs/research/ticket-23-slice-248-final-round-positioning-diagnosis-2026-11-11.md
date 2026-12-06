# 达拉姆与 Daybreak 末回合远离战场：定点诊断

日期：2026-11-11。Ticket23/Slice248–249。仅检查已保存动作、训练输入和当前源实现；未调用模型、未重演对局、未修改产品代码。

## 结论

不是单一原因。已确认部署Supply工程误拦；也有在场单位的终局目标错误与反复避险。合法移动不等于有效策略，有限候选没到点不代表全域不可达。

## 1. 确认的部署工程错误

Daybreak恢复分支r232动作前，训练000231：round=5，officialRoundSupplyState.mode=unlimited，rulesTruth=official_final_round_unlimited_supply；players.player1.supply=null。Marine4（player1-branch-1a15f2f25a04）在预备队、未摧毁、Movement未激活；LegalSpace却将deploy标为SELECTED_SPATIAL_DEPLOY_SUPPLY_UNAVAILABLE，参数域为空，只剩pass。

来源：packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs:584–604。supplyAvailable没有处理unlimited模式，将supplyPoolBySide缺失和player.supply=null回落0；actionContext在630行据此拒绝。后续修复需统一读取/菜单/Apply/持久化后恢复，而非在prompt告诉模型忽略错误。

此前战报只观察到Marine4未上场，没有判定原因。现应明确：不能把这个单位未部署归为模型策略性保留。

## 2. 确认的末回合目标失配

- Daybreak r205：Hydralisk的assessment知道round5，却将价值称为future-round fire support。
- Daybreak r256：Hydralisk Run明确为build future contest presence；候选结论距marker5约12.458英寸，本次不能控制，仍标health=sound/continue。
- 达拉姆r290：Goliath Run公开理由包含set up next-round fire。虽当步也可巩固己方marker3，下一回合收益本身不存在。
- 工具输入也存在误导：legal-formation-search-v1.mjs:3396–3416按当前移动/攻击是否可用将威胁标next_round，未结合终局窗口过滤；r256实际理由引用bounded_future_round_move_then_fire_threats。它是工程时限信息缺口，不宜只靠Skill教模型忽略。

## 3. 在场单位的避险与重复集结

- Daybreak Marine3 r263：把己方marker3控制Supply从5:0增到6:0，理由为保住领先；额外Supply没有直接多拿任务分。领先方保分可能合理，但这不能证明全体后排投入必要。
- Daybreak落后方r256/r261：Hydralisk/Vile仍优先全员避开火力；Vile完成后距marker5约13.579英寸，无本次控制收益。
- 达拉姆r250/r283/r292：Sentry10、Stalker2明确知道样本方案不能当次争点，仍以南部集结/未来位置改善为由执行。
- Planner主动指定control_objective/avoid_threat/compact及权重和preferredAnchor，工程求解器据此生成有限队形，Action再选。不能只凭结果归咎求解器擅自扣分；其候选覆盖面尚未验证。hostDefaultAssignmentUsed仅指具体模型到slot的缺省绑定，不代表战略意图由Host代选。
- 后排位置是累积结果：Daybreak Hydralisk R4才从下边部署、R4 Run仍只做后部调位；达拉姆Stalker2 R3–R5反复向同一南部目标集结。只改最终一次动作不足以消除。

## 下一步顺序（尚未实施）

1. 修无限Supply的共用部署判定，工程复现原r231输入→菜单→合法部署→后继→冷恢复。
2. 由任务生命周期提供真实剩余计分/行动窗口，工具去掉终局之后的威胁与收益；保持真实当前风险。
3. 复用失败动作对比修前后语义输入；检查Planner是否自行改选。对仍选择保守者，再把有条件的攻守取舍交复盘，不硬编码全军进攻。
4. 检查有限队形候选是否包含模型请求的进攻/争点路线；无结果仍只表示本次搜索没找到。

来源目录：
- /Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/ticket-23-slice-248-versioned-charge-room-forks-v1/daybreak-shade-runtime-20261110
- /Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/ticket-23-slice-248-versioned-charge-room-forks-v1/daelaam-shade-r149-20261110
- 前序图文战报：output/pdf/2026-11-11-battle-reports
