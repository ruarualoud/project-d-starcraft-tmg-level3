# Ticket 27 / Slice 272 — 诊断记录:940/2000 欠花费根因与 S271 retained-replay 收口原因

日期:2026-09-23。状态:诊断完成(只读分析,0 Provider 调用 / ¥0)。
本文件是 Slice 272 的第一个交付点:在改任何代码之前,先把两个"为什么"
写成可引用的记录。证据来源:
`docs/ticket-27-slices-269-270-roster-strategy-and-live-plan-v1-2026-09-22.md`、
`docs/ticket-27-slice-271-roster-planning-workspace-v1-2026-09-23.md`、
旧工作树 `ticket-27-slice-271-roster-planning-workspace/build/ticket-27-slice-271-roster-workspace-closure-v1/roster-workspace-acceptance-report.json`,
以及本工作树中的运行时/合同源码(只读)。

## 一、为什么上一份 Rules 合法军表只用了 940/2000 Minerals

### 事实层

- S269–270 第 9 轮(repair round 9,合同集 v1.2.0 / runtime 1.2.0)通过的
  军表 `terran_marker_hold_balanced_core`:**940/2000 minerals / 90 vespene**,
  Rules 合法,planStatus=active,成为 retained 成功结果。
- 列表质量重开后的第 12 轮(persisted-resume,零新调用)收口计划
  `cand_b_hero_raynor_double_elite`:1,430/2000 minerals / 120 vespene,
  Rules 合法,仍非 near-cap,被记录为"本轮诚实结果"。

### 机制根因(自内向外三层)

1. **Round 9 通过时预算合同根本不存在。** 合同集 v1.2.0 / runtime 1.2.0 的
   验收条件只有:Rules 合法性(Builder 端口裁定)、输出结构/身份合同、
   无宿主排序。合法即成功,花费水平不在任何合同里。
2. **269.14 预算利用合同(runtime 1.3.x,合同集 v1.3.0+)只有"近上限"
   (near-cap)机制,没有利用率下限。** 具体三个结构性漏洞:
   - 阈值来自 Rules 菜单最便宜可购买增量(该菜单 10 minerals,即预算的
     0.5%),只约束最后 10 矿;940/2000、1430/2000 都远在监管之外。
   - 合同仅在"存在 near-cap 合法候选而模型未选"时要求公开理由
     (`justification_required_when_near_cap_available`)。建议轮合同不约束
     候选的花费水平,模型只要永远不提接近预算的候选,整个机制 vacuously
     satisfied——round-12 正是如此:四个候选三个非法、唯一合法的
     1,430/2000 也不 near-cap,于是
     `nearCapLegalCandidateAvailable=false` → justification `not_applicable`
     → 会话通过。
   - 最终计划**无条件**以 `planStatus: "active"` 创建
     (`roster-strategist-runtime-v1.mjs` 收口处),计划与会话收据中没有任何
     字段区分"正式预算合同达标"与"合法但严重欠花费",UI 也无从显示。
3. **产品层把"Rules 合法"当成了"生成成功"的充分条件。** 预算上限由
   Rules/Builder 拥有并正确裁定(2000 是上限,不是下限,Builder 判 940/2000
   合法是对的);但"正式 Standard-2000 军表应达到的最低利用率"从未被任何
   版本化产品合同定义,更未在 UI 显示。list quality 被推给 S272 对局评审,
   生成链路本身却没有正式预算合同——这就是 940/2000(47% 利用率)能成为
   retained 最终结果的根因。

### 结论

这不是 Rules/Builder 缺陷(上限裁定正确),也不是无限重试能解决的问题
(每轮输出都合法)。缺的是:**一个来自 Rules/Builder 预算与菜单、容差由
版本化产品合同显式定义、并在 UI 可见的正式预算验收合同**,使严重欠花费
结果在生成链路内就不能以"最终成功(active)"收口。

## 二、为什么 S271 只能用 retained replay 收口

1. **S271 manifest 授权的付费生成已经用完并成功。** Run 3(4 次物理调用 /
   59,810 reported units)产出了合法候选、真实 Rules 裁定、计划 v1→v2 与
   全部 retained replies;该付费通道按 manifest 关闭,没有剩余授权额度。
2. **之后发现的全部缺陷都是 UI/验收工具/传输类,没有一个使付费内容失效:**
   - Run 1 `S271_PLANNING_FAILED`:失败证据不精确 → 271.4 修复证据绑定;
   - Run 2 `ECONNRESET`:同步 Rules 求值阻塞事件循环导致的客户端
     keep-alive 竞态 → 每请求新 socket + detach 前 settle;
   - Run 3 断连卡片不渲染:静态 origin 对 API 路由返回 index.html(200
     非 JSON)被分类为 `ROSTER_WORKSPACE_RESPONSE_INVALID` 而非
     `disconnected` → 纯客户端状态分类修复(271.5),另有 fresh-worktree
     只读夹具根路径修复。
3. **产品不变量决定了收口方式。** "No paid Provider call is implicit"、
   无自动重试、同一验证命令无新代码不重跑。断连分类 bug 是 0 调用即可证明的
   客户端行为;为了重新截图而再付一次生成费,等于花钱证明只能用 ¥0 证明的
   东西,且会制造一份与付费内容无关的新 artifact,反而混淆证据链。
4. **工作区服务原生支持零成本重放。** 无 deliberation factory 启动时,
   retained replies 可字节级重放(plan hash 一致性校验),因此
   `--replay-retained-authorized` 闭合门以 0 调用 / ¥0 证明 22/22 UI 检查、
   16 张截图。S271 只能也应当以 retained replay 收口:付费通道已按
   manifest 用尽,剩余工作全部是 UI 类。

### 对 Slice 272 的直接教训

- 新鲜真实生成(本 Slice 交付点 2)必须在**修复后的预算合同**下进行,
  一次锁定的付费生成同时服务 Rules 收据与 Web UI 端到端验收;若其后只发现
  UI 类缺陷,同样走 retained replay 闭合,不再付费。
- 机器可读报告必须区分:新鲜 Provider 调用(本轮)、重放(retained)、
  Rules 真值(Builder 裁定)、Agent 建议(公开理由)。

## 三、修复方案锚点(详见后续子切片文档)

1. 产品合同(`roster-plan-contracts-v1.mjs` → 1.1.0):新增版本化
   `ROSTER_FORMAL_BUDGET_CONTRACT_V1`——预算与菜单来自 Rules/Builder
   (Builder 枚举的 mineralBudget 与最便宜可购买增量),利用率下限容差
   (9/10)由产品合同显式定义并带 UI 展示文本;计划新增 `budgetAcceptance`
   块,`active/revised/completed` 必须以预算合同达标为前提,未达标只能
   `draft`(明确不是最终正式成功)。
2. 运行时(→ 1.4.0):比较轮 sealed context 发布每候选是否达标与下限容差;
   `resourceUtilization` 增加两个回显字段并 fail-closed 校验;存在达标合法
   候选却选择未达标候选时 fail-closed;最终计划按达标与否决定
   active/draft,会话收据绑定预算验收结果。
3. 输出合同集(→ v1.5.0)与规范化边界同步新字段。
4. 工作区服务与 UI:目录/会话投影暴露预算合同(下限、阈值推导、展示文本),
   计划概览/候选比较/工作清单显示利用率与达标徽标,并显示 S272 对照臂身份
   (Agent 计划 vs `planStatus=no_pregame_plan` 预制军表)。
5. 先红后修:在既有 S269–270 聚焦门中以 round-9 真实形态(940/2000、无
   near-cap 候选)做离线重放,先证明旧行为(计划以 active 收口),修复后
   证明同一形态只能以 draft+未达标收口,达标/豁免路径仍以 active 收口。
