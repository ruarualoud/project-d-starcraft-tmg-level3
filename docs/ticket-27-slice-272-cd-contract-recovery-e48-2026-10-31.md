# E48：C/D 原暂停点载入新合同

归属 Ticket 27 / Slice 272，P2/P5。用户要求先修 C/D，工程单步通过后再调用真实模型。未新增 Ticket 或验收产物。

## 修改与原因

- C 原库存子审已错误完成，不能直接重复 advance。`recheckInventoryClaims` 检查原工作、原请求/结果、当前草案、父审核尚未消费和旧协议身份，创建一个具名提取后继，原子切换该父依赖。旧第三轮、旧错误回复、全部费用和兄弟工作保持；不是第四轮全域审核。重复申请幂等，最多一次无效结果，不自动增加三次窗口。
- C 新提取的 Provider 系统提示原先仍走普通策略审核。E46追加专用职责，与提取 schema/正文一致；Host 数值不发给提取器，真实模型只抽取原句主张，工程作数值/集合核对。提取器仍可能遗漏。
- D 使用既有 `resumeRoleCorrection`，原四次回复/问题保留，新请求收到 E47 proofContract v2。恢复一次有效的下一操作，不删除原“整军联合控点”必要问题，也不把独立实验当联合证明。

## 定点工程证据

| 记录 | 实际结果 | 边界 |
|---|---|---|
| E46 provider `c1GhmY`→`dqSMJZ` | 系统提示职责冲突 RED→修后一次 GREEN | 使用保存的真实 Product 请求；0新模型/Native |
| E48 `nTMM83` | C 完成态没有安全合同重核入口，具体 RED | 原C只读副本 |
| E48 `TugFxu` | C 漂移拒绝、原记录/兄弟保持、幂等、第三轮保持、冷请求全部通过 | D尾段夹具错误，未声称整文件通过 |
| E48 `etD3NY` | 只验D原停止任务恢复→同产品实际v2请求→冷恢复通过 | 修夹具使用产品规范合同访问函数；不重跑C |

完整结果在 `build/slice272-inventory-provider-e46-*/result.json` 和 `build/slice272-cd-contract-recovery-e48-*/result.json`，对应目录后缀如表。正常/负例/冷恢复是有限工程证明，不保证模型语义及完整Plan已通过。

原 C 为 r16/e5566，D 为 r23/e5630。工程阶段 0真实Provider、0新Native、0原生产写入；源码/报告有修改。其它已通过门未重跑。控制器 `scripts/run-slice272-cd-contract-recovery-e48.mjs` 仅支持显式准备及单次推进，每次回复即停边界，实际请求/公开回复仍由产品保存，传输事件写入原journey。

## 本轮 diff 摘要

| 范围 | 产品文件 | 作用 |
|---|---|---|
| C库存 | `roster-inventory-claims-v1.mjs`（新增）、`roster-atomic-review-v1.mjs` | 提取与工程核对分权，保留原句/集合成员/数值来源，父级只收对应子结果 |
| 请求/回复 | `roster-workflow-read-role-v1.mjs`、`roster-decision-role-instructions-v1.mjs`、`roster-workflow-semantic-repair-v1.mjs` | 提取提示、原合同恢复、无关null确定性解释；保存原回复和投影记录 |
| D实验 | `roster-workflow-fact-inquiry-v1.mjs`、`roster-strategy-progress-contract-v1.mjs`、`roster-tool-proof-scope-v1.mjs` | proofContract v2对象/目标/联合关系与时间、能力范围匹配 |
| 恢复 | `roster-decision-workflow-v1.mjs`、`roster-planning-workspace/roster-decision-workspace-run-v1.mjs` | 原库存错误子项版本化重核、原付费提取的零费用重解释；旧轮次/原件保留 |

其余为具体反例调试脚本、E46/E47/本报告、CURRENT/TASKS/MEMORY。没有修改 Native 规则算法、军表种子、地图或官方冻结数据，没有安装/删除/提交/启动对局。原代码中的旧兼容解释保持，未让历史签名或全部旧验证失效。

## 真实验证

首次真实单步：C 1调用7686units/9141ms，正确抓到第三Marine全升级与Native空集合的矛盾，结果e6604056；同时把单位数量字段写为startingModelCount（源字段startingModels），Host误报未知。D 1调用218684units/15692ms，已明确选4个Marine单位、marker1/3、到round2的independent_legs查询，但漏无关replacementDecision=null，被schema拒绝。两控制器已边界退出，没有盲重试。原稿未修改，C r16/e5587，D r23/e5640。

E49最小修复设计：数量字段按主体解释确定的同义概念，保留requestedField/nativeField及原数值，不补缺失数值；未来请求提供单位/全军口径提示。命令解释仅补动作不可能使用的缺省null字段，显式非空冲突/真正必需参数仍拒绝，原模型回复不改。C已完成的工程核对允许显式、版本化零费用重解释：要求同草案/原请求回复/父未消费，只用保存回复，保留旧结果与调用记录；D沿现有revalidateRoleReply重验。先用两份真实回复RED，再同产品单步和冷恢复GREEN，不重新调用模型修无关null。

### E49工程验收

- `build/slice272-saved-claim-commands-e49-p64zIu/result.json`：两份真实已付费回复的具体RED，分别复现错误未知和无关null拒绝。
- `...-JR4ZRP/result.json`：字段解释正反例通过；完整产品重解释发现C冷恢复仍用旧审核schema，尚未通过，不拿helper绿灯替代。
- `...-BwMMNM/result.json`：补齐保存提取合同恢复后，仅执行尚未通过的产品段；C、D均原回复→实际Product角色完成→冷恢复通过，原调用数组及原生产文件逐值/字节不变，0模型/Native。未重跑已过正反例。

C新比较得到三个明确库存矛盾，无虚构necessary_fact；D得到具名investigate下一操作，原军表/Plan未变。D的实验结果与联合控点前提仍待，工程接受操作不等于策略结论获批。数量同义字段按单位/全军主体解释，未提供源数值则仍未知。缺省null只补当前action不可能使用的字段，明确非空冲突及缺必需授权保持拒绝，原模型原文未改。

### 原产品真实推进（2026-10-31）

工程过门后才调用模型，E49重解释本身没有新增模型费用。原C/D军表与已付费回复均保留。

- C 作者正常读取保存证据并提交 r17，草案 `fc1170020d7835a024b4e29cf4cec54f11e7207576ceea1fe8125c81d81453e8`，作者结果 `20a83f5d6533742484eb5a9d867bb96aa03b473c0723fc167da8e2786be1ce6e`。当前军表 unchanged；摘要明确第三Marine未购买升级，第一Marine的用途改为6模型，第三Marine不再虚构升级能力。两次作者请求共365960units。这是实际事实修订，不等于战术优越性已证。
- C 新稿库存复审在 r17/e5695 停于传输异常：HTTP200后正文ECONNRESET，已收到8186字节但无完整回复，费用未知。请求 `96ebc4aabb56a30a3d2b3326ffb59f91b284b666ae580070dfd994bf55fa5489` 与原派发保留，不能当审核失败或零费用。控制器只接入已有 `retryProviderDispatch` 单次恢复，不改产品重试机制/语义计数。
- D 作者的真实独立腿查询已经被产品接收，原联合控点问题仍保留；原生 `map_deployment` 返回 player1 的 `red-entry-1`、top边 (0,36)→(54,36)、depth6。工具结果 `d3bd5148cbf105efee3e2cdd2457f4e8a174ec0f84bb86bee5732caaf996c31e`，摘要 `37b507f15d8431fa86a8e43a3da488ddc7bcd9131f33a3fe6849fb256bc2c3c8`。四个Marine对marker1/3的时序腿实验尚在参数准备，不把边界信息当到达或同时控点证明。
- 尚有性能问题：D后继角色再次读取已被前角色读过的工具描述；当前有新的角色/输入来源，未证明是无限循环，但存在重复输入和请求准备开销。保留为后续输入继承/性能检查，不拿它掩盖事实未知，也不因Medium再重启全流程。

正式仍2/7，关联剩余4片，新局0/12。完整C/D准出尚未完成；当前状态和继续点以CURRENT顶部为准。
