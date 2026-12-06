# P2/P5 E12：紧凑作者命令使用同一字段归位合同

## 真实失败与范围

D `SHfF8N` 的 r23/e4658 已停止。最后付费回复 `14b048957ccb7756fba2eebd8652a16f85fbe288ff32e1b7dbede6e907e3a139` 把五个 decision 字段放入了 nextInvestigation，同时漏了 candidateQuery。当前 operationState 记录 11 条 schema 问题；work.resultRef 仍是上一轮“必要问题没有后继”的结果，不能把它当最新失败。

普通作者回复已有 `projectSchemaOwnedParentFieldsV1`，但紧凑作者命令先经自己的 schema 校验，未使用同一归位能力。这是具体 P2 Interface 不一致，不是所有策略问题的解释。

## Producer → Interface → Consumer

- Producer：Provider 原始命令与**当次实际发送**的 schema，原件不变。
- Interface：紧凑作者 mapper 在校验前调用现有 schema-owned 一层父字段归位。仅归位 schema 明确属于父层、父层未占用、子层未声明的字段；值逐字不变，不猜字段、不覆盖冲突、不生成新对象。
- Consumer：原命令 schema、问题账本合并、来源/能力/策略校验及 Product Run；无新角色、无新 prompt 流程。
- 失败后继：缺少 candidateQuery 仍由原作者纠错，不补 null。未来整队控制未被证明、卡牌机会成本判断也不因此通过。无额外工具执行、无策略批准。

## 工程门（真实请求前）

使用真实保存 D 请求/回复复现 11 条错误；修复后应仅剩真正缺失的 candidateQuery。再用明确标注的异常注入验证冲突不被覆盖、语义/原查询不变。通过同一 Product Run 的保存回复重验入口，在隔离状态中检查错误落盘、没有生成调查或改稿，冷恢复保留停点。Provider/Native 均禁止调用，原 D 字节不动。

这只修工程字段归位，不保证模型下一次修好，更不把 D 算最终产物。原三次失败和费用保留；没有真实恢复授权操作自动执行。

## 并行已完成事项

B 原 FQEHDv r8 经原产品 `/workflows/:id/accept` 返回 HTTP 200，`formalPlanAccepted=true`，未开局、无新模型请求。薄客户端 `scripts/accept-slice272-product-generation-v645.mjs` 不接 Provider、不生成或恢复工作，只调用已有发布 Interface。原 B r5 保留；正式实验组仍为历史 A/B 2/6，不把 B 修订重复计数。

## 实际工程结果与剩余工作

- 修前 `build/slice272-command-ownership-e12-jULCqP/result.json`：RED，保存回复确实产生 11 条 schema 问题。
- 修后唯一对应命令 `build/slice272-command-ownership-e12-YlsPsr/result.json`：GREEN，五字段归位，剩一条 `candidateQuery` 缺失；显式测试注入 null 后字段/原查询/原账本不变，冲突与缺少 proofContract 仍拒绝。注入不写入 D。
- 同 Product Run `revalidateRoleReply → advance` 消费原付费回复，保存真实缺参停点；冷打开仍保留原草案、全部原调用和失败，无调查派发，无 Provider/Native/原生产写。没有重跑其它已经通过的门。
- 生产仅修改 `roster-workflow-author-command-v1.mjs`，复用已有父字段归位 Module，mapper/新请求合同为 1.8.1。没有新的格式猜测器，没有替作者补参数/结论。
- B 发布操作实际退出 0；发布原件 `build/slice272-resource-author-c28-FQEHDv/workspace/decision-product-journeys/resource-author-slice272-resource-author-c28-FQEHDv/acceptance.json`，Plan hash `009200e6f2a9c9441c81d37c6434d0ee8c323c6eefea3e0d67bd28f5cf99f71f`。该操作没有重跑审核。启动时一个不存在的绝对 Node 路径未能创建进程，随后使用环境现有 `node` 成功；不是第二次发布或第二次测试。

**真实语义未解，不放行 D**：r23 Teach 已主动质疑“未选卡只有槽位”，作者已读 Dropship/Factory 原文，但仍以矿耗尽/槽位满推断不能买气体卡，并把位移/治疗排除在控点价值之外；这是待独立判断的事实/策略理由，不由工程代写。最新调查又想用单单位时序工具测四支 Marine 的同时到达/控制；现有证据不证明该联合谓词。不要把一层字段归位通过当成这一实验已可执行。

下一顺序：明确 D 单单位时序的参测范围/控制效果是否在作者→工具合同中对齐，检查一次当前能力输入；必要工程缺口先单步，再让原作者有界纠错。C 同比较三轮停止保留，不再原样重跑。所有对局仍 0/12。

`harnessLoopUsed=true`；targetGames=starcraft_tmg；本项路由=harness_optimizer/fact_probe；工具=原产品accept与隔离Run重验；UI未改、无浏览器新验收；原模型公开回复/请求/工具证据与费用保留，trainingTruth=false；若归位覆盖父字段、制造值或放过缺参，应撤回该 mapper 变更而非放宽准出。
