# Wave4 v31 双席托管与首个模型规划请求

2026-12-01，本轮在外接盘分支 `codex/wave4-v31-machine-f7-external` 继续 P6。上次 r235 自然终局是确定性离线策略的基线。本轮用两个新房核对同一具名预摆场景的托管决策入口。两项验收均使用本机规则和本地存储，实际模型请求数为 0。

| 验收 | 实际结果 |
| --- | --- |
| 托管行动 | P1 提交 r1–r3，P2 提交 r4。现有 Hosted Bot Seat 使用每席自己的视图、合法菜单和空间查询，通过 TurnPlan 记录意图，再由 Room 预览、确认、提交和重放。决策回复来自本地测试策略。 |
| 席位恢复 | 新进程重新打开同一间 r4 房，恢复两个独立计划 ID、计划版本与内容、行动意图、行动结果和最后回执。双席重放均与当前状态一致，恢复新增动作 0。 |
| 首个规划请求 | 另一个隔离房经实际 LiveFlash 决策端口处理 r0 的唯一合法后继，到 r1 由 P1 选择先行动方。规划提示包的 16 个节点共 169,080 字节，状态与合法菜单哈希对应当前席位，包含 selfplay_agent_prompt 和 current-action-index。提示包在本地存储边界截取，此时房间未推进。 |

托管运行使用 `createWave4AgentMatchHostV1({decisionMode: 'hosted', createDecisionPort, ...})`。工厂先核验冻结版本，再按真实房间绑定为两席分别构造决策端口。每席可使用现有空间查询和本席记忆查询。Host 保管凭据，SQLite 保存席位与决策日志。原离线调用仍通过自己的决策端口运行。两个新验收共用原预摆开局和规则工厂。

托管验收首次在冷恢复时错误地要求整份计划哈希保持相同。TurnPlan 恢复时会更新时间和恢复原因，并要求下一步重新评估。修正后的检查复用同房已签的 4 条动作，核对稳定的计划字段、意图与结果数量、回执及局面。恢复结果文件中的 requests 仅统计该次调用，因未重新决策而为空。

证据可从工作树根路径打开。

- [双席行动、恢复和重放](../../../build/wave4-hosted-agent/70ad01ee-0ba0-411b-b37f-413ff16fdbc2/hosted-acceptance.public.json)
- [现有产品策略包在该房间的实际匹配结果](../../../build/wave4-hosted-agent/70ad01ee-0ba0-411b-b37f-413ff16fdbc2/strategy-route.public.json)
- [提示词检查结果](../../../build/wave4-hosted-agent/43ee13a8-c849-4bd6-900d-f005d415eb28/prompt-preview.public.json) 和 [完整规划提示包](../../../build/wave4-hosted-agent/43ee13a8-c849-4bd6-900d-f005d415eb28/planning-prompt.public.json)
- [双席验证脚本](../../../scripts/verify-wave4-hosted-agent-v1.mjs) 和 [本地规划请求入口](../../../scripts/preview-wave4-hosted-agent-prompt-v1.mjs)

提示词检查使用空 Skill 集与本地可用性回调。它验证原生规划请求的构造，真实模型选择、模型生成的 Skill／Plan、Web 启动和四路训练效果仍待验证。本轮没有重复执行 r235 基线。后续工作从 v31 两席 Skill／Plan 来源与绑定开始；真实付费调用沿用当前暂停设置。

在已验 r4 房间只读运行产品策略包加载器与路由器，两席都识别为塔达林对塔达林。默认包为每席匹配到 1 个通用条目、0 个阵营条目、0 个针对该对手的条目，返回 `CURRENT_PRODUCT_EXACT_STRATEGY_ROUTE_UNAVAILABLE`。此包绑定的数据集也早于 v31。要在这个开局形成真实模型基线，仍需用 v31 来源核验通用技能、补齐塔达林阵营和同阵营对局技能，并记录模型形成的计划。
