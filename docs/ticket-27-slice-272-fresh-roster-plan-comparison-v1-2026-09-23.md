# Ticket 27 / Slice 272 — 新鲜写表验收:线缆修复已证绿,付费通道三次尝试用尽,High 阻塞报告

日期:2026-09-26(文件名沿用 manifest 允许清单中的 2026-09-23 路径,保证范围审计
`scope.*` 检查持续通过)。状态:**High 阻塞 —— 新鲜 2000/2000 正式预算达标生成
尚未达成;三次 bounded 付费尝试(上限 3/3)已全部用尽,第 4 次需要项目所有者
显式再授权。** trainingTruth:false 贯穿全部证据。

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
