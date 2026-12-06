# Ticket 27 / Slice 272 / P4–P5 — 任务分实验的原生前缀与假设对手来源

## 已完成

- 在已登记作者判据和方法的同一 Plan v9 上，独立预检 13/13 保存为 `supported`，正式产品排出实验规划工单。预检只授权按条件尝试，不证明有合法射击、实得分或策略收益。
- 第一份隔离请求未注册候选构造器，在代答前停止。用冻结的 Standard D6-1、Hold Position、同一盲写设置及正式 `createRosterPlanningProductModuleV1` 打开隔离产品后，验证军表、Plan、规则、地图与来源五个标识一致，候选工具存在。历史证据通过只读来源引用，原状态未覆盖。
- 实验规划只提交共同候选准备。第一份回复保存后，工作流实际读取了 `candidate_context` 的操作原文。冷打开同一产品断点，依产品正常读后确认要求，给出同一候选选择的第二份回复。工具真实执行并生成 `roster_candidate_context_v1`，军表与 Plan 地址一致。

## 已确认接线问题

设计要求一支**显式实验假设的**小型 Hydralisk。正式产品的实验规划目录给出了两个 `candidateChoiceId`，只允许模型选已批准的方案。这个界面本身合理，但 `roster-comparison-candidate-choice-v1.mjs` 从两臂中划出敌方选择时，只用它们校验双方对手一致。`projectRosterComparisonCandidateStepV1` 提交的参数仅有 `candidateInput`，对手选择没有交给原生候选工具。通用 `candidate_context` 本身支持校验、保存以及恢复 `opponentCandidateInput`。本次工具 `ok` 仅证明当前人族候选成功构造，不能证明设计选定的对手作为实验假设通过校验。实验停在共同父态之前。

正式修复须保留作者选定的双方身份、显式假设及允许的卡牌选择，仍由 Native 审计。若设计未声明配置，不猜卡、不把公开占位当完成。使用相同的盲写产品工作单验证准备、冷恢复与当前设计绑定，同时保持已知对手的冻结合同。考虑使用本次已保存的两份规划回复及真实工具原件，避免重复代答、盲猜身份或重算已有回执。

全轮三次离线角色答复（独立预检、实验规划、读后确认），零付费请求，零正式开局，未执行任何射击或计分，两臂仍待。P0–P6 为 3/7，策略效果未测。

- [预检 Prompt](../build/slice272-p4-goliath-native-preflight-20261122/roster_workflow_final_review-1.request.public.json) · [预检答复](../build/slice272-p4-goliath-native-preflight-20261122/roster_workflow_final_review-1.reply.public.json) · [实验工单](../build/slice272-p4-goliath-native-preflight-20261122/review-handoff.public.json)
- [正式产品冻结身份](../build/slice272-p4-goliath-native-preflight-20261122-full-product/full-product-source.public.json) · [实验规划 Prompt](../build/slice272-p4-goliath-native-preflight-20261122-full-product/study-planner.request.public.json) · [答复](../build/slice272-p4-goliath-native-preflight-20261122-full-product/study-planner.reply.public.json)
- [读后确认 Prompt](../build/slice272-p4-goliath-native-preflight-20261122-full-product/study-confirmation.request.public.json) · [确认答复](../build/slice272-p4-goliath-native-preflight-20261122-full-product/study-confirmation.reply.public.json) · [工具回执](../build/slice272-p4-goliath-native-preflight-20261122-full-product/tool-result.public.json)
- [原生候选接线诊断](../build/slice272-p4-goliath-native-preflight-20261122-full-product/candidate-lineage.public.json) · [无构造器的隔离停点](../build/slice272-p4-goliath-native-preflight-20261122-study/isolation-stop.public.json)
