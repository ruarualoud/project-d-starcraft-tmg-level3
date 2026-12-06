# T27 / S272：一次性空间清理与原断点续行

用户授权仅本次清理；以后必须等待新指令。客户端日期2026-10-30，原始进程记录保留主机UTC时间，不改写历史。

## 清理结果

本次清单：[manifest.json](../build/storage-cleanup-once-20261030-z2JU0I/manifest.json)。执行结果：[result.json](../build/storage-cleanup-once-20261030-z2JU0I/result.json)，逐文件操作与SHA256：[actions.jsonl](../build/storage-cleanup-once-20261030-z2JU0I/actions.jsonl)。执行器为`scripts/cleanup-once-20261030.mjs`，无自动任务，同一清单有一次性开始锁。

| 处理 | 数量 | 减少的实际文件占用 | 保留与恢复边界 |
|---|---:|---:|---|
| 删除已列明的隔离工程测试状态副本 | 28 | 265,793,536 bytes | 原生产材料、请求和测试结论保留；这些副本不能逐字节恢复，旧报告中的对应checkpoint链接可能失效 |
| APFS透明无损压缩历史JSON/JSONL | 10,478 | 9,453,723,648 bytes | 路径、长度、内容SHA256全部保持，普通读取无需解包；不是删除模型证据 |
| 合计 | — | **9,719,517,184 bytes，约9.05GiB** | 0跳过，整批完成 |

压缩仅涉及四个冻结历史目录：`slice272-projection-owner-v565-inlKbk`、`slice272-native-design-owner-c12-FgFdWQ`、`slice272-product-generation-v645-8aBuEV`、`slice272-product-generation-v645-lqMWaS`。当前B/C/D目录、源码、配置、冻结规则、报告、截图和费用不删除。每个压缩副本先验证字节长度/SHA256，再原子替换；实际文件占用减少才替换。

清理程序记录的可用空间从9,076,764,672变为25,693,519,872 bytes（约23.9GiB）。可用空间净增约15.48GiB，**其中只有上表9.05GiB可归因于本批文件处理**；其余外部/系统空间变化未归因，不夸大清理收益。没有安装、源更新、Git提交或新增全量验证。

## 纠正上一轮状态判断

C旧`marine1-temporal`工作曾因错误来源指针未执行，但后续同名尾缀的修复工作已完成；不能用第一条匹配旧work的结果代表最新状态。

- 原生原件`be692e47c659445cacd0e3c6f2fad9d92b8a99673dce7542b95d33d664f77b6f`：`bounded_unit_temporal`、`completed`、`resultStatus=ok`、`outcome=witness_found`；Marine 1从`red-entry-1`进场，在第二回合突击阶段到达`mission-marker-1`。
- 条件是对手只合法pass/阶段选择、声明首动方，搜索37状态/36动作；非穷尽、非最早到达、非保证占领或未来VP。不是实际对局历史。
- 最后真实回复`c74d6631…`已经引用这条证据，派生`a7fc260e…`仍是补读后等待确认，**未批准整份Plan**。不重算路线，不为旧错误再增修复轮次。

D原r18/e3701无operationState/pending/result；读取精确inputRef与dispatch事件后，现有`projectRosterUnissuedReadRoleRecoveryV1`返回`read_role_before_provider / first_dispatch_before_provider`。角色执行器必须先持久pending再调用Provider，原请求账最后一份是已完成的事实汇总。该精确工作可由既有冷恢复处理；不是把所有ENOSPC一概当成未发出，也不清失败/计数/旧费用。

## 原断点续行

四个E8/E9准入生产文件SHA256未变，原进程已不存在，清理批次结束后才启动：

| 组 | 当前入口 | 起点 | 进程 | 此次工作 |
|---|---|---|---:|---|
| B | 原`resource-author-c28-FQEHDv`修订支线 | r8/e7027 | 未重启审核 | 六域审核已有结果、无必要未解；仍需正式产品发布衔接，不把本次修订称为从空表生成 |
| C | 原`product-generation-v645-4NftZx` | r14/e4345 | 42083 | 确认已返回的条件路线，回交来源审核/Plan作者 |
| D | 原`product-generation-v645-SHfF8N` | r18/e3701 | 42090 | 自动恢复未发出的工作，使用已得到的9个合法候选继续作者选择，当前正式表仍1720矿 |

精确命令、日志、代码身份和D恢复证明：[续行记录](../build/20261030-cleanup-resume-1793294922692.json)。先检查这些进程/记录，不重复启动。没有改原断点、重建房间、手改军表、重买已完成审核或启动对局。

实际续行观察：[observation](../build/20261030-cleanup-resume-observation-1793295072355.json)。C已到r14/e4410，方法确认及来源审核返回，进入原`review-resolution:r14:decision`作者决策；D到r18/e3814，自动记录未发出工作恢复，方法已返回并进入来源审核。两组已存7/2份回复、394996/194834 units，共589830；未完成调用不计成功/零费用。这不是新最终Plan，原费用均继续保留。

整体仍是T27 **5/6**、T23 **33/36**；关联剩余S272/S248/S249/S250四片，历史正式产物2/6且B修订未发布、新对局0/12。清理和恢复不计为策略改进或完整验收。
