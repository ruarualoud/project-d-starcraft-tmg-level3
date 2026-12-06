# S248：同局新运行版本接续合同

用户要求达拉姆自动运行期间恢复Daybreak。原Daybreak是R5/r385，已掷骰的Raptor冲锋；本轮原生落点证明及Room结算已过。新版基础runtime1.2.0不能静默注册为旧签名runtime。

采用已有同局存储epoch恢复机制的独立类型 `unchanged_state_runtime_contract_v1`，不冒充单体召唤修复。生产者只读原Room：核验最后签名回执、stateHash和journalHead；核对没有未结算Provider请求；冻结原账。目标完整状态逐值不变，只增加显式版本接续来源；新Room binding/local r0对应逻辑原r385，原385步保留来源，零历史动作重演。

消费映射：

1. 恢复脚本：真实冻结数据/原地图/两军表/原初始种子构造当前V6；不重新Teach、不改骰/模型/待决冲锋。
2. `serve-ticket-23-slice-248-agent-agent-web-v1.mjs`：验证专用恢复类型及原件，加载相同地图/Plan/凭据关联；显式接入既有双席记忆移交。
3. `versioned-room-memory-handoff-v1.mjs`：接续已验证末边界，读取原双席Plan/可查询历史，新来源事件明确“状态不变、仅运行合同更新”。不能写“已修复召唤实体”。
4. `ticket23-agent-agent-cost-ancestry-v1.mjs`：新账累计原冻结费用，无未知费删除/清零。
5. 正式driver：只从该新epoch恢复，冲锋单选由Native自动结算，截图与状态显示新的local revision；报告同时保留原r385来源。

工程准出：原签名/物理全态/待决骰/表/地图比对→新Room LegalSpace→独立现有Host preflight及双席记忆落盘→冷启动→Native自动失败结算进入后继。前四步零模型；旧落点/Room单步证明复用，不重复跑。发现缺口先停在已保存边界，不删前缀、不重演385步。Only Critical/High阻塞。

## 实际完成

- 恢复脚本 `recover-ticket-23-slice-248-unchanged-runtime-room-v1.mjs`：只读源最后签名回执/原始状态/Provider无在途；目标完整状态仅附来源，R5、原冲锋骰、所有模型和待决均不动。原房aggregate字节未变，目标原生LegalSpace与回放通过。
- 首次构造使用了下层standard factory，其dataSnapshot身份与真实Web wrapper不同；停止于任何目标写入之前。已改用现有完整Web factory，未手改artifactId；失败记录 `daybreak-runtime-continuation/initial-setup-failure.json`。
- `contract-cost.json`：五个状态/房间/边界/运行版本反例均拒绝，原费用 **¥161.0313** 完整传入。
- 正式Host `--versioned-fork-memory-handoff-only` 通过，双席原Plan与历史可查、跨席拒绝；证据目标目录 `memory-handoff-receipt.json`。没有读取旧隐藏思维链或重复调用模型。
- 新存储epoch：`build/ticket-23-slice-248-versioned-charge-room-forks-v1/daybreak-runtime12-20261110`；逻辑同一局原r385（R5），本地revision从0开始是显式新binding，**不是重打第一回合**。旧385步不复制/不删，按来源可查询。
- 正式driver已启动，PID35649仅为启动时记录，当前状态查 `build/systematic-repair-20261110/daybreak-runtime-continuation/launch.json` 与共享 `daelaam-round-retry/run-status.json`。旧四房监控的Daybreak指针已保留备份后指向此epoch。真正动作推进另记，启动本身不冒充成功结算。

源改动映射已覆盖恢复脚本、Host准入、双席记忆和费用；共用 `unchanged-runtime-continuation-v1.mjs` 识别专用类型。原有singleton/前缀恢复保持原类型和行为，未把新接续假称召唤修复。达拉姆已启动进程不受这些恢复入口变更影响，Native1.2代码相同。

## Driver 首次消费补修

真实driver启动后、零模型调用时遇到 `ENOENT actions.ndjson`：Host继承根凭据文件中的旧 `privateState.fork`，把祖先的前缀重演描述继续作为本epoch的 `entry.fork` 发出；driver于是尝试从新epoch兄弟目录复制旧前缀。这不是对局状态缺失，也不是需要重演385步。失败原件另存 `daybreak-runtime-continuation/driver-prefix-read-failure.json`。

责任端修正：`serve-ticket-23-slice-248-agent-agent-web-v1.mjs` 在已有 `versionedFork` 时不再发布祖先前缀为本epoch的重演结果；原 `privateState.fork` 和旧文件保留，历史／记忆／费用仍由 `versionedFork` 的真实来源链读取。普通前缀分支行为不变。

只补未覆盖的实际driver消费边界：从现有epoch运行 `--checkpoint-after-additional-actions=1`，验证当前Native唯一失败结算→截图→落盘→下一动作边界。此前已通过的Room证明、双席记忆和费用检查不重跑。运行记录 `successor-launch.json` 与 `driver-successor.log`，结果待实际停点写入后记录。

实际driver补验已通过：`driver-successor-pass.json`记录R5 Assault local r1，`resolve_charge`，modelDecision=false，0 Provider调用，replayMatchesCurrent=true；截图 `screenshots/0006-r001-player2-resolve_charge-complete-board-applied.png`。从该已保存边界取消单步停点，driver41467继续；`launch.json`及共享状态为准，原失败与第一次启动日志全部保留。
