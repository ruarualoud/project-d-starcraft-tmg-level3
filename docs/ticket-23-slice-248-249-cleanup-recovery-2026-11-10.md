# 磁盘清理与原房恢复

Ticket 23 / Slice 248–249。整体33/36，剩余248、249、250。

本轮按用户扩大后的授权清理旧运行数据库和工程临时副本，共约9.49 GiB（第一批约1.16 GiB，第二批约8.32 GiB）；清后可用空间11.10 GiB。源码、原始模型请求回复、费用、报告、截图未删除。旧记录不全是错误记录，因此保留其可读结论和费用，没有笼统当作错误全部丢弃。

保留运行输入与断点：

- 战报2原房：`build/ticket-23-slice-248-standard-2000-aa-live-v1/e260-r1-known-enemy-1794009070199`。2000矿、120气旧军表，用于诊断复盘。
- 新达拉姆：同级`restart-20261110-daelaam-r1-v4`。
- 新Daybreak：同级`restart-20261110-daybreak-r1-v4`。
- 恢复及复盘来源依赖：同级`retry-20261110-daelaam-rounds-v2`、`repair-20261109-r1-known-enemy-a1`。

详细删除文件与删除前信息见[第一批执行记录](../build/systematic-repair-20261110/authorized-old-record-cleanup/batch-1-executed.json)和[第二批执行记录](../build/systematic-repair-20261110/authorized-old-record-cleanup/batch-2-executed.json)；对应plan文件列保护目录和运行摘要。已删数据库的旧房不再作为恢复入口，不能将残留progress误认作仍可续跑。

两局旧进程在磁盘满时已退出，清理后解除暂停不足以恢复；09:48Z已分别通过产品driver冷恢复同一v4房间，未重新初始化、清计数或覆盖旧账。09:50Z均实际新增动作到R1第3动作。它们将在R2初始化完成后停下，供检查第一回合。

[当前看板](../build/systematic-repair-20261110/round1-restarts/status.html)每30秒刷新文件；异常停止会显示，但不具备脱离会话主动给助手发消息的能力。

复盘联合资产工程验证从已有baseline断点继续，产品动作、持久化和冷恢复使用真实实现，只注入外部模型回复。当前尚未完成全部四条学习路线，未新增真实复盘调用。
