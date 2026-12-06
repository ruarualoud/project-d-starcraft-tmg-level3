# 原房官方部署审计与产品修复

原房 authored-2e06ce5dea965b596e78ba81c980e78957d044ed 保留在 r20，不能作为规则有效整局继续。用户已选择从 r0 重开相同原军表和 Plan；新局仍须权威终局、双席完整 r0 冷验、Wave1 战报/附录及正式 F7。

## 官方对照

[ONE BRIDGE TOO CLOSE 官方卡，第4页](https://starcraft-tmg.com/files/downloads/StarCraft-Protoss-P2P-W3-Card-Sheets-A4_EN.pdf#page=4) 的相邻 L 形入口、54×36尺寸及五个任务点与本房一致。P1红：上边27–54和整条右边；P2蓝：上边0–27和整条左边。影响区是相应入口向内6英寸，并不是把所有单位限制在色带内。五点为(36,21)、(18,21)、(42,6)、(12,6)、(27,6)，世界坐标原点左下，Y向上。

[核心规则§5.6](https://starcraft-tmg.com/files/downloads/StarCraft-TMG_EN.pdf#page=45) 禁止预备队在敌方影响区内结束部署；[Within术语](https://starcraft-tmg.com/files/downloads/StarCraft-TMG_EN.pdf#page=93) 包含接触边界，适用于标准、运输和召唤进场，不限制已在场单位的普通移动。[§9.3](https://starcraft-tmg.com/files/downloads/StarCraft-TMG_EN.pdf#page=80) 将预制地形地图选择与部署卡分开，本房Standard1地形与ONE BRIDGE部署卡并用本身不违规。

## 原房实际违规

r5第二支使徒 player2-exact-repair-3：model-2(26.558,31.137)与model-3(27.998,32.368)的底座跨入P1上边影响区；领队model-1(26.212,33)按本房毫英寸底座精度触边。前两枚是内部重叠，第三枚单独标为Native精度边界接触。签名中的finalModelPositions已经如此，不是之后Phase移动造成。五次普通部署41个底座中，仅r5发现这类违规。签名和重放相符只证明旧内核接受过，不能证明官方合法。

## 产品修复与实际验证

- Native spatial 1.6.2覆盖普通桌边/单位周界的全部最终底座与领队预检；标准adapter1.0.1、relocation1.2.1和lifecycle1.0.2让桌边变体、友方锚点、运输/信标与召唤共享精确进场判定。已在场移动/Phase/Morph不被当成预备队进场。
- 原r4快照上的原样r5拒绝、隔离followers反例、合法r11正例、搜索2次Native取得2合法队形均通过。真实1.26英寸底座贴线拒绝、1毫英寸间隙与圆角外侧正例通过；原六模型单位特殊进场非法/合法消费者通过。历史Wave3全流程回归缺legacy-dataset.json，未运行通过，不能与当前回归混称。
- 冻结发布加入Native及source-data代码树指纹。旧房启动在凭证/Provider之前拒绝新manifest。实测原r20、房间修订80、P1 48/P2 49笔请求和密文哈希不变。
- r15拼错任务点ID不再静默变成空评分；错误或混合ID在候选生成前拒绝并返回精确ID。
- 规划selected比较遗漏：提交说明、response contract和错误反馈明确选中项也必须有比较；保留三份原答，不虚构缺失理由。r20阶段Pass误称finish_activation的原答被身份守卫拒绝，合法/否定/历史描述仍可通过。
- 报告正确区分20动作=17模型+3规则强制(r1/r8/r19)，已知非法部署阻止完整有效报告。新原表局用 --restart-r0 独立导出和冷验。
- 人人Expo实际观战按房绑定红P1蓝P2、四块6英寸区域、真实扫描非实体标记、状态附着模型及公开结算时间线。r20实际截图已确认房号/状态哈希/比分与落盘一致。
- 独立构建的packages链接曾使两份显示文件误写人人树；限定diff后已恢复旧文件，新文件移动备份。新标准导出入口检查editable源码realpath并隔离副本，Metro显式监听只读链接内容的依赖。未修改人人原房或生产发布。

## 文件与证据

规则：packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs、official-standard-reserve-deploy-adapter-v1.mjs、official-relocation-family-adapter-v1.mjs、official-unit-lifecycle-family-adapter-v1.mjs；拒绝分类packages/rule-atoms/official-spatial-proposal-error-v1.mjs。

Agent：packages/online-agent-session/legal-formation-search-v1.mjs、room-backed-spatial-rules-query-adapter-v1.mjs、live-flash-decision-port-v1.mjs。观战：packages/client-domain/deployment-presentation-v1.mjs及类型、battlefield-presentation-v1.mjs及类型、viewer-projection-v3.mjs；apps/starcraft-tmg-expo/components/battlefield/authoritative-battle-workspace.tsx及metro.config.js；scripts/serve-dual-authored-room-observer-v1.mjs、export-dual-authored-human-observer-v1.mjs。

冻结与报告：scripts/support/wave4-native-implementation-fingerprint-v1.mjs、wave4-frozen-match-release-guard-v1.mjs、wave4-dual-authored-simulation-release.mjs、battle-report-integrity-v1.mjs；scripts/run-wave4-dual-authored-match.mjs、export-wave4-original-match-report-inputs.mjs、verify-wave4-original-room-r0-cold-replay.mjs。重开：scripts/prepare-wave4-original-rule-hotfix-v1.mjs、run-wave4-original-rule-hotfix-match.mjs、verify-wave4-rule-hotfix-restarted-opening-v1.mjs。

证据入口 build/wave4-hosted-agent/stukov-taldarim-dual-authored/watch/engineering-repair-verifier.public.json，11项局部检查、原房零改动、实际截图、官方原卡和逐底座审计均有文件。新冻结预检 hotfix-new-freeze-preflight.public.json；原表重开独立目录 restarts/r0-official-zone-20261203。所有轨迹trainingTruth=false，未作策略推广。
