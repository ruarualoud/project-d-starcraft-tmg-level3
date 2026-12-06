# Daybreak 原房终局恢复

Ticket 23 / Slice 248，2026-11-10。

## 原因与影响

原目录 `build/ticket-23-slice-248-versioned-charge-room-forks-v1/daybreak-runtime12-20261110` 的SQLite权威存储已到 local r34，第5回合cleanup，terminal/gameOver均为true，比分player1 4、player2 8。上一驱动已经执行终局动作，但 `recordUnseen → captureReviewViews` 仍强等 `agent-agent-match-control`。页面刷新会重新挂载控件并读取状态；当次未显示的更深原因尚未单独证明。确定的是30秒后截图路径异常，驱动随后关闭Host，导出停在5/34。不是新一轮模型决策失败。

## 修复

只修改driver的终局证据捕获：权威manifest明确终局且行动控件当前不可见时，保存真实整页图并标记 `full_page_terminal_fallback / TERMINAL_ACTION_CONTROL_UNAVAILABLE`；不假装截到了控制面板。非终局仍要求控件。保持同一Room、SQLite、最后动作和费用，不恢复旧checkpoint、不重打动作。

实际使用既有正式 `--resume-directory` 入口，先补记已落盘动作，再走原 `exportOnly`；原385修订停点及历史仍在源目录，本次runtime的34步作为接续段，不宣称它只有34个全局动作。

## 证据与状态

- 原失败：原目录`failure.json`和截图，`build/systematic-repair-20261110/daybreak-runtime-continuation/driver-resume.log`。
- 新恢复：同目录`terminal-launch.json`、`terminal-resume.log`；driver29442，2026-11-10T06:38:15Z启动。
- 已补记34/34，本次恢复模型调用未增加（49保持49）；06:49Z原生回放34/34完成并compiled，正在完成各格式导出。
- 最终结果以同目录`report.json`和`progress.json`为准；此处暂未将导出标完成。

监控中的Daybreak PID已指向新驱动，历史失败没有删掉。没有重跑无关测试或修改正在进行的达拉姆。

### 最新停止：磁盘写满

06:51Z，已编译回放和NDJSON完成后，MuZero压缩文件写入返回ENOSPC；新failure.json为SLICE263_TERMINAL_EXPORT_FAILED。这是新的外部资源阻塞，不是原截图问题重复。49次Provider未增加，比分4:8保持。现有trajectory-checkpoint.json与steps允许复用已编译回放，恢复不重打/不重算34步前缀。清理建议已记录cleanup-proposal.json，已请求用户批准；批准前不删。旧截图失败堆栈仍在driver-resume.log，当前停止在terminal-resume.log。

## 最终完成

07:13:12Z：原driver正式报告`ok:true`，`progress.status=complete`，五回合终局4:8，player2胜。34步接续段三格式、原轨迹和复盘Episode全部完成；本次恢复Provider调用保持49，没有新增模型调用、重打或重建对局。最终图：原目录`screenshots/0215-r034-room-terminal-final.png`，正式`report.json`和`training/summary.json`已落盘。

第二次完整Host恢复仍因ENOSPC退出，连failure.json.next都没写完；原progress残留exporting，不能只看旧状态当存活。已改成单独的`resume-slice248-terminal-export-v1.mjs`恢复编译断点：只读真实Room/席位记录，使用相同export.compileToDirectory合同；显式resumeCompiledOnly，无断点拒绝，身份/最终状态不一致仍拒绝。不加载浏览器或Provider，不重放Native。player-view compiler只在新compile时要求重放端口，纯verify不要求无关引擎；未提供任何Mock回执。真实日志记录compiled_checkpoint_restored、三格式reused:true，07:10:39Z导出complete，0模型/0房间写入/0新Rules重放。

随后只恢复网页driver生成最终截图和正式报告，不再重做导出。监控Daybreak已更新为driver_completed。用户批准的21个临时数据库已删除，释放386.8MiB；逐项SHA256和边界见cleanup-receipt.json，源对局、模型原件、费用、复盘资料均保留。
