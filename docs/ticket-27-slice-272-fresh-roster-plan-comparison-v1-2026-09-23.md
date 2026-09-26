# Ticket 27 / Slice 272 — 新鲜写表验收:第 4 次付费尝试全线缆绿但草稿欠花费收口,runtime 1.4.1 预算反馈已证绿,待第 5 次授权

日期:2026-09-26(文件名沿用 manifest 允许清单中的 2026-09-23 路径,保证范围审计
`scope.*` 检查持续通过)。状态:**High 阻塞 —— 新鲜 2000/2000 正式预算达标生成
尚未达成;第 4 次 bounded 付费尝试(所有者显式再授权)三轮线缆全绿但模型算术
欠花费(1,100/2,000)诚实 draft 收口;runtime 1.4.1 类型化预算下限反馈迭代已
离线红→绿修复并经真实候选形状复现佐证,第 5 次尝试需再次显式授权。**
trainingTruth:false 贯穿全部证据。

## 一、断点恢复:遗留门禁 PID 33753 的判定(只读,未重复启动)

- 上个会话退出于 `provider.connection_error`,但遗留的完整离线门禁
  `node scripts/verify-ticket-27-slices-269-270-roster-strategy-v1.mjs`
  (PID 33753,2026-09-25 22:54 启动)仍在运行,日志 run6 当时为空。
- 只读诊断:`ps`/`sample` 显示约 21% CPU 的合法计算(文件句柄关闭回调 →
  微任务 → Array.map/JSON.stringify 密集工作),内存稳定约 280MB,**不是同步
  死循环、不是外部等待**,而是该门禁自身的重计算(含确定性重放)。
- 该进程于 23:39 前后**自然完成并写出通过报告**:
  `build/ticket-27-slice-272-fresh-roster-plan-comparison-v1/s272-wire-repair-gate-run6.log`
  —— `ok:true`,slice269 策略家检查 **85**(=run2 的 81 + 本次线缆修复新增 4),
  slice270 实验室检查 21,Provider 调用 0 / ¥0。planHash、skillRefs 与历史
  通过值逐项一致。**未重复启动该门禁,未清理/覆盖任何未提交文件。**
- 附带发现:run5(22:48)因默认夹具根缺失 `build/source-intake` 报 ENOENT;
  run6 由上个会话显式传 `TICKET27_S272_FIXTURE_ROOT` 指向集成检出(只读冻结
  工件)而通过。同一模式已在 S272 live 脚本中内建(自动回退到 `../..`)。

## 二、线缆修复内容(本次提交,离线已证绿)

 fresh-attempt-1(2026-09-23)的真实付费失败为
 `ROSTER_STRATEGIST_STRUCTURED_OUTPUT_SCHEMA_INVALID`:
 `$.comparison.selectedCandidateId:required_field_missing` +
 `$.componentPurposes:array_too_long`(round-11 嵌套漂移类 + 宿主自定 purposes
 上限 32 严于域上界)。修复(全部为未提交改动,本次提交收口):

1. `packages/roster-strategist/roster-strategist-output-schemas-v1.mjs`
   合同集 1.5.0 → **1.5.1**:`componentPurposes` 上界改为域推导
   (1 阵营卡 + 8 战术卡 + 24 单位 × (单位+编队+8 升级) = 249)并按严格子集
   最宽可表达数组上界剪裁为 128,与 269.9/269.17 天花板模式一致。
2. `scripts/verify-ticket-27-slice-272-fresh-roster-plan-comparison-v1.mjs`
   live deliberation 端口在**任何线缆拒绝之前**应用 269.18 承认规范化边界
   (仅信封解包、请求持有常量盖章、承认别名重命名、schema 唯一重指派;
   策略内容永不发明/填补/丢弃/合并)。修复无效则与之前一样 fail-closed。
3. `scripts/verify-ticket-27-slices-269-270-roster-strategy-v1.mjs` 新增 4 个
   针对性检查:128/129 边界、提升形态先复现失败、承认规范化修复后线缆有效且
   `semanticContentModified:false`、尝试 1 复合形态(提升 + 全预算 purposes)
   修复后有效。

## 三、三次 bounded 付费尝试全账(上限 3/3 已用尽)

| 尝试 | 时间 | 结果 | 物理调用 | reported units | 估算费用 |
| --- | --- | --- | --- | --- | --- |
| 1 | 2026-09-23 | round 3 线缆失败(本节二已修复类) | 3 | 59,031 | ¥0.131636 |
| 2 | 2026-09-25 23:53 | round 1 传输失败(见下) | 0 记录 + 1 未知用量预留 | 0 记录 | 未知(保守预留) |
| 3 | 2026-09-26 01:36 | round 2 新漂移类(见下) | 2 | 38,131 | ¥0.056690 |

已记录合计:**5 次物理调用 / 97,162 units / ¥0.188326**,外加尝试 2 的一笔
未知用量保守预留(该请求可能已送达并被计费,但无 usage 数据可回)。未触及任何
¥100 阈值。每次尝试前均显式删除 paid-attempt-lock 作为再授权;无自动重试;
无盲重发未知状态 POST(每次尝试都是新会话新请求)。

### 尝试 2:外部传输失败(无本地工程缺陷)

- round 1(strategy_foundation)31.4s 后 `PROVIDER_TRANSPORT_FAILED`,
  传输层无法证明请求未离开本机 → 按设计升级为 `S272_AMBIGUOUS_DISPATCH_STOP`,
  fail-closed,0 记录调用。
- 工程定位:配置超时为 120s(尝试 1 round 1 曾以 37.3s 成功),排除本地超时
  缺陷;事后无密钥连通性探测 `POST https://api.deepseek.com/responses`
  (空体、无凭证)返回 **401 / 2.4s,TCP connect 0.54s** —— 端点当前可达,
  判定为**瞬态外部网络故障**,不是本地可修复缺陷,按用户指令不盲重发。

### 尝试 3:v1.5.1 合同实测通过 round 1,round 2 暴露新漂移类

- round 1(strategy_foundation)在合同集 **v1.5.1** 下**直接线缆有效**
  (无需规范化),38.0s,29,273 units(缓存命中 21,376),200。
- round 2(candidate_proposals)13.2s 返回,但四个提案均携带合同外字段
  `rationaleTextNote` →
  `$.proposals[0..3].rationaleTextNote:additional_property_forbidden`,
  承认规范化边界无法修复(未知名字段按纪律永不删除/改名,除非注册表显式
  承认),fail-closed。2 calls / 38,131 units / ¥0.056690。
- 根因定位:`ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_V1`(1.1.0)只有
  strategy_foundation 四个别名上下文,**没有 candidate_proposals.proposals[]
  上下文**;运行时与提示词中均不存在 `rationaleTextNote` 字样,属模型自由
  命名漂移。
- 裁定限制(诚实声明):按 redaction 纪律模型原文不落盘
  (`rawPayloadPersisted:false`,draft `publicOutputs` 为空),failure detail
  被工作区服务截断至 300 字符,因此无法裁定 `rationaleText` 是否同时存在
  (若存在,别名重命名会与在位值冲突并 fail-closed —— H1;若缺席,承认
  别名可修复 —— H2)。**在原始载荷不可恢复的情况下不做投机性代码修改**,
  以免制造第三轮不可验证的修复。
- 建议的下一步(需显式再授权第 4 次 bounded attempt 后才可执行):
  (a) 别名注册表 1.2.0 新增 `candidate_proposals.proposals[]` 上下文并承认
  `rationaleTextNote → rationaleText`(仅当 H2 可证;否则无效);
  (b) 提示词层澄清"仅发射合同字段,不添加任何 *Note 后缀附加字段";
  (c) 附带的证据完整性改进:红acted 收据应记录 `portNormalization`
  摘要(当前 recordReceipt 只持久化 `{kind,changed}`,Medium,非阻塞)。

## 四、证据与截图(全部保留,未把旧回放称为新鲜生成)

- 尝试 1 归档:
  `build/ticket-27-slice-272-fresh-roster-plan-comparison-v1/live-attempt-1-evidence/`
  (3 张红acted 收据、失败报告、draft、锁、01–05 截图)。
- 尝试 2 归档:同目录 `attempt-2-transport-failure/`(失败报告、draft
  rws-bc0ffeb1、运行日志)。
- 尝试 3 归档:同目录 `attempt-3-wire-drift-failure/`(2 张红acted 收据、
  失败报告、draft rws-44a79bd4、detach 状态、运行日志)。
- 尝试 3 新鲜命名截图(live-v1/browser-evidence/,2026-09-26 重新生成):
  `01-desktop-army-entry-manual-builder.png`(军表入口+手工组表保留)、
  `02-desktop-manual-builder-edit.png`(手工组表编辑可用)、
  `03-desktop-workspace-live-ready.png`(工作区 live Flash 通道挂接)、
  `04-desktop-setup-budget-contract.png`(**付费前**展示正式预算合同容差:
  利用率下限 90% · 贴近上限豁免 · 瓦斯上限)、
  `05-desktop-planning-running.png`(对 live Flash 的真实异步进度)。
  06–16(计划概览/预算合同卡/候选比较/证据/对照臂/重放恢复/导出/失败恢复/
  移动端)依赖一份成功计划,本轮未达成,不以旧回放冒充。
- 每次尝试的 `credential-detach-status.json` 均为 `detached:true`;
  父进程凭证字节验证归零;原始凭证从未打印/落盘/入参。

## 五、结论与阻塞

- 离线线缆修复(合同集 1.5.1 + 端口承认规范化)**已完成且聚焦门禁一次通过**
  (run6:85+21 checks,0 调用 / ¥0),并在尝试 3 round 1 得到真实 Flash 实测
  佐证(v1.5.1 直接有效)。
- **High 阻塞**:新鲜 2000/2000、预算合同达标(met)的正式生成未达成。
  三次 bounded 尝试上限已用尽;第三次暴露的 `rationaleTextNote` 漂移类
  在原文不可恢复的前提下不具备可验证的离线修复路径。请求项目所有者裁定:
  (1) 是否显式再授权第 4 次 bounded paid attempt;(2) 是否授权放宽
  redaction 以保留失败轮的消毒后公开输出,使下一轮修复可 fail-first 复现。
- 与 Codex 主线及既有 T23 房间零接触;未读取/暴露任何 DeepSeek/BYOK 密钥;
  未推送远端。

## 六、2026-09-26 跟进:安全取证合同 + 注册表 1.2.0(0 新付费请求,三轮上限不重置)

项目所有者裁定:只有 API Key 是敏感凭据;失败轮经密钥脱敏的模型原文与完整
结构错误路径可持久保留在私有 0600 目录供下轮判定,公开报告只放摘要、哈希与
费用。本轮据此实现并经定向 fail-first 验证,**全程 0 Provider 调用 / ¥0**。

### 交付

1. **安全取证合同**(新模块
   `packages/roster-strategist/roster-strategist-failure-forensics-v1.mjs`):
   失败轮的字节级原文(不作任何修改)与**完整不截断**的结构错误路径写入
   0700 目录 / 0600 文件;命中凭据形态字符串(`sk-…` 绊线,与验收扫描同一
   模式)时**隔离**——原文不落盘、不做行内脱敏,只留哈希与显式标记;
   返回带哈希的取证回执供公开证据引用。尝试 3 的 300 字符截断导致
   H1/H2 不可裁定的问题就此闭合(对未来失败轮)。
2. **别名注册表 1.2.0**(`public-output-normalization-v1.mjs`):新增第 5 类
   承认操作 `admitted_redundant_alias_strip` 与上下文
   `candidate_proposals.proposals[]`(`rationaleTextNote → rationaleText`):
   - 规范字段**也在** → 只带明确回执剔除(操作记录被剔除值的哈希,
     合同字段内容字节不变);
   - 规范字段**缺失** → 绝不改名填入合同槽位、绝不编造策略内容,
     原样隔离、fail-closed;
   - 未注册名字/不确定形态 → 不动,fail-closed;
   - 上下文绑定轮次,不泄漏到其他轮。
   回执新增 `admittedRedundantAliasStripCount` /
   `redundantNonContractedFieldsStripped`,verify 强制一致;
   `keysDroppedOrMerged:false` 语义保持"无未承认的删除/合并"。
3. **S272 Runner 接线**:失败轮(SCHEMA_INVALID / UNPARSEABLE)先写取证再
   failRound;红acted 收据新增 `portNormalization` 摘要与
   `failureForensicHash`(闭合上轮记录的 Medium 取证缺口);公开报告新增
   `failureForensics` 段(仅哈希/文件名/计数/模式位)。
4. **聚焦门禁**(269-270 门禁新增 `--s272-redundant-strip-forensics-only`
   常数时间模式 + 全流程 3 条紧凑检查):**红 → 绿一次通过,9 项检查,
   0 调用 / ¥0**。红证据:尝试 3 真实付费失败 + fail-first 检查复现
   `$.proposals[0..3].rationaleTextNote:additional_property_forbidden`
   (规范化前)。首轮红为测试断言过严(误禁注册字段的合法剔除),产品行为
   经调试输出确认正确后修正断言。全流程门禁的三处注册表版本断言同步
   1.1.0 → 1.2.0(由 Codex 集成运行时统一执行,本轮不重跑已过门)。

### 剩余条件(下一轮付费授权前必须满足)

1. 项目所有者**显式再授权第 4 次 bounded paid attempt**(上限 3/3 已用尽,
   本轮未重置)。
2. 第 4 次尝试将在注册表 1.2.0 + 取证合同下进行:若模型再次发射
   `rationaleTextNote` 且规范字段在位,H1 形态自动带回执收口;其它任何
   新漂移类 fail-closed 且完整原文/错误路径进私有取证目录,下轮可判定。
3. 成功收口后才补 06–16 命名截图(计划概览/预算合同卡/候选比较/对照臂/
   重放恢复/导出/移动端)与最终 Web 验收;不以旧回放冒充新鲜生成。
4. 尝试 2 的未知用量保守预留继续保持;已记录合计维持 5 次物理调用 /
   97,162 units / ¥0.188326(本轮 0 增量)。

## 七、2026-09-26 所有者指示恢复:第 4 次 bounded 付费尝试(全线缆绿)+ runtime 1.4.1 预算反馈修复

项目所有者显式指示诊断并完成阻塞工作,授权**一次**新的 bounded DeepSeek
Flash 生产尝试(在已报 3/3 之后的新一轮所有者指示恢复,不重置历史账目;
无自动重试、无未知 POST 盲重发)。

### 尝试 4 全账(本轮唯一付费尝试)

- 付费前:无密钥连通性探测 `POST /responses`(空体)401 / 1.86s(TCP
  0.95s)端点可达;显式删除 paid-attempt-lock 作为本轮再授权。
- **三轮全部 200 且直接线缆有效**:合同集 v1.5.1 + 注册表 1.2.0 下
  `portNormalization: null`、`responseNormalization.kind: none` × 3 ——
  尝试 3 的 `rationaleTextNote` 漂移类**未再出现**(本轮同时在
  LIVE_INSTRUCTIONS 加入了文档建议 (b) 的 *Note 后缀禁发澄清)。
- 用量:3 次物理调用 / **54,230 reported units** / **¥0.116242**
  (pricing-v2 快照估算;round 1: 28,620 / round 2: 8,428(缓存命中 512)/
  round 3: 17,182(缓存命中 512));无未知用量;物理上限 4 未触及。
- 累计已记录:**8 次物理调用 / 151,392 units / ¥0.304568**,外加尝试 2 的
  一笔未知用量保守预留;未触及任何 ¥100 阈值。
- 凭证卫生:Keychain→隔离 Worker,父进程字节归零验证,finally detach,
  `detached:true`;原始凭证从未打印/落盘/入参。

### 失败形态(非线缆、非传输):真实预算欠花费草稿收口

计划新鲜生成完成,但按正式预算合同**诚实收口为 draft**:
`unmet_severe_underspend`,mineralSpent **1,100/2,000**(55%,下限 90%),
瓦斯 185/200 合规。三个提案命名为 `…-2000` 且模型在 rationale 中自称"贴近
上限",实际 Rules 端口核定 A=1,100、B=1,190(均合法但严重欠花费)、
C=ARMY_VESPENE_BUDGET_EXCEEDED(210>200,非法);比较轮诚实回显
`budgetFloorCandidateAvailable:false` 并明文承认 900 矿物残留是草稿收口级
欠花费(S272.2 合同按设计 fail-closed,未把草稿谎报为成功)。

### 离线诊断

- 请求已携带 Rules 菜单的完整价格(`mineralCost` /
  `mineralCostByComposition`),属**模型侧成本算术失败**,非缺数据、非
  schema、非传输。
- 工程缺口:提案循环只在"零合法提案"时重试;全部合法但严重欠花费时直接
  进入比较轮,没有把 Rules 核定的利用率反馈给模型改一遍的机制。

### 修复(runtime 1.4.1,离线红→绿,0 调用 / ¥0)

1. `roster-strategist-runtime-v1.mjs` 1.4.0 → **1.4.1**:提案循环在"无合法
   提案"之外新增**类型化预算下限反馈迭代** —— 当所有合法候选均严重欠花费
   且仍有提案轮次(default maxProposalRounds=2,恰在物理上限 4 = 1 基础 +
   2 提案 + 1 比较之内),把本轮每个欠花费合法候选的 Rules 核定数字
   (mineralSpent/mineralBudget/utilizationBasisPoints/9000bp 下限/贴近上限
   豁免阈值/lost 处置)作为 `budget_floor_unmet_severe_underspend` 反馈随
   既有 proposal-feedback 密封节点返回,请模型修订;宿主永不发明/填补/填充
   阵容内容。仍欠花费则照旧 draft 收口(有界,fail-closed)。
2. 同循环修复**重复候选去重**(byte-identical 重提沿用既有 Rules 核定行,
   记入 trace 但不重复入列),闭合反馈/重试轮重复提案导致的比较构造
   `at_least_two_distinct_candidates_required` 崩溃类(红→绿途中实测暴露)。
3. 提案轮 formal-budget-contract 节点新增 `utilizationFloorMinerals`
   (2,000→1,800)并要求模型按菜单价逐项算出总额写入 rationaleText;
   descriptor 公布 `severeUnderspendProposalsReturnedWithTypedBudgetFloor
   Feedback` 能力位。
4. **聚焦门禁** `--s272-budget-floor-feedback-only`(7 项检查,真实 Rules
   菜单/端口/实验室,0 调用):场景 1 用尝试 4 真实付费候选形状(1,100 /
   1,190 / 瓦斯超限)复现 —— **红**(1.4.0 只跑 1 轮提案,
   `ROSTER_STRATEGIST_SELECTION_UNKNOWN:cand-full`,日志
   `s272-budget-feedback-gate-red.log`)→ **绿**(反馈轮携带两个
   预算反馈条目 + 瓦斯拒绝,修订轮 2,000/2,000 贴近上限豁免收口 active);
   场景 2 持续欠花费恰好迭代一次仍 draft(有界 fail-closed,无第三轮);
   场景 3 首轮合规则三轮序列不变(无回归)。
   绿日志 `s272-budget-feedback-gate-green.log`。
5. 全流程 269-270 门禁在 runtime 1.4.1 下重跑一次(回归面:提案循环与既有
   940/2000 重放),**run7 通过**:`ok:true`,slice269 策略家检查 **88**
   (= run6 的 85 + 0eaaed5 交付但延迟到本次才首次在全流程执行的 3 条注册表
   1.2.0 断言),slice270 实验室检查 21,Provider 调用 0 / ¥0;既有
   940/2000 欠花费重放在新循环下仍 draft 收口,衰退为零。日志
   `s272-full-gate-run7-post-budget-feedback.log`。

### 证据保全(全部保留,旧尝试未动)

- 尝试 4 归档:`attempt-4-budget-underspend/`(失败报告、3 张红acted 收据、
  draft rws-e51c5835 副本、detach 状态、01–05 截图、运行日志);live-v1
  原始目录保持原位。
- 尝试 3 的 01–05 截图已归入 `attempt-3-wire-drift-failure/browser-evidence/`
  (原 live-v1 文件被尝试 4 覆盖前完成归档,哈希一致)。
- paid-attempt-lock 已随尝试 4 重建并**保持存在**:第 5 次 bounded 尝试需
  项目所有者再次显式再授权。

### 剩余条件

1. 新鲜 2000/2000 正式预算达标(active/met)生成**仍未达成**。下一轮(第 5
   次)在 runtime 1.4.1 下进行:欠花费类将自动获得一次带 Rules 核定数字的
   反馈修订机会;成功后才补 06–16 命名截图与最终 Web 验收。
2. 第 5 次尝试仍需所有者显式再授权(删除锁);无自动重试纪律不变。

## 八、2026-09-26 所有者再授权:第 5 次 bounded 付费尝试(4/4 物理上限)+ runtime 1.4.2 拒绝明细反馈修复

项目所有者再次显式授权**一次**新的 bounded DeepSeek Flash 真实生成尝试
(最多 4 次物理模型调用,不得未知 POST 盲重发;此前 4 次账目保留不重置),
并要求失败时主动离线诊断+通用最小修法而不是停等。已删
paid-attempt-lock 作为本轮再授权,run 启动时按既有纪律重建并保持。

### 尝试 5 全账(本轮唯一付费尝试)

- 会话 `rws-1db18338-6855-437f-b342-f6572251b1a1`,runtime 1.4.1 / 合同集
  v1.5.1 / 注册表 1.2.0;**4 次物理调用全部 200**,物理上限 4 触及,
  自动重试 0,无未知用量,凭证卫生同前(父进程字节归零、finally
  detach、`detached:true`)。
- 轮次:round 1 基础(28,103 units,线缆零规范化)→ round 2 提案
  (9,218)→ round 3 提案(9,904;1.4.1 预算下限反馈迭代如期触发)→
  round 4 比较(24,543)。前三轮 `localSchemaValidation.ok:true` 且
  `responseNormalization.kind:none`、`portNormalization:null` × 3。
- **失败收口**:`S272_PLANNING_FAILED` ←
  `ROSTER_STRATEGIST_STRUCTURED_OUTPUT_SCHEMA_INVALID:
  $.comparison.selectedCandidateId:required_field_missing`(2026-09-26T
  05:56:37Z)。byte-exact 原文+完整错误路径入私有取证
  (`forensics-private/failure-…-round-4-db9588925736.json`,0600/0700,
  `rawTextQuarantined:false` 即凭证绊线未触发),公开证据仅哈希
  `failureForensicHash:db958892…`。
- 用量:4 次物理调用 / **71,768 reported units** / **¥0.118047**
  (pricing-v2 快照 $0.014755878 × 8.0,与尝试 4 同一口径,off_peak)。
- 累计已记录:**12 次物理调用 / 223,160 units / ¥0.422615**,外加尝试 2
  的一笔未知用量保守预留;未触及任何 ¥100 阈值。

### 失败形态:两层叠加(线缆 + 语义)

1. **线缆层(新漂移类)**:比较输出 JSON 合法、其余字段齐全,但**完全缺失**
   schema 必填的 `comparison.selectedCandidateId`——尽管其
   publicSummaryText 明文"Selected candidate: cand-marker-goliath-elite-
   near-cap"。承认规范化端口 0 操作(字段不是错位而是整体缺席;从散文
   反推填槽 = 语义发明,违反不发明/不填补纪律,**不做**)。服务端
   json_schema 已含 required,模型仍漏发——Provider 侧强制不可依赖。
2. **语义层(主类,连续第二次)**:即便字段在位也只会 draft 收口——
   模型诚实回显 `budgetFloorCandidateAvailable:false`,全部合法候选最高
   1,660/2,000(83%,下限 90%);四个自称"near-cap"的提案全部
   `ARMY_SLOT_CAPACITY_EXCEEDED` 非法。**工程缺口**:拒绝反馈只带裸
   错误码,不含 Rules 收据里的明细(哪个槽种溢出),模型无法修正槽位
   算术,同一非法形状重复四次。

### 修复(runtime 1.4.2,离线红→绿,0 调用 / ¥0)

1. `roster-strategist-runtime-v1.mjs` 1.4.1 → **1.4.2**:提案反馈的 Rules/
   端口拒绝条目新增**逐字** `rulesErrorDetail` / `portErrorDetail`(如
   `ARMY_SLOT_CAPACITY_EXCEEDED` → `Elite`),slot 类附通用修正指引
   (减少占用该槽种的单位或选用菜单列明补助该槽种的战术卡,再按菜单价
   重算总额);明细字符串全部 Rules/端口自有,宿主永不发明/填补阵容内容。
2. 比较轮密封 response-schema 节点显式枚举必填子字段
   (`comparisonRequiredFields:[basisTexts,tradeoffTexts,selectedCandidateId]`
   + `selectedCandidateIdRule` 逐字拷贝规则),userMessage 明示
   `comparison.selectedCandidateId is REQUIRED`。不改冻结 provider
   profile、不改合同集 v1.5.1 schema 哈希、不增加物理调用上限。
3. descriptor 新增 `typedProposalFeedbackContract` 能力位。
4. **聚焦门禁** `--s272-budget-floor-feedback-only`(同一聚焦门,不重跑
   全流程):场景 1–3(尝试 4 类)保持绿;新增**场景 4**(尝试 5 双类)——
   探针实证 4×小 Goliath = Elite 8>6 触发
   `ARMY_SLOT_CAPACITY_EXCEEDED:Elite`(3 个仍合法 980/2,000,首轮红系
   夹具形状过保守,修正夹具而非产品,与历轮纪律一致);断言拒绝反馈携带
   逐字明细+slot 指引、比较轮节点枚举必填子字段、修订轮收口 active。
   **run2 绿:10 项检查(7+3),0 调用 / ¥0**,日志
   `s272-budget-feedback-gate-142-run2.log`(run1 夹具修正日志
   `s272-budget-feedback-gate-142-run1.log` 保留)。红证据 = 尝试 5 真实
   付费回执/取证 + fail-first 断言设计(pre-1.4.2 无
   rulesErrorDetail/comparisonRequiredFields 键)。
5. 全流程 269-270 门禁**未重跑**(既有 run7 绿,本节改动为纯增量字段,
   其断言均为字段级不含精确形状;版本断言走常量导入自动跟随 1.4.2);
   集成回归由 Codex 集成运行时统一执行。

### 证据保全(全部保留,旧尝试未动)

- 尝试 5 归档:`attempt-5-slot-overflow-and-comparison-wire/`(失败报告、
  4 张红acted 收据、draft rws-1db18338 副本、detach 状态、01–05 截图、
  运行日志、私有取证副本 0600/0700);live-v1 原始目录保持原位,锁保持
  存在。
- 离线诊断探针 `s272-slot-probe-v1.mjs` 与两次定价核算脚本
  (`s272-attempt5-pricing-v1.mjs` / `s272-attempt4-pricing-check.mjs`)
  随证据保留(0 调用)。

### 剩余条件

1. 新鲜 2000/2000 正式预算达标(active/met)生成**仍未达成**。下一轮
   (第 6 次)在 runtime 1.4.2 下进行:slot 溢出类将获得带槽种明细的
   反馈,比较轮缺字段类有显式必填枚举约束;预算语义层(模型在合法槽
   框架内组装 ≥1,800 列表的能力)仍是开放风险,若第 6 次仍收敛于
   欠花费 draft,应评估是否在菜单/提案上下文公开 Rules 核定的槽位占用
   余量(需端口侧新能力,本轮未做,保持最小改动)。
2. 第 6 次尝试仍需所有者显式再授权(删除锁);无自动重试纪律不变;
   本轮未追加第 6 次付费调用。成功后仍须补 06–16 命名截图与最终 Web
   验收,不以旧回放冒充新鲜生成。
