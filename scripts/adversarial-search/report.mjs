import fs from 'node:fs';
import assert from 'node:assert/strict';
import {read,write,directory} from './native-context.mjs';
const acceptance=read('acceptance.public.json'),replay=read('independent-replay.public.json'),delivery=read('delivery-replay.public.json');
const strongDelivery=read('strong-delivery-replay.public.json'),strongCold=read('strong-independent-replay.public.json');
const oracle=read('native-oracle.public.json'),storage=read('storage-observation.public.json'),inputs=read('engine-input.json');
const queryCache=read('query-cache-regression.public.json');assert.equal(queryCache.status,'passed');
const chanceAudit=read('hidden-chance.json');
assert.equal(acceptance.status,'passed');assert.equal(replay.status,'passed');assert.equal(oracle.status,'passed');assert.ok(delivery.replayAccepted);
assert.equal(strongCold.status,'passed');assert.ok(strongDelivery.replayAccepted);assert.equal(strongDelivery.localGoalValue,0);
assert.equal(replay.hostVersion,acceptance.version);assert.equal(strongCold.hostVersion,acceptance.version);
assert.equal(chanceAudit.binding.host,acceptance.version);
const interval=range=>range.map(v=>v.replace('/1','')).join(' — ');
const mib=n=>(n/1024/1024).toFixed(2);
const rows=acceptance.full.rootChoices.map(c=>`| ${c.label.startsWith('pass_')?'P2 放弃反应':'P2 使用 Shield Overcharge，并在失败后转换护甲骰'} | ${c.interval.join(' — ')} |`).join('\n');
const report={...acceptance,independentReplay:replay,delivery,strongDelivery,strongIndependentReplay:strongCold,chanceOmissionProof:chanceAudit.proof,oracle:{method:oracle.method,noReactionValue:oracle.noReactionValue,
  strongestResponseValue:oracle.strongestResponseValue},storageObservation:{started:storage.started,finished:storage.finished??null,
  peakLogicalBytes:storage.peakLogicalBytes,coverage:storage.coverage},
  recommendation:{side:'player2',reaction:'Shield Overcharge',afterRoll:'convert the failed Armour die when present'},
  scopeLimit:'exact fixed attack-window objective; no full-match or natural-opening-distribution win-rate claim'};
write('report.public.json',report);
const text=`# StarCraft TMG 对抗搜索首期验收

固定局部目标的对抗值为 **0**。守方最强回应是 **Shield Overcharge，看到失败护甲骰后转换该骰**；若放弃反应，攻击方达成本批目标的概率为 **1/2**。目标为“Raynor 本次 Justice 左轮批次至少造成 2 点伤害”，不是整场比赛胜率。一条成功路线不能证明面对最强对手必胜。

## 范围与来源

| 绑定 | 值 |
| --- | --- |
| Git 基线 | ea0e75fe872e8b5a7613dc2b0a6e74ee1ebc6fd2 |
| 独立分支 | codex/starcraft-adversarial-search |
| 发布 | ${inputs.context.manifest.releaseId} |
| 发布能力范围 | ${inputs.abilityScope}；本实验实际采用显式能力子集 |
| 原候选 manifestHash | ${inputs.candidateManifestHash} |
| 本运行时 manifestHash | ${acceptance.binding.manifestHash} |
| rulesRuntime | ${acceptance.binding.runtimeHash} |
| 实际 Native 源码闭包 | ${acceptance.binding.nativeSourceClosure}（447 个静态本地依赖，逐件核对） |
| 地图 | Standard 54×36 官方平衡图 / Gauntlet / Hold Position |
| 地图摘要 | ${acceptance.opening.mapHash} |
| 几何摘要 | ${acceptance.opening.geometryHash} |
| Native 完整根状态摘要 | ${acceptance.binding.fullStateBaseHash} |
| 搜索根编码摘要 | ${acceptance.opening.stateHash} |
| Host 版本 | ${acceptance.version} |
| 搜索框架 | warmachine-reverse-search @ fce5678adc243940e28c4a09f1944566e21dc196 |
| 预算 | 深度 ${acceptance.limits.depth} 个动作/响应窗口，${acceptance.limits.edgeBudget} 条边，${acceptance.limits.reverseBudget} 条反推候选 |

P1：Raynor's Raiders + Jim Raynor，280 矿。P2：Khalai + 单台小编制 Immortal + Shield Overcharge，300 矿。正式建军工厂接受两表，按 rules_legal_unspent_lost 丢失未用预算。双方初始均在预备队，没有手工摆出的中局。

从正式开局经过 ${acceptance.opening.prefixSteps} 个原生接受步骤进入第 3 轮护甲反应窗口，包括双方部署、移动、轮末结算和真实优先权交接。Raynor 与 Immortal 的位置来自这些行动。Justice 的命中骰 [3,1] 已公开；护甲池尚未掷出。此武器没有 Surge。原生防御规格预分配两颗 D6，实际护甲需求为一颗；搜索保留全部 36 个原始结果，包括未使用的第二颗骰，不把它们合并成一个代表状态。

该根节点已经过前置目标反应窗口，双方在前置窗口均选择放弃；本期不比较此前的 Improved Barrier，也不把这段固定前缀称为最优开局。

## 对抗结果与可复现路线

| 动作与后续回应 | P1 本批目标概率区间 |
| --- | --- |
${rows}

护甲为 4+。放弃反应时，第一颗防御骰为 1/2/3 会留下 2 点伤害，为 4/5/6 会挡下，故 18/36。Shield Overcharge 支付 1 PE、耗用对应牌，授予 Tough (2)；护甲失败后，P2 再决定转换哪个失败骰。转换一颗即可使本例目标值为 0。该选择是见骰后的独立节点。原引擎护甲内核另行枚举全部 36 对原始骰，得到相同结果，见 native-oracle.public.json。

反推含 ${read('reverse-links.json').links.length} 层带真实动作标签的前驱义务；候选来自真实 Native 正向链，只作调序。成功见证为“P2 放弃反应 → 防御骰失败 → 原生规避/伤害结算”。新的 Host 及新的 Node 进程均复验该链的所有者、条件整数概率、动作、完整后态与有序事件摘要。新进程还从全军预备队重放 ${replay.legalPrefixSteps} 步合法前缀，禁止换根拼接。

另有 ${delivery.acceptedSteps} 个动作实际走 createEnvelope → legalSpace → preview → 显式工程确认 → apply → replay；每步与 Native 搜索分支的后态和事件一致。实际随机值只在 Apply 回执后读取。确认来自隔离工程夹具，不是用户 UI 点击。新进程重新验证这 ${replay.authorityReceiptSteps} 份签名回执。该实际分支局部目标值为 ${delivery.localGoalValue}。

推荐的最强回应另有隔离签名交付：${strongDelivery.acceptedSteps} 个动作，实际支付 Shield Overcharge 并按已观察骰值选择 Tough 转换，局部目标值为 ${strongDelivery.localGoalValue}。另一新 Host 冷回放 ${strongCold.authorityReceiptSteps} 份强回应回执通过；两条轨迹分别保存，未混成一局。

同一运行时还从本合法前缀原生续行至第 5 轮真实比赛终态；其非最强对手续行仅证明终态接入，不充当策略胜率。

## 漏覆盖时的区间

| 故意缺口 | 报告区间 | 对应原生真值是否仍被包含 |
| --- | --- | --- |
| 隐藏合法 Shield Overcharge 回应，并标 complete=false | ${acceptance.omissionChecks.hiddenResponse.interval.join(' — ')} | 是，根值 0 |
| P2 合法放弃后，隐藏一个原始骰类，保留其概率余量 | ${acceptance.omissionChecks.hiddenChance.interval.join(' — ')} | 是，条件值 1/2 |
| 边预算为 0 | 0 — 1 | 是 |
| 剩余深度为 0 | 0 — 1 | 是 |

漏骰验收实际查询隐藏后的 Host 概率核，并将其与完整 Native 图的逐类整数概率核对。随后复用同版本、同完整状态和剩余深度节点的精确后继值，移除 (1,1) 这个已独立重放的骰类，保留其 1/36 未知质量；其余已通过 Native 边不重复执行。过程与原图摘要在 hidden-chance.json 的 proof 字段中。这里是精确值复用，不是把不同规则态合并。

正式根的离散响应与本窗口后继全部覆盖，未决项 ${acceptance.full.unresolved.length}。真实部署菜单的连续参数未列全时，complete=false；不会把有限样本或 Top-K 记成全集。非法动作和错误响应席由权威预览拒绝（${acceptance.checks.illegalReason} / ${acceptance.checks.wrongResponderReason}）。

所有规则态保留在完整 opening.json 与可无损还原的 JSON 增量中。增量逐一比较全部顶层字段，保存任何变化、添加和删除；每条边均断言 JSON 往返还原后与 Native 全状态完全一致。待响应、已知骰、未结算反应效果、资源、日志与时钟均保留。状态键包含该精确表示、冻结基底摘要与剩余时域；这是一种无损存储，不是按血量/位置合并状态。

## 耗时、存储和交付等级

- 实际 CLI 搜索耗时 ${(acceptance.full.elapsedMs/1000).toFixed(3)} 秒，含剩余时域键的独特状态 ${acceptance.full.uniqueStates}，原生搜索边 ${acceptance.full.executedEdges}。这不是生产房提交次数，也不含整个研发过程的所有准备、诊断和重放；研发累计 Native 调用总数未统一计数。
- CLI 峰值 RSS ${mib(acceptance.resources.cliPeakRssBytes||0)} MiB；所有验收进程报告的峰值 RSS 最大值 ${mib(acceptance.resources.peakRssBytes)} MiB。
- 验收期间每 2 秒采样的产物逻辑字节峰值 ${mib(storage.peakLogicalBytes)} MiB。采样始于输入准备之后，不能代表整个任务或整个工作树的峰值；先前未采样峰值未知。
- 模型调用 **0**，没有安装、生产发布、提交或推送。未取得新 commit 链接。
- 精确同状态菜单缓存的真实回归已过：首次查询 ${queryCache.timings[0].toFixed(3)} ms，随后两次 ${queryCache.timings[1].toFixed(6)} / ${queryCache.timings[2].toFixed(6)} ms；输入不变，三步参考链的完整后态与事件相同。v3 反例为每次约 3.8 秒，未完成慢跑保留。缓存只复用只读菜单，不缓存或替代 Native 动作结算。
- 实现：固定战术窗口适配通过。工程交接：权威提交及独立冷重放通过。真实产物：公开 JSON、原生前缀、搜索报告与中文报告已生成。策略效果：仅该固定窗口的精确回应值，未证明整场或跨地图改进。

## 使用与剩余边界

在本工作树使用已提供的 Node 24，不安装依赖。保留 build/adversarial-search-v4 的冻结输入、完整根、前缀和来源闭包。

\`\`\`sh
NODE=/Users/rualoud/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node
$NODE scripts/adversarial-search/run.mjs
$NODE scripts/adversarial-search/replay.mjs
$NODE scripts/adversarial-search/native-oracle.mjs
\`\`\`

已有 CLI 结果由 run.mjs 消费，不重复执行。首次生成或在新的产物目录复现时，按 scope.zh-CN.md 和 README.zh-CN.md 的准备顺序运行，最后 run-cli.mjs 才调用固定上游 CLI。它拒绝覆盖已保存搜索结果。

未覆盖：从任意开局选择军表、所有部署/连续移动、当前已提交射击之前的其它武器选择、后续回合的最强对手、整场胜利效用、多个地图和阵容。没有开局分布，不汇总自然胜率。无 MCTS/PPO 训练器、无在线部署、无 LLM/F7 消费者。Archon 15 定义继续暂缓；Alarak/Firebat 工程几何和 Slayer 复杂地形边界不扩大。

上游 check/demo 已通过（两款游戏、三个开局，2/3 与 1/4）；这些不是 StarCraft 接入证据。25 份原始设计及五个复用源码的原始摘要已全部核对，原件保留在相邻 portable-search-kit/reference。早期 Immortal 攻击配置与接线失败保留在 v1/v2 目录，未完成慢跑及其性能反例保留在 v3 目录，不替代本 v4 验收。

公开原件：acceptance.public.json、search.json、native-oracle.public.json、independent-replay.public.json、delivery-replay.public.json、source-closure.public.json、storage-observation.public.json。所有产物 trainingTruth=false、productionPromoted=false。
`;
fs.writeFileSync(new URL('report.zh-CN.md',directory),text);
fs.writeFileSync(new URL('../../docs/development/adversarial-search/report.zh-CN.md',import.meta.url),text);
console.log('Wrote public JSON and Chinese report.');
