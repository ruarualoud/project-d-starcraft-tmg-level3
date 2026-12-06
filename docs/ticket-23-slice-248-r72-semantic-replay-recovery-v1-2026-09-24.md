# Ticket 23 / Slice 248 — r72 保存 Planner 语义重验与原房恢复

日期：2026-09-24。状态：误拦与本地恢复关闭；无赛前计划 Standard-2000 对局仍在原房间继续，未终局。

## 故障、修复与准出

- r72 已付费 Planner 明确承认 Marine 1 面对 Hydralisk 的条件性移动后射击威胁；旧检查器却把“if no fire band opens this round”这个假设成本句当成“当前无敌方威胁”。保存原句的聚焦检查先红后绿，同时仍拦截同一 Marine 的无条件虚假安全断言。
- 检查器修复后首次原目录恢复仍报 `LIVE_DECISION_SEMANTIC_CORRECTION_LIMIT_REACHED`：旧输出已标本地 Planner 语义重验 v15，无法进入重验支路，历史三轮纠错在新显式恢复前挡住执行。仅将 Planner 本地重验版本升至 v16；不改 Prompt、Rules、Skill、历史计费或已接受动作。
- 原目录使用 `--checkpoint-after-additional-actions=1` 做唯一对应验证，exit 0：SQLite choice 状态 `completed`，保留历史 `semanticCorrectionRounds=3` 与本轮起点 `semanticCorrectionsAtRetryStart=3`，出现 `LOCAL_PLANNER_OUTPUT_REVALIDATION:starcraft_tmg_live_planner_shape_normalization_v16`。原 Planner 没有再次付费生成；后续 Action 的真实模型调用另计。
- 第 66 动作 / state revision 73：Terran Marine 2 使用 Stimpack，Apply/Replay 一致；实际 Web 截图为 `build/ticket-23-slice-248-standard-2000-aa-live-v1/20260923062640613/screenshots/0356-r073-player1-use_active_ability-applied.png`。截至该检查点累计 154 Flash calls、15,128,316 reported units、估算 ¥31.154999；比 r72 增 2 calls / 156,651 units / ¥0.205723。之后同一房间无检查点续跑，未重建或重掷。

## 策略观察与 Harness 证据

- `harnessLoopUsed`: true；`targetGames`: `starcraft-tmg`；`promptPackRoutes`: `opponent_prompt`（两席对战）。
- `harnessToolsCalled`: 保存的 `space.inspect_relationships`、`instantiate_parameterized_action` 回执，本轮 LegalSpace→Preview→Apply→Replay；未把地图背景当 Rules 地形。
- `uiTraceEvidence`: r73 应用后网页截图路径见上，实看含 17 个场上单位、6 个预备队及 9 个旧版正式地形；`agentDecisionEvidence`: 保存 Planner 风险承认 + Marine 2 Stimpack 的公开目的、备选与条件性火力收益，动作后 Replay 匹配。
- `memoryTraceEvidence`: 同 choice 保存的计划修订、预测校准和对手假设被续跑读取；本检查点不证明长期策略优越。`trainingTraceCandidates`: 原始对局/决策轨迹仅供后续复盘候选，`trainingTruth=false`，不自动晋升 Skill。
- `rollbackOrDemotionRules`: 若后续发现 v16 本地重验放过无条件虚假威胁断言，恢复旧版检查器并隔离该选择；若 Apply/Replay 或房间绑定不一致，停止本次对局并拒绝训练。`userVisibleChecks`: 网页截图与动作日志同为 r73，供后续逐动作 PDF 复盘。

## 后续

只周期性查看原运行进程是否失败，完成无计划局后统一做工程错误与策略质量审计；再在经正式 Room 认证的地图上验证两类带计划对局。提前使用未接 Room 的 K3 新地图会破坏同版证据，不在本局进行。
