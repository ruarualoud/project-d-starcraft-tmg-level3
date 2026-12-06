# R-D1/R-D2 首个可执行交付：角色材料与候选资产交接

## 修改前的验收卡

Ticket 23 / Slice 249，四路完整工程验收仍为 0/4。本项不发布资产、不调用真实模型、不改正在运行的对局。

原因：V2 discover/propose 仅发送 targetSkillRefs，编辑者没有正文；最终 Skill/Memento 只留在 review 对象，尚无共同资产交接。原 proposer 还会收到包含 heldout 内容的审核 claim，即使删去 pairId，文字也可能泄漏。

方案：保留现有 V2 外层 start/advance/run 与 SQLite CAS。集中编译角色可见材料，给模型稳定的 Skill/策略区块选择句柄；Host 绑定真实路径和父版本。proposer 仅接收完全属于 development 的审核与事实。新增共用候选资产服务，整组保存差异、记忆和来源；只保存隔离候选，不新增发布资格。V2 在候选持久化后自动交资产服务；失败留在该步骤，恢复复用原模型答和候选。

| 生产者 | 消费者 | 交付内容与边界 |
|---|---|---|
| 已冻结 Skill | discover/propose 请求编译器 | 真实策略正文、可编辑区块和短句柄；Host 保留原件/版本 |
| development 判断结果 | proposer | 完整同范围 findings；不剪掉 ID 后转发混合/隐藏文字 |
| proposer 语义选择 | Host 编译器 | 选择 Skill/区块、操作、内容、收益/风险；路径/身份/版本由工程填 |
| V2 已保存候选 | 共用资产服务 | route/owner/experiment 隔离，整组原子写入，无 live 发布 |
| 共用资产提交结果 | V2 外层调度/冷恢复 | 唯一引用；资产已写而父级未收尾时幂等汇合，不重买答复 |

首次、编辑、已保存回复恢复共用同一编译器；未迁移旧记录只作隔离候选，不静默发布。正式 Web、多路方法本体、发布与消费者尚未接好，不能用本项关闭 R-D1/R-D2 或任何整路。

验证：先从实际冻结 Skill 与真实保存输入复现缺正文问题；仅注入模型回复与崩溃边界，使用真实 V2 调度和文件 SQLite，禁止调用实验执行器/模型。覆盖正文送达、隐藏数据隔离、语义选择绑定、整组候选保存、提交后父级失答恢复、跨组/席位拒绝与保留旧版。验证记录在 build/ticket-23-slice-249-input-assets-v1/。

## RW 下一交接（同一 V2，不另造运行器）

前述输入/候选7项与发现/审核2项已通过，后续不重跑。现在补 R-D3/RW 的 Wiki 入口：Host 提供 development 原始决策/结果及来源句柄；知识编辑只给条件、解释、限制与选中的来源。Host 将引用绑定到真实原件并原子保存研究 Wiki 的增量。Wiki 正文送达同一路的发现及编辑角色；未知/反驳记为模型解释，不能变成已证明事实或直接上线。

最终调用顺序：start(RW) → wiki 角色 → Wiki增量CAS → proposing → candidate_assets；随后才进入尚待接通的独立评价。RW不插入RS的discover/实验/judge前置环节。旧RS/无scope走原阶段，不增加付费角色。Wiki父版本只允许同experiment/route/seat；保持每次增量，不重抄全历史。新一期可用父Wiki；每个研究回合仍从显式冻结Skill开始。

RW最终验收只注入Wiki/提案回复，工具执行仍禁止；验证实际 Wiki→提案交接、已存答恢复、知识已保存父级未推进的冷恢复。来源句柄错绑拒绝、未定案例保留和跨路线父版本拒绝复用已过存储门。不能据此称RW的实验/独立评价/发布消费者整链通过。

## 本轮实现与结果

**已实现并通过工程局部交接；四路完整准出仍0/4。** 没有真实复盘模型调用、Native动作、原房写入、发布或Git提交。原正在执行的对局不加载本次离线改动。

最终RW路径：

```mermaid
flowchart LR
  A[冻结的真实Episode与Skill] --> B[Wiki角色：条件、解释、来源选择]
  B --> C[Host绑定真实来源并原子保存Wiki增量]
  C --> D[Skill提案角色：正文、Wiki、选择区块]
  D --> E[Host绑定父版本与路径]
  E --> F[整组保存隔离Skill与记忆候选]
  F --> G[Host重绑Skill依赖并冻结评价包]
  G --> I[已验：隔离产品路由读取候选并执行Native]
  I --> J[待做：独立评价与发布消费者]
  D --> H[有据保留旧Skill]
  H --> F
```

### 具体修改

- `postgame-scenario-review-runtime-v2.mjs`：discovery/proposing收到真实Skill策略正文；语义句柄由Host绑定。Judge限定development；Proposer只读整条来源都属于development的finding，旧混合finding不再靠删ID伪装隔离。RW用两角色Wiki→Proposer，源证据与版本由Host填。候选保存后，外层advance自动交共用资产服务，之后才结束。
- `postgame-learning-assets-v1.mjs`：共用真实SQLite CAS端口，保存整组候选，冲突编辑不落半版本，隔离experiment/route/seat，禁止候选被当已发布资产读取。Wiki按父版本存增量，未定与反驳保留为模型解释；源句柄绑定原Episode/decision/checkpoint，不手写原生回执。
- `verify-slice249-input-assets-v1.mjs`：仅本次缺口的单步验证；外部Reviewer回复和故障边界注入，其余是实际V2调度、编译器及文件SQLite。真实两局各选一个原动作，保留原件路径/hash；没有用这些缩减样例声称完整多局复盘或效果。

### 证据（同一通过项未重跑）

目录：`build/ticket-23-slice-249-input-assets-v1/`，约20余MiB，没有复制房间库或整个历史。

1. `red-result.json`：实际外层入口复现缺Skill正文。
2. `green-result.json`：7项通过：正文与隐藏来源隔离、保存答冷消费、Host字段绑定、资产已写父级失答恢复、跨组/席位及live拒绝、保留终态、冲突编辑与最终冷读。
3. `roles-result.json`：2项通过：发现语义选择→真实实验后继边界（未执行实验）；development审核→提案后继及冷读。
4. `wiki-result.json`：最初5项局部知识存储/角色交接证据。其Wiki→discovery顺序已被下一项替代，不能算最终方法流程；原始证据保留。没有因角色顺序修改重跑不受影响的来源/存储/权限门。
5. **`wiki-direct-result.json`：最终RW新增3项通过**。复用已存Wiki答，Wiki保存后父级未推进时冷恢复直接进入提案；模型选topic/Skill区块，Host绑定真实来源和父版本，生成隔离草稿；修改与保留两分支完成并冷读一致。2个角色请求槽，不暗中先跑RS实验。原始请求在`wiki-direct-propose-request.json`，最终状态与候选在`wiki-direct-completed.json`、`wiki-direct-assets.json`。

注入作者修改了一条真实Skill策略的风险说明，仅用于证明保存及引用；**不是实际策略优化成果**。这些候选不满足当前在线Registry的接受条件，本轮不修改Registry或放行。

### 明确余项

- R-D1：正式多局/写表Plan索引与按信息模式的全量权限筛选；当前只是实际导出样例的消费边界。
- R-D2：完整新旧Skill依赖绑定、接受/回退、条件案例查询及产品消费者；当前只完成研究Wiki与候选隔离保存。
- R-D3：RW实际知识到有效策略的模型验证，以及其候选到独立评价/消费者；RS/RMV各自剩余后继。这里不因V2支持任意数量Skill就宣布旧V1已迁移。
- R-D4/R-D5/R-D6：RH完整调度、各方法与已过配对评价的正式交接、网页及下一局消费者仍待。
- 四路工程完成前不新增真实复盘调用。

后台独立观察（06:12Z）：达拉姆R2 movement/74动作，driver存活。Daybreak驱动退出，failure.json明确网页等待`agent-agent-match-control`可见超时；页面已到local r34，导出记录停在replay 5/34。本项未修或恢复该对局，也未把它误称模型失败/重开一局。

## 下一段验收卡：研究候选到真实评价动作

R-D2/R-D5。当前产品不是旧Registry四项入口，而是current-product-strategy-routing和Provider的三项总规则/本族/定向对抗路由；完整包保留其它势力及依赖。新增共用评价包编译器从已存研究候选与原冻结包生成隔离包，Host按父版本重绑内部Skill依赖，不修改源规则身份或战略文字，不伪装replay_passed。保存后冷读复用；同资产错基线拒绝。正式配对branch factory校验本席作用域，拒绝对手使用研究候选。

必要验证：复用上轮Wiki最终候选及已通过真实来源，不重跑旧门；注入决策回复，在实际产品双席工厂和Native中执行一个合法动作，检查请求确实读到新Skill版本/正文，结果保存并冷读。错误基线/越席/未接记忆消费应在开房前拒绝；仅Skill局部交接，不声称独立评价、发布或四路整链已通过。已有旧Registry不改，当前房间资产不变；联合记忆候选未接消费者则明确阻断，不能静默丢弃。

## 候选到产品消费：本轮结果

2026-11-10，`build/ticket-23-slice-249-candidate-handoff-v1/result.json` **4/4通过**，执行一次；0真实模型、1个隔离Native动作、0原房写入。已过的输入/Wiki/配对门没有重跑。

1. 读取上轮实际保存的注入RW候选，编译完整11项包；战略文字只保留作者选定修改，其他项只重绑内部Skill依赖。源数据/规则身份不改，旧包不变，研究状态不改成`replay_passed`。
2. 文件SQLite冷读重复prepare得到同一版本；错误基线、越席、尚未接通的联合记忆消费在创建房间前拒绝。未把暂不能消费的记忆静默丢掉。
3. 实际双席产品工厂读取冻结来源，现用三项路由与Flash共用的正文resolver读取新Skill正文；注入一个合法Pass，其余交当前Native执行。回放匹配，来源原字节未改变；对手仍使用旧包。
4. 执行结果落盘后冷恢复直接返回原结果，没有重开房或第二次决策。

源码：新增`packages/strategy-skills/postgame-evaluation-bundle-v1.mjs`，包括研究包编译、依赖重绑、作用域校验及持久化prepare；`scripts/support/slice249-product-branch-factory-v1.mjs`接真实消费入口；新增定点验证脚本`verify-slice249-candidate-handoff-v1.mjs`。共用旧Registry不变。

实际读取的三项正文保存在该目录`branches/*/player1/received-strategy-snapshot.json`；对手在player2对应文件。动作请求摘要和Native结果也保留。此处替代的是外部决策回复，不是规则回执；没有实际调用Flash，因此不声称已验真实模型遵循新策略。

**不能据此宣称完整RW或四路线通过**：尚未完成候选的独立评价→版本选择/回退→正式下一局消费者；记忆消费者明确未接通；新包不会注入当前比赛。工程样例只改风险说明，不是策略改善证据。四路整链仍0/4。

正式CLI交接：`run-slice249-product-comparison-v1.mjs`的prepare/run-live接受Host配置learningAsset（只读数据库路径/assetId/scope），从保存候选自动生成evaluation bundle再到既有pair.create。不允许同时夹带不同手写candidate；只读源库禁止commit，旧直接bundle配置保持原行为。只验证prepare→真实pair持久化和源文件不变，不启动新模型/动作。

正式入口结果：`build/ticket-23-slice-249-candidate-handoff-v1/cli-result.json`两项通过：真实CLI prepare已到pair ready、候选由保存资产编译；SQLite只读源字节一致且拒绝commit。0模型/0Native，未重跑前述4项。`sqlite-postgame-review-store-v2.mjs`仅增加显式只读模式，旧调用默认不变。CLI配置位于同目录`cli-config.json`，生成的pair在`cli-product/review.sqlite`。

用户批准后清理了上述隔离工程房的可重建数据库；实际来源房间、review.sqlite最终结果、请求/回复正文、报告均保留。清理清单及逐文件SHA256在`build/systematic-repair-20261110/daybreak-runtime-continuation/cleanup-receipt.json`。通过证据仍有效，不能据数据库清理重新跑已过门。
