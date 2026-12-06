# Daybreak r328：Planner 缺少动作选择的明确反馈

时间：2026-11-09T22:56:22.300Z；Ticket 23 / Slice 248。

## 原因与影响面

原房第5回合 Movement/player2，在查询已成功后连续三份付费答复都返回 Plan、assessment、comparisons，却没有 recommendedCandidateId。JSON 接口的 Schema 确实要求该字段；文字要求却泛称 candidateId。回复分类器又以推荐字段存在作为识别 Planner 的前提，使完整的部分规划被归为“没有规划”，连续三次只返回 PLANNER_FINAL_OUTPUT_MISSING。不能从 prose 或比较列表替模型选下一步。

## 修改

- 共享 Live Decision Port 识别有 assessment＋plan/field_delta_v1 的明确部分 Planner；查询通道不因此被当作终态。
- 正规化报告 PLANNER_CANDIDATE_SELECTION_REQUIRED，指出 planning.recommendedCandidateId 和当前动作菜单；反馈保留已有 Plan 和工具证据。
- Prompt 统一使用 Schema 的实际字段名；native_tools/json_channels 两入口共享。
- 显式新合同恢复只放行一次新纠错，保存原计数、付费答复、查询回执与旧费用，不推断选择、不重查。恢复后再次失败仍停止。

## 一次工程验证

原真实失败作为红例。scripts/verify-slice248-planner-selection-feedback-v1.mjs 从只读原库生成同规则投影，确认原 actionSpace/legalSpace 身份；隔离 SQLite 复用原付费回复，经正式 decide 到一次新 Provider 请求边界并拦在出站前。

结果：passed，0真实模型、0原房写入、0重查；新请求明确缺推荐选择；3次历史纠错及费用不变、一次新纠错上限、冷读一致。

证据：build/systematic-repair-20261110/daybreak-r328-planner-selection/{red.json,result.json,boundary.json,next-prompt.json,resume.json}。原房已按获准的定点恢复从r328继续，恢复效果以后续实得 revision 为准，不以进程启动作为通过。
