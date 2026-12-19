# 副官读取当前战桌操作的试验

2026-12-18 · `codex/adjutant-first-round` · 起点 `efc7f385` · 中文网页 · 离线

## 结论

普通按钮和表单可以直接提供当前显示的名称、顺序、可用状态与校验结果。地图手势仍需由处理手势的组件声明起点、目标及效果。接入时只需给操作一个稳定标识，并让组件使用共用的界面定义。调整这些按钮的文案、位置或表单字段顺序，副官侧不需要另外修改教程。

本次用实际战桌、带练面板和原生行动表单组件做了两次浏览器对照。房间投影、预览响应、角色会话和表单的地图目标回填用离线夹具。副官教学证据使用产品里的 `teachingEvidence`。未调用真实模型，没有新开双席房或做真人新手测试。

## 玩家视角的对照

两次都使用同一份教学逻辑。改版只在测试打包时生效，保留产品原有名称和顺序。

| 检查 | 原版 | 改版 |
| --- | --- | --- |
| 战桌入口、定位、预览 | 行动 → 预览 → 确认并应用 | 部队指令 → 预览 → 确认并应用 |
| 字段顺序 | 先填能力选项，再点「在战桌上选目标」 | 先点「去地图挑目标」，回填后再填能力选项 |
| 布局及视口 | 纵排，1120 像素 | 反向横排，680 像素 |
| 表单完成后的可见按钮和副官证据 | 预览此行动 | 核对此次行动 |
| 真实地图点选 | 视线工具提示选观察模型，切换测距，点两处后显示英寸数值，再退出 | 同样通过 |
| 点击定位 | 目标滚到可视区，未触发操作 | 同样通过 |
| 同一战局修订下切换表单和预览 | 隐藏旧回复，停止尚未发出的旧问题，停在确认按钮 | 同样通过 |

校验脚本还检查了禁用原因、重复入口、卸载、切席、过期修订、伪造标识、私人文本、规则模式隔离和预览不自动执行。14 项通过。历史 53 个操作仅核对按钮名称和落点提示是否能由新定义解释。双席计分结果见[前次报告](./first-round-teacher-20261217.zh-CN.md)，本次没有重新执行前次对局。

## 维护方式

- [按钮与字段定义](../../../packages/client-domain/table-interactions-v1.mjs)供 UI 和副官共用。调整显示名称只改这里，客户端和服务端应使用同一版本。新增手势或改变行为时，同时更新相应控件的手势与结果说明。
- [战桌接入](../../../apps/starcraft-tmg-expo/components/battlefield/authoritative-battle-workspace.tsx)从按钮、地图工具和选择器取得实际状态。[表单](../../../apps/starcraft-tmg-expo/components/battlefield/native-action-form.tsx)按渲染顺序登记可见缺项，复用表单校验和骰子预算。未接入的自定义控件、外部房间页和未来的复杂手势仍需接入。
- [只读查询](../../../packages/client-domain/interaction-registry-v1.mjs)按房间、席位和修订隔离。[React 接口](../../../apps/starcraft-tmg-expo/lib/level3/table-interactions.tsx)随挂载和卸载更新。带练面板可本地刷新，向副官提问时附当前步骤。明确的操作问题也在浮动聊天入口读取快照。没有新增独立 MCP 服务。
- [首轮教学](../../../packages/client-domain/first-round-guide-v1.mjs)决定学习目标和规则理由。[副官服务](../../../packages/product-composition/companion-teaching-v1.mjs)只接受公开的操作标识、已知阻断原因和当前修订。自定义标题、原始界面错误和事件回调不作为模型指令。局面和行动合法性仍由裁判负责。
- 本分支未同步其他开发树中的新版 Wave4 表单规划器。网页定位依赖浏览器滚动能力。浮动聊天到真实模型的整条链路、真实战斗及移动设备操作尚未重跑。

## 复验记录

从本工作树读取已有依赖，测试使用仓库内的来源数据，无安装。浏览器禁网，测试变体只在内存中构建。使用已有项目依赖时，将 `NODE_PATH` 指向包含 esbuild 和 Playwright 的模块目录，`TEACHING_SOURCE_ROOT` 指向含冻结来源数据的 StarCraft 工作树。

```sh
node --test scripts/verify-first-round-teaching-v1.mjs scripts/verify-ui-interactions-v1.mjs
node scripts/verify-ui-teaching-mutations-v1.mjs
```

| 字段 | 记录 |
| --- | --- |
| ctx2skillLoopUsed / harnessLoopUsed | true / true，先观察错误再补充字段名称和过期请求保护 |
| targetGames / roleRoutes / promptPackRoutes | StarCraft TMG / novice_teacher / standard_roleplay 下的 rules、table |
| skillsRead | game-room-teaching-agent、ctx2skill-rule-skill-loop、agentic-harness-evolution-loop |
| skillsGenerated / promotions | 无 |
| judgeTestsRun / crossTimeReplayResult | 14 项离线校验、2 版浏览器对照。旧标签与落点 53/53 兼容，无新房回放 |
| harnessToolsCalled | read_current_ui、list_available_interactions、describe_interaction、read_current_step、explain_disabled、read_interaction_result，均为本机只读函数 |
| uiTraceEvidence / userVisibleChecks | 见对照表与[离线浏览器脚本](../../../scripts/verify-ui-teaching-mutations-v1.mjs) |
| agentDecisionEvidence / memoryTraceEvidence | 组件提供实际步骤，读取教学证据核对提示。未写入角色记忆 |
| trainingTraceCandidates / trainingTruth | 界面变更仅供回归 / false |
| blocks / remainingRuleGaps | 不改变裁判规则。未检验新版 Wave4、所有特殊表单和当前版模型口吻。工作树环境只做仓库内检查，未查全局配置或凭证 |
| rollbackOrDemotionRules | 入口重复、不可用或不可验证时停止指示点击。退出带练取消高亮，操作始终由玩家手动确认 |
