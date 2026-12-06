# E9 存储阻塞：只读清理候选清单

2026-10-29。未删除、未移动、未重启生产；清理授权仍待用户确认。本次没有运行测试或模型。

当前可用约388 MiB；原B36978/C36985/D36992均不存在。原断点以CURRENT_WORK顶部为准。

检查了70余个明确的工程单步目录：逻辑大小约1572 MiB，其中约1264 MiB是硬链接引用，不可把删除这些路径当作释放同量空间。独占文件约309 MiB，其中28份隔离状态副本约253 MiB（265725851字节）；其余包括必须保留的请求和结果。

以下仅为可考虑清理的隔离测试状态，不是生产断点。所有源码、真实A–F/B修订目录、原始模型请求/回复、费用、报告、截图、测试结果、Native原件和共享硬链接来源均不在清单。删除这些副本后，脚本可重建新的测试状态，但不能保证重建当时逐字节的状态；报告中的旧checkpoint路径将不可直接恢复。执行前仍须复核精确路径、无活动进程和用户授权。仅释放253 MiB不保证足以解除三组并行写入风险。

| 相对当前工作树的路径 | 逻辑字节数 |
|---|---:|
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-review-dimensions-e4-2C7MfN/checkpoint.json` | 61489789 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-review-dimensions-e4-vgAlSa/checkpoint.json` | 29923909 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-rationale-handoff-e4-hPlOQL/checkpoint.json` | 19716885 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-candidate-identity-e9-nX0zTR/checkpoint.json` | 19557238 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-review-dimensions-e4-yUJgn7/checkpoint.json` | 18521372 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-receipt-boundary-e6-uFr70C/workspace/decision-workflows/e6-receipt-parent-continuation/workflow.json` | 14840644 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-receipt-boundary-e6-VwTKuj/workspace/decision-workflows/e6-receipt-parent-continuation/workflow.json` | 14793508 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-receipt-boundary-e6-fsNESq/workspace/decision-workflows/e6-receipt-parent-continuation/workflow.json` | 14790944 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-receipt-boundary-e6-C0ru6h/workflow.json` | 14786772 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-receipt-boundary-e6-EAQAZ2/workflow.json` | 14786772 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-candidate-identity-e9-wCCkAh/checkpoint.json` | 13878511 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-rationale-handoff-e4-uPBGi8/checkpoint.json` | 8809037 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-candidate-identity-e9-Wg4f1Q/checkpoint.json` | 8066751 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-rationale-handoff-e4-xFS1eN/checkpoint.json` | 6168886 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-review-dimensions-e4-Vl1L0E/checkpoint.json` | 3320816 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-candidate-commit-e5-Sgl4l5/workspace/decision-workflows/e5-native-candidate/workflow.json` | 1433722 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-state-input-e7-nQzyUJ/workflow/workflow.json` | 245928 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-state-input-e7-h5ckI8/workflow/workflow.json` | 244017 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-repair-layer-e8-7fSeDU/workflow/workflow.json` | 228566 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-temporal-start-e6-L7TOPf/workflow/workflow.json` | 22570 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-temporal-start-e6-ShM5kU/workflow/workflow.json` | 22570 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-temporal-start-e6-Vnl3vl/workflow/workflow.json` | 21779 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-temporal-start-e6-8BbJno/workflow/workflow.json` | 15245 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-repair-layer-e8-d960Ns/workflow/workflow.json` | 10671 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-state-input-e7-5gugnG/workflow/workflow.json` | 9157 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-state-input-e7-Mvidic/workflow/workflow.json` | 9723 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-state-input-e7-z0iORi/workflow/workflow.json` | 9157 |
| `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-state-input-e7-SmaiTv/workflow/workflow.json` | 912 |

结论：不能将本次三组日志归为近1.8 GiB空间下降的原因；已检查它们近期修改文件仅约31 MiB，且包含旧文件整大小。空间其他变化来源未查，不跨出工作区调查。现有工程门和真实D推进保留；后续先恢复足够存储，再原点续行，不循环初始化。

