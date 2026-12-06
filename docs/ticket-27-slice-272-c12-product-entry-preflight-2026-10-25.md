# T27 / S272 / C12：新鲜 A/B 产品入口预查

2026-10-25。**只读入口/输入预查完成，不是生成验收。** 未初始化产品、读取凭据、调用模型、运行规则或创建新工作流。C04跨回合范围仍待用户确认，不能据本文件跳过C04。工程清单仍10/12，正式Plan0/6、新局0/12。

## 已核对的产品入口

`scripts/run-slice272-product-generation-v645.mjs`是薄客户端，通过`product.handle`调用真实`/workflows`路由；不是直接调用角色执行器的离线夹具。HTTP路由将创建、运行、暂停、记录读取交给同一个`roster-decision-product-journey-v1.mjs`，后者通过产品`openDecisionWorkflow`创建同一个`roster-decision-workspace-run-v1.mjs`。

核对位置：

- `roster-planning-workspace-http-v1.mjs:85`：Web/App的`POST /workflows`、`POST /workflows/:id/run`及`trace/evidence`端点。
- `roster-decision-product-journey-v1.mjs:72`：新UUID、新目录；`initializeDraft`明确`plan:null`。
- `roster-planning-product-module-v1.mjs:418`：同源Rules/Builder/Skill端口；新目录以runId隔离。
- `roster-planning-product-module-v1.mjs:562`：fixed检查已有军表合法且满额；editable无输入军表时初始化空数组。军表/Plan初始化仍须实际新建时验证，不能用源码检查代替。

因此下一步复用已有入口，无需新造一个“验收生成器”。新运行不能携带`--resume`、旧错误恢复参数或旧Plan。

## A/B共同输入与真实来源

| 项目 | 本机已定位的输入 | 边界 |
|---|---|---|
| 配置 | `build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json` | 只提取fixtureRoot、mapConfigurationFile，未复制整个private配置 |
| fixtureRoot | `/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3` | 既有冻结缓存；不下载新数据、不用fallback；本次未重跑已通过加载器 |
| 地图 | `build/ticket-23-three-arm-performance-baseline-20261010-v1/query-contract-audit-v30/roster-deliberation-live-v43/map-configuration.private.json` | standard-d6-1，54×36英寸；两组同图。文件1033054字节，原字节SHA256 `94caf45992b948742d12391717764dbf0c7b20864633012f67a7ddabbea74407` |
| 规则/任务 | 产品初始工厂默认Hold Position（`faction_cards:mission_hold_position`）与Gauntlet（`faction_cards:2NdngLtIeZAprsWr25hM`） | `validateSetup`绑定实际工厂任务/部署，不让客户端自填另一任务标签。最终以新Run的Native missionBinding为证 |
| 双方 | player1 `tactical_cards:terran_armed_forces`；player2 `tactical_cards:kerrigan_s_swarm` | 2000分/Standard/open_roster。对手参考军表由同一产品配方提供，非新模型生成对手Plan |
| 模型 | 现有公开档案V2，`deepseek-flash`、temperature0、topP1、thinking disabled，单请求240秒 | 只是本机配置，不表示服务当前可用或公告已核实。未联网/探测/读Keychain；真实返回型号与用量另记 |

地图配置中的`rulesAuthorityGranted:false`等字段属于**美术/作者约定输入**，不是最终房间规则回执。不能据这些输入字段断言地形已加载或没有加载；新建产品时须读取实际编译/Rules地图事实。此预查没有重新验收九图。

锁文件`content/official-development-tranche-s75-111-source-lock-v1.json`已定位，15121字节，原字节SHA256 `1ab8db49398f45e0bcf788c5ae2d570c6c1c99033fb5aaac24bf4ec1a39a1f29`，声明lockHash `1adbdb652fafc09d01887981a3ae86f69e65e1f1480d804156a8da1d4d1757a1`。这是来源记录，不是新建哈希拦截。此前导出原字节差异与本机规范化加载的区别仍按原报告保留，不重新跑冻结门。

## 两组差异

- **A固定军表＋新Plan**：当前驱动从`build/slice272-projection-owner-v565-inlKbk/workspace/decision-workflows/projection-owner/workflow.json`读取draftRef `b900581b1985e96297a1fa7b7d1e840dccda43100149dac62367e44047651afa`，只提取其`candidateInput`。9单位：Raynor、Goliath、Marauder×2、Marine×2、Medic×3；军表升级和三张卡原样保留。该candidate按JSON.stringify的SHA256为`293fe9c693259a4a906dfcdd868f0684094e50bf69e7700c0fb4e2525f92d992`。本次不是重新认可其战略优劣或合法性；新建时仍由产品Builder校验，不能静默换成另一预制表。
- **B从头写表＋新Plan**：不传candidateInput，产品创建0单位/0卡的初始草案；由模型在同一个工作流里写表、写Plan、Teach和联合修订。不是把A的表复制后称为从零生成。

从工作树运行已有命令即可（**下列未执行**）：

```text
/usr/local/bin/node scripts/run-slice272-product-generation-v645.mjs --mode fixed
/usr/local/bin/node scripts/run-slice272-product-generation-v645.mjs --mode editable
```

驱动分别生成新输出目录；不共享旧writer，不重置旧账。HEAD仍`aa4e3aca149410bfe4eb378a10aa8ecfa7a21a13`，有本批未提交修复；HEAD单独不能代表执行代码。启动前记录当时工作树差异，不能把这次静态预查写成Git已提交或已发布。

## 逐步记录如何取得

- Journey在onRequest保存`request`、实际角色`providerInstructions`和`encodedProviderInput`；onReply保存公开输出、回执、用量及耗时，trace.jsonl提供稳定traceId。
- 同Run的work操作记录提供requestRef/replyRef；工具原始参数、结果在不可变artifact中，trace摘要不是完整工具结果的替代。
- 每次draft提交后的draftRef/revision用于真实军表与Plan对照；需要从实际事件串联，不能用设计图充当执行图。
- `/accept`需要当前revision、最终审核和已完成的策略比较；驱动只跑到边界，不自动冒充用户验收。`ready_for_release`不等于正式接受或策略更优。
- 公开Provider输出过滤隐藏推理字段；最终报告只引用允许公开的理由和工具证据。不得把私有配置、凭据、完整HTTP头或隐藏思维链导出。

后续实际验收仍要看：A/B真实初态、原生地图/任务与工具能力、至少一条完整Teach取舍闭环、预算/合法性、必要未知收敛、最终正文、六能力证明及与旧版的同条件策略比较。入口可用和文件存在不能签这些项。

## 当前未执行原因

C04/TG06已知历史强依赖“到达回合”，但当前实验执行器明确禁止跨回合。用户尚未回答是否新增有界单单位时序实验。此预查不以更窄的当前动作查询偷换该义务，也不默认放开多回合模拟。该选择确认并完成对应工具交付后，才进入新鲜生产。

## Harness记录

`harnessLoopUsed=true`，`targetGames=[starcraft-tmg]`，`promptPackRoutes=[harness_optimizer_prompt]`，`harnessToolsCalled=[]`，`uiTraceEvidence=[]`，`agentDecisionEvidence=[]`，`memoryTraceEvidence=[]`，`trainingTraceCandidates=[]`。只读本机源码/明确配置/候选，不调用Provider或Native；无新产品验收数。`rollbackOrDemotionRules=实际新建输入/路由不一致时撤销相应静态入口结论，不改旧记录凑通过`；`userVisibleChecks=上表来源及A/B差异`。
