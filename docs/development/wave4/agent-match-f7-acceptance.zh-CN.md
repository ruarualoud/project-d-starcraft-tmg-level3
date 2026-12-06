# Wave4 v31 离线机机与 F7 输入验收

具名 CLI 离线场景已自然终局，并通过终局后的新进程验收。通过范围为同版双席权威执行、完整公开包重放和 F7 只读输入。真实 LLM 决策、Web 通用机机入口、四路学习效果和 MCTS 训练闭环均未由本轮证明。整体进度保持 33/36。

本分支 `codex/wave4-v31-machine-f7-external` 从 `ea0e75fe872e8b5a7613dc2b0a6e74ee1ebc6fd2` 建立。代码与隔离运行数据位于 `/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3`。未提交、未推送、未生产发布。

## 实际结果

| 项目 | 本轮证据 |
| --- | --- |
| 自然终局 | r235，第5轮；`mission_scheduled_round_limit`；P1 0 : P2 5，P2获胜，无投降 |
| 实签动作 | 235；P1 139，P2 96（包含权威阶段推进动作，不等同战术决策次数） |
| 逐步断言 | 235条提案、预览只读、确认、签名、幂等与决策前视图绑定通过；每动作1次确认、2次apply、仅1条接受迁移 |
| 双席 | 终局状态哈希、绑定、胜者、分数一致；两席 replayRoom 均 matchesCurrent |
| 完整公开包 | 新进程读取导出初始Envelope及235条回执，从r0交给原Native规则引擎重放，终局哈希一致 |
| 随机性 | 11条非空、已签名 chanceReveal 回执；未替换骰点 |
| 冷恢复 | 本次验收新增 0 条动作；r105签名前缀保留 |
| 错版请求 | 发布、manifest、dataset、能力范围、地图5种不匹配请求均在开房前拒绝 |
| 提案规范化 | 40条由Native补默认值；提交值与数组顺序逐项保持，规范提案哈希与签名一致 |
| 模型/费用 | Provider调用0，估计费用0元；没有Skill、Plan、记忆或训练资产更新 |

机器可读结论：[result.public.json](/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-agent-f7/88391446-0908-4191-804e-75ab10cb4173/result.public.json)。验收进程退出码0，status=`passed_scoped_offline_match_and_f7_readonly_input`。

## 冻结版本与场景

| 字段 | 值 |
| --- | --- |
| releaseId | `wave4-u98-c88-r50-pvp-data-engineering-v5` |
| candidateManifestHash | `0adde6a6f9123bc148cba76ad07808f5607fe0794b74a5a6d12286a6ef493aa2` |
| datasetHash | `66a15120a2f995707e3b5271753c754b581050ec14665a2eb4245f2651e1ae25` |
| abilityScope | `scoped_native_abilities_v31` |
| setupId | `wave3-standard-v1` |
| mapConfigurationHash | `b4e2737473d399ca1b8607729ff19f6b0e4f51ff78036677551aa52344cd4064` |
| preset | `alarak_prepositioned_round1_v1` |
| boundManifestHash | `d056fa686f21ad68ab144fb58f30f7af67c96c1c64d752a53d973eb8aaaf98aa` |
| matchBindingHash | `67cc652559c6f11d5af7a6a251c58ab52e05771d8e219aa78be774ce22f21354` |
| rulesRuntimeHash | `3f0018be71c5b344b2e135065a92841d92fc2c2306b11ac3a825e30ab8855dbd` |
| geometryArtifactHash | `8f7a2d8ecf3d51912f7e0f599586bb7b858d95abe213bb95267faa8994489bc7` |
| initialBoardHash | `f5911e90d7774b58720a75fb8c235f7305515518b4e5df097a9f19ab467e002a` |
| finalBoardHash | `3f4940c7c62a050e4187dbd24780fcb63b33c77e95fcfdd4a3777f68b998a525` |
| finalStateHash | `1e575f08ff4ea487af617cd1f6c884a4ca1790c199ed46081c755dbc0717051c` |
| journalTailHash | `95eea5711338811629866629c84248a6c72aaee67212aa906fe2f9d75fdb303f` |

房间为 `wave4-v31-aa-2d572b6e-5c63-4127-9898-6e756f3127bd`。两席各用 Tal’darim 的 Alarak + 小编制 Zealot，无升级，卡牌为 Forge / Templar Archives / Gateway。采用 Standard 2000分预算但未花满，从第1轮预摆开始，任务为 Hold Position、5轮。预摆中心为 Alarak0(12,16)、Zealot0(9,13)、Alarak1(19,16)、Zealot1(22,13)。地形按具名夹具删减、accessPoints清空；实际初始棋盘另以initialBoardHash固定。未验部署和任意建军开局，不能把配置地图哈希单独当作完整预摆棋盘身份。

## 入口与实际消费者

| 入口 | 本轮实际调用 | 当前界限 |
| --- | --- | --- |
| [createWave4AgentMatchHostV1](/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/scripts/support/wave4-agent-match-host-v1.mjs) | 显式7字段选择；同一工程开局/场景工厂和Native；双席readRoom、legalSpace；Host空间只读查询；权威preview→confirm→claim→apply→幂等复用 | 独立CLI工程Host，未迁移通用Web/LLM机机产品入口 |
| [createWave4OfflineDecisionPortV1](/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/scripts/support/wave4-offline-decision-v1.mjs) | 两席只接收各自观察、合法菜单及Host几何查询结果，按确定性策略选动作 | 不接收权威原始状态、未来骰或凭据；不是LLM、MCTS或PPO |
| [verify-wave4-agent-match-f7-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/scripts/verify-wave4-agent-match-f7-v1.mjs) | 驱动实际隔离房、235条实签；终局双席核对；读取公开包并调用Native engine.replay | 运行上限不是失败或胜负证据；本轮由原生任务轮限结束 |
| [compilePostgameWholeGameEvidenceV1](/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/strategy-skills/postgame-whole-game-evidence-v1.mjs) | 235条签名回执与逐条决策前视图引用，编译同一整局 | 离线策略解释有单独authority；历史模型解释默认行为保留 |
| compilePostgameWikiSourcesV1 | episodes=[]，以wholeGames真实路径生成235个来源页 | 仅来源编译；未调用Wiki作者 |
| projectPostgameLearningModelContextV1 | wiki、skillopt、memento2、vista各投影235条时间线并保留视图引用 | 只读材料上下文投影，methodPortExecuted=false、providerCalled=false；未运行四路方法或组合学习 |

记录中的 selfplay_agent_prompt 是路线标签；本轮没有加载并执行模型决策Prompt。规则行为继续调用现有v31规则引擎，未修改规则内核。

## F7 事实、原信息与策略解释

整局hash为 `22495fa627f1b3b2bfb250e133ca2593b8ad72200a96abf7e1fe9cadcd905d6d`。每条来源分开保存：签名Native事实；`view-0000.public.json … view-0234.public.json`中的决策前席位观察/合法菜单/已记查询；离线策略的公开理由；事后的条件策略假设。原始decision文件还含事后回执，F7的decisionView明确引用单独view文件，selectedActionOutcomeIncluded=false。

五轮累计比分依次为 0:0、0:1、0:2、0:3、0:5。两席各发生5次Alarak友方伤害支付，实际支付伤害各10、支付移除模型各1；这些来自签名事件，不等同技能净收益。复盘另记录79条伤害/伤亡/automatic_hits相关事件。

规则菜单曾提供Charge、反应能力、重定位与生命周期能力，但此策略未选择它们；完整策略覆盖未证明。策略按敌方位置靠近，不优化任务控制。对任务导向移动和Destruction Wave支付收益的比较仅是待检验假设，proven=false，不从单局胜负推出策略强度。

R0只记录离线基线；RW未运行真实Wiki作者，RS未运行原优化器，RMV未运行检索训练/VISTA，RH未运行组合学习。缺少模型产生的v31 Skill/Plan基线，以及独立登记的选择集和最终留出集。四路学习效果保持not_tested；reviewStatus=raw，eligibleForTraining=false，automaticPromotion=false，trainingTruth=false。

## 恢复与故障分类

首轮到r2后，玩家投影缺少内部空间路线目录，底层几何调用报STANDARD_ACTION_ROUTE_CATALOGUE_INVALID。修复的是Host查询接缝：在真实权威状态上执行现有只读几何器，只返合法性结果，不向策略暴露状态。随后从同房继续，未改已签前缀。原错误保留于failure-r2-before-repair.public.json；failure.public.json仍保留历史错误，最终状态以result.public.json为准。

r105为流式复盘内存调整断点，哈希 `d8425446387e73e5204ac7d442bddade7cb0033fc870ace4e0ddbab6a6330dea` 已与最终棋谱第105条回执核对。终局watcher只在已签mission_end_game_checked.terminal=true后停止旧控制进程，未改变游戏结果；新进程从r235执行当前严格验收，新增动作0。

40条移动类提案由Native补rotationDegrees=0及空路线辅助数组。验收按“提交值和数组顺序保持、Native规范提案哈希与签名一致”核对，未把合法规范化误报为Rules错误，也未绕过预览或签名。

## 证据与续验

产物根目录：`/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-agent-f7/88391446-0908-4191-804e-75ab10cb4173`。

- [result.public.json](/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-agent-f7/88391446-0908-4191-804e-75ab10cb4173/result.public.json)：版本、双席、终局、签名、幂等、冷恢复与范围标记。
- [replay-bundle.public.json](/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-agent-f7/88391446-0908-4191-804e-75ab10cb4173/replay-bundle.public.json) 与 [dice-chain.public.json](/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-agent-f7/88391446-0908-4191-804e-75ab10cb4173/dice-chain.public.json)：完整初始状态/签名回执和实际随机揭示。
- [whole-game.public.json](/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-agent-f7/88391446-0908-4191-804e-75ab10cb4173/whole-game.public.json)、[f7-overview.public.json](/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-agent-f7/88391446-0908-4191-804e-75ab10cb4173/f7-overview.public.json)、[f7-review.public.json](/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-agent-f7/88391446-0908-4191-804e-75ab10cb4173/f7-review.public.json)：整局、精简输入和只读复盘。
- [f7-source-pages.public.json](/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-agent-f7/88391446-0908-4191-804e-75ab10cb4173/f7-source-pages.public.json) 与 f7-material-{wiki,skillopt,memento2,vista}.public.json：来源页及四种材料投影。
- maintenance-checkpoint.public.json、terminal-checkpoint.public.json：同房恢复和真实终局断点。

已通过本轮实际终局验收、4个变更mjs的Node语法检查；仓库内6项doctor检查通过，全局K3/钥匙串检查按授权范围跳过。最终差异、导航预算与状态源/生成视图一致性检查记录于 [handoff-checks.public.json](/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-agent-f7/88391446-0908-4191-804e-75ab10cb4173/handoff-checks.public.json)。

复现冷验须显式以 `/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3` 为工作目录；仅在该房没有活控制进程时运行：

```text
/Users/rualoud/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node scripts/verify-wave4-agent-match-f7-v1.mjs --resume=/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-agent-f7/88391446-0908-4191-804e-75ab10cb4173
```

## 外接盘与后续边界

启动所需具名冻结输入及SHA256在 [frozen-inputs.public.json](/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/frozen-inputs.public.json)；父级只读兼容适配器位于 `/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/scripts/starcraft-tmg-rules-v0.mjs`。这是链接工作树：工作文件、SQLite和公开产物在外接盘，Git公共元数据沿用原仓库。

外接盘执行位与macOS ._*元数据用本任务git参数过滤，未改共享Git配置、未删除元数据、未安装依赖。

```text
git -c core.filemode=false -c core.excludesFile=/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/git-excludes status --short
```

App attach_worktree返回not a managed worktree，聊天默认项目目录未自动切换；实际执行均显式指定外接工作目录。原人机工作树、原房与付费模型暂停保持原状。

Archon的15个定义仍暂缓；Alarak底盘为工程估算；Firebat估算和Slayer复杂地形最短路均未由本局验证。预摆、删减地形、未花满军费和弱固定策略限定本次结论。productionEligibility=false、webAgentModeVerified=false、arbitraryArmyBuilderMatchProven=false、modelDrivenMatchProven=false。

搜索路线已另开用户聊天 `01a22d6d-2fba-7220-80af-d1d71efac59c`，固定交接包 [fce5678adc243940e28c4a09f1944566e21dc196](https://github.com/ruarualoud/warmachine-reverse-search/tree/fce5678adc243940e28c4a09f1944566e21dc196)，使用独立外接目录。该聊天负责同步无头Host适配、小域区间和独立规则重放验收。本会话继续LLM路线工程；PPO路线等待用户独立材料后开第二个新聊天。
