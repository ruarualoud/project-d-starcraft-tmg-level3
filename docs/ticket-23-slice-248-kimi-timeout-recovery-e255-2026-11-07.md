# E255 Kimi超时的在线恢复映射

归属T23/S248，P5/P6联通，不新增完成数。真实失败R1-K3 r25；Planner已完成，Action300秒超时，仅3350公开字符，无终态/完整回执，费用未知。

Producer：kimi-code-shadow-deliberation timeout→ROSTER_WORKSPACE_AMBIGUOUS_DISPATCH_STOP；Consumer：KimiLive保存failed_or_unknown、Live保存provider_failed_requires_explicit_retry；driver/产品恢复准入与Apply后问题收尾共用decision-recovery-policy。缺口为共享分类未覆盖原生Kimi码。

本次只补该码。模型选择、提示、超时、余额、规则不改。首次新错误仍阻塞；仅明确稍后恢复可入场，Live仍要求retryApproved、检查原完整回复/原Planner。原发送/成本保持。产品单步用真实已保存record+请求，替代外部Provider为边界捕获，不执行Native；断言已完成Planner未重发、Action送达、旧失败/用量一致、冷读一致。无关已过门不跑。

原失败证据：/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice248-kimi-timeout-e255-6CxDjS/red.json；当前房/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/ticket-23-slice-248-standard-2000-aa-live-v1/t27-40c529bf3d67ceb78c6c90ed6d123e14-r2。真实恢复待工程通过。

工程结果：product.json passed，0真实模型/Native。首次夹具只取Action prompt，缺Planner action-index权威，按真实turn24＋turn25合并后第二次通过。未修改生产语义。原房单次恢复已启动，见matrix R1-K3/battle-run.json。
