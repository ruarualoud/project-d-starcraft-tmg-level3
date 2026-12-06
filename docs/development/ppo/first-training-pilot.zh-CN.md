# 双满点自博弈首批训练方案

## 已开始执行的部分

公开锁表和只知对手阵营各有一间原房。每一步在本机保存行动席的观测、候选和抽样概率，由本机 SQLite 签收。备份进程将从开局到最新签收的累计快照异步写入 Lenovo 外盘，再读回校验。自然终局后，独立进程重放签收链、复算每次实际决策，并从开局到终局逐个盘面核查双方各自可见的信息。48 场探索共用冻结的操盘基线，两种信息条件分别计分。[赛程及存储位置](../../../build/ppo-v31/roster-families-01-deployment-zone-v1/deployment-restart.public.json)

按 12 月 4 日的暂停指令，首盘导出、第二盘和两间原房的冷验可以继续。后续排局和正式训练等用户指令。收尾进程只等待已指定的两间原房，并在各自导出后运行独立核验。[两间原房的收尾记录](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/first-finished-training-review-59p4y1r3/dispatch-paused.public.json>)

下列是完整赛程的启动命令，恢复完整排局后使用。`games` 链接指向本机运行目录。调度器将仍在运行的采集进程计入两个工位。原房遇到已记录的故障时保留该工位，修复后沿原签收链继续。

```sh
campaign=build/ppo-v31/roster-families-01-deployment-zone-v1
local_games=$(readlink "$campaign/games") &&
  test -d "$local_games" &&
  node scripts/run-starcraft-roster-family-search.mjs \
    --mode=run --workers=2 --compressRoomSnapshots --expectedSpatialVersion=1.6.1 \
    --out="$campaign" --mirrorState="${local_games%/*}/mirror-state" \
    --mirrorDestination="$campaign/committed-room-archives" \
    --keepRoom=ppo-v31-733d01ce-e5bb-4572-ba2f-d8fc719f7ec2 \
    --keepRoom=ppo-v31-4f2b543c-49f3-43ae-8e79-910310f10086
```

冻结军表探索房的场景声明为 `fullMatchAdmission=false`。运行中的局不能直接送进正式训练。首个自然终局打完后，用该局的独立回放、实际使用的动作族、地图、军表、规则版本和底座来源界定可准入的后续训练场景。保留原房间及原场景声明。现行三个底座若沿用本地工程估算，场景记录需要明确尺寸及适用范围。

## 首盘双满点自然终局的实测结果

12 月 4 日 17:21，公开锁表原房在第 5 回合第 446 步自然结束。双方各花 2000 点，玩家二以 4 比 1 获胜。原房从 12 月 3 日 00:32 建房至 12 月 4 日 17:21 裁判签收终局，历时 40 小时 48 分，包含存储恢复、特殊动作修复和历次续跑。末回合玩家一凭消灭敌方兵力获得 1 分，玩家二凭控制 4 号目标获得 1 分。整盘共有 216 个多选决策和 230 个单选步骤，玩家一有 109 个多选决策，玩家二有 107 个。[裁判终局](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/first-finished-training-review-59p4y1r3/first-native-terminal.public.json>) · [外盘终局副本与逐条签收核对](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/first-finished-training-review-59p4y1r3/first-terminal-external-readback.public.json>)

446 次抽样、观测哈希、旧动作概率和价值估计均已复算。末手为玩家二，终局奖励为 +1。冻结模型的旧策略 KL 为 0，去除熵奖励后的整局策略梯度范数为 0.02279，价值梯度范数为 1.78286。此项只读检查证明这盘能产生数值更新方向。棋力评估仍需保留种子换边。该盘属工程范围，独立整局回放、双方各 447 个局面的可见性复核和正式场景准入仍待完成。[整盘数值核查](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/first-finished-training-review-59p4y1r3/signed-terminal-gradient.public.json>)

固定原价值估计，当前折扣 0.99、GAE 参数 0.95 时，216 个多选决策中有 30 个的直接终局贡献绝对值达到 0.01，全在末段。按签收顺序分成三段，前段 73 个多选决策的最大直接终局贡献约为 1.22×10⁻⁸。按同一场棋单独做敏感性计算，仅跨越下一个多选决策时折扣可使 76 个决策达到 0.01，其中前段仍为 0 个。保留全部裁判步、将 GAE 参数改为 1 则有 216 个达到阈值，前段中位数约为 0.023。后续可用独立种子成对比较现有基线和长时回报设置，记录跨局方差及换边胜负。上述两种替代设置只用于计算，采集和训练权重保持冻结。[终局奖励敏感性](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/first-finished-training-review-59p4y1r3/first-game-credit-sensitivity.public.json>)

### 首盘复盘与修正

按每回合末的裁判记分，双方累计比分（玩家一在前）依次为 0–0、0–1、0–2、0–3、1–4。玩家二在第 2 至第 5 回合都凭控制 4 号目标得 1 分，玩家一在末轮凭消灭敌方兵力得 1 分。四次目标得分解释了这盘的胜负。要判断军表强弱或部署策略，还需要独立种子和换边样本。[逐回合记分](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/first-finished-training-review-59p4y1r3/first-game-scoring-timing.public.json>)

此前在第 317、383、424、425 步分别遇到灵能转移、反应能力字段、范围攻击主目标、伤亡分配字段的候选或可见性缺口。修复后原房沿原签收链走到 446 步。恢复后的第一步单是回放就耗时约 22 分钟。单看接下来的第 427 至 446 步，签收间隔中位数为 183 秒，策略选动作中位数 1.7 秒，裁判预演 38 秒、应用 46 秒、回放 49 秒。末段 21 步均超过一分钟。[末段分项计时](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/first-finished-training-review-59p4y1r3/first-game-tail-performance.public.json>)

训练入口现在接受 `--gaeLambda=1`，并把实际使用的参数写入训练结果的 `config.lambda`。原设置 0.95 可作对照，折扣仍为 0.99。用产品的优势函数逐步复算首盘 446 条记录，再把终局奖励置零作差，核对胜方和负方的收益方向。216 次多选中，直接终局贡献绝对值至少达到 0.01 的从 30 次变为 216 次，开局段从 0/73 变为 73/73。全部单选仍参与价值和状态计算。这里只验证了收益传播，跨局方差与棋力需要另行评估。[产品参数与逐席复算](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/first-finished-training-review-59p4y1r3/effective-gae-settings.public.json>)

轨迹编译和只读校验现在共用同一席位已经冻结的公开日志。取首盘 28 个签收版本、两席共 56 份投影，独立进程读取日志样本后，保留堆内存从 24.7 MiB 降至 1.4 MiB。这项测量只包含日志字段。两席之间各自持有日志，公开历史有差异时按原记录送审。真实两步归档从原生房重新编译后，压缩文件与原件的 SHA-256 一致，旧版 22 步双席轨迹也通过验证。[原生轨迹与内存验收](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/immutable-source-history-b258k01r/verification.public.json>)

恢复后的第一步现在复用裁判刚验证过的连续签收。在首盘第 48 步检查点恢复到第 50 步后，旧实现验证下一步时重算第 49、50、51 步，新实现只重算第 51 步。该段 CPU 用时从 41.4 秒降到 12.7 秒。独立冷回放仍逐步验证这三步，篡改第一个签收会被拒绝。[正式模块恢复实测](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/resume-replay-cache-eip3tp12/product.public.json>)

## 实测回合步数

当前两局使用标准 Hold Position。任务在第 5 回合结算，任一方在回合末领先至少 10 分可提前结束。按双方合计的一次裁判签收计一步，四间冻结房首回合用了 37、55、57 和 62 步（从第 1 回合开始签收到第 2 回合开始签收的步号差）。另有工程房在第 191 步仍处于第 3 回合战斗阶段。预演及回放均不增加动作数。两间双满点原房已有更长的记录，完整局长度仍待自然终局和冷验。[回合边界与签收哈希](../../../build/ppo-v31/roster-families-01/observed-round-lengths.public.json)

本轮公开原房的第 1 至 4 次回合末胜负检查分别在第 56、137、221、315 步，第 407 步仍在第 5 回合突击阶段。只知阵营原房的前三次检查在第 55、128、223 步，第 303 步仍在第 4 回合战斗阶段。以上七次检查的裁判结果都是继续对局。首次区间包含开场部署，相邻检查间隔还包含前次检查后的收尾动作。记录某局需要的步数时，分别记下最后签收、自然终局和冷验状态。[两个原房的回合边界和外盘回执](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/campaign-round-boundaries-r407.public.json)

## 数据量与更新顺序

| 用途 | 实际需要 | 执行方式 |
| --- | --- | --- |
| 验证正式学习入口 | 训练器可以接收一场完整获准的自然终局，整批至少两个决策 | 一次更新生成独立候选权重，检查更新前后概率、价值、KL 与重载。胜负和棋力另行评估。 |
| 首批小规模基线 | 建议每种对手信息条件先取同一训练策略的 4 个独立种子完整对局 | 同一军表配对、同一场景与同一策略标识分别成批。两种条件合计 8 局。先成熟的一组可先执行。 |
| 比较新架构 | 新架构用自己的策略采样，另收每种条件 4 局 | 每条样本的旧概率、动作顺序、观测与策略标识都要由生成它的网络复算。当前 48 场冻结军表轨迹可用于两网只读比较。 |
| 候选评估 | 第一轮每种信息条件取 2 个保留种子，各打两个席位 | 每种条件 4 局，逐对报告胜、平、负和分差。小样本只给观测结果。要判断棋力再增加独立种子。 |

游戏中的任务分进入双方的可见局面。公开锁表局第 136 步结算第二轮，玩家二控制 4 号目标获得 1 分，第三轮双方看到的比分均为 0 比 1。原始采样在对局进行中保留 `reward: null`。收尾时为每个非终局动作写入 0，最后一步按实际行动席的胜、平、负写入 +1、0、−1。[第 136 步的签收与任务结算](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/public-score-round2/settlement.public.json>) · [双方可见比分](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/public-score-round2/live.public.json>)

GAE 按真实换席翻转后继价值。记录每局的总步数、有多个合法选项的步数、赢家和终局原因。若按实测第一轮的 59 步外推五轮，4 局约有 1,180 条决策，实际批量以自然终局为准。全平结果照常保留。首个试验沿用现有基线超参数，折扣 0.99、GAE 0.95、裁剪 0.2、Adam 学习率 0.002、最多 4 个 epoch、目标 KL 0.03。每批只生成一个候选检查点。既有训练入口要求相同策略和冻结合同，跨场景或不同检查点分开更新。

正式更新需要从原生开局开始、双方各花满 2000 点、连续签名至自然终局、终局收益一致，并通过独立冷回放。冷验复算行动席的输入、选项和抽样结果，对双方的可见信息各核查「签收步数加一」个盘面，包含开局和终局。原训练治理再按本批轨迹哈希和 rollout 哈希匹配独立放行记录。旧的单批批准仅绑定原数据。满足条件的集合进入现有 `--mode=train` 入口，生成候选权重、优化器和重载验证，随后用 `--mode=evaluate` 执行独立换边。

## 第一场完赛时怎样判断数据能否训练

12 月 4 日 11:12，两个原房共有 741 次已签收决策。公开锁表局有 209/424 步提供多个选项，只知阵营局有 144/317 步。共 388 步只有唯一选项，仍用于重建完整局面、价值目标与实际换席。两席连续行动分别出现 265 和 194 次。多选步上的平均归一化熵分别为 0.999985 和 0.999986，冻结基线提供了接近均匀的探索。在这段数据里，移动阶段共 183 次多选，突击阶段 148 次，战斗阶段 10 次，清理阶段 12 次。[逐步签收与阶段统计](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/first-finished-training-review-59p4y1r3/committed-choice-quality.public.json)

另按同一局面逐一比较送入策略网络的数值向量。公开房的 209 个多选局面共 8,762 个候选，只知阵营房的 144 个多选局面共 5,720 个候选。每个局面内的候选向量都可区分。该检查能发现编码把两个选项完全合并的情况；候选是否覆盖有战术意义的路线，需另按实际移动后的掩体、交战和目标控制关系核查。[候选编码核对](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/first-finished-training-review-59p4y1r3/actor-input-distinguishability.public.json)

候选数量会改变初始探索的分布。对至少含两种可识别参数化动作的 277 个局面，32 个局面的一种动作类型占据了至少 80% 的抽样概率。闭表局有一手的 17 个选项里，16 个都是同一种战场资产能力，其合计抽样概率为 94.13%。这类统计将所有固定动作保留在概率分母中。下一批可在相同开局、不同保留种子上比较两种采样方式：现有逐候选抽样，以及先选动作类型、再选目标和摆位。后者要记录两级概率的乘积，并在 PPO 与冷验中复算同一分布。保留全部合法动作，尤其是只有一种走法的关键反应。以动作类型、落点效果的覆盖和换边结果比较两组。[动作类型概率核查](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/first-finished-training-review-59p4y1r3/action-family-probabilities.public.json)

第一盘自然终局后，从已签收的最后一步读取赢家、比分和原因。随后用独立进程重建每次动作及两席各自的 N+1 个局面。完整轨迹通过后，用冻结模型逐步复算整盘的旧动作概率与价值。按实际换席计算全局 GAE，再按全局优势归一化，计算整盘的策略梯度、价值梯度、损失和更新前 KL。去除熵项可以单独观察采样动作与优势提供的更新方向。另按双方和开中末段统计多选步，把真实终局奖励对早期走位的贡献单独列出。该诊断只读取模型，观察者将结果写入[第一场数据核查目录](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/first-finished-training-review-59p4y1r3)。非零梯度只说明该损失能产生更新方向。棋力用保留种子上的换边结果衡量。

当前折扣为 0.99、GAE 参数为 0.95。固定价值估计时，将一单位终局奖励单独向前传播，其在提前 50 个裁判动作的优势中所占系数绝对值约 0.047，提前 100 步约 0.0022。首批要检查部署和移动阶段得到的信号，并按独立对局、每席多选步、关键战术类型来衡量数据量。试验若表明开局信号过弱，可在另采的试验批中单独比较折扣设置或按真正决策时刻聚合连续的必经步骤，验证同席、换席和反应窗口的折扣与收益归属。保留原始逐步轨迹，冻结赛程继续沿用既有奖励。

首批优先改变种子和席位，保留所有自然赛果。检查菜单中走位对掩护、交战、任务控制和随员队形实际产生的差异；改动候选或初始策略后记录新版本，再用它重新采集。若以后加入专家棋谱，可单独用于监督预训练，得到的初始模型需要亲自采样正式 PPO 批次。

## 今晚验证的候选网络

候选网络把每枚可见模型编码成共享 32 维向量，按所属单位汇总，再分别汇总己方、已披露对手与公开棋盘实体。单位所属模型、装备归属、目标和消耗卡均使用经过现有席位审核的引用。动作头读取行动者、目标、提交路线和逐模型落点，与上下文联合打分。价值头独立输出。只读验证使用真实闭表签名局面。梯度验证使用独立的合成短局，保留原冻结操盘权重。详细结果见[策略网络实测](policy-architecture.zh-CN.md)。

## 外盘直写时期的双局实测速率

从 10:01 起的 52 分钟，两间原房合计新增 32 个裁判签收，合计每分钟 0.62 步。公开房到第 46 步，只知阵营房到第 34 步。可读取完整分段计时的 14 与 12 步，单步中位数分别为 198.7 秒和 115.2 秒，共有 0 步在一分钟内完成。期间同机串行验证旧停局。单步耗时与剩余局长都随阶段变化。[双局原始窗口](../../../build/ppo-v31/roster-families-01/external-dual-steady-window.public.json)

## 历史四工位时间估算

当前使用两个工位。下列时间来自之前的四工位试跑，双工位的剩余时间需用新的完整窗口估计。

12 月 2 日 10:01，两名采集进程的驻留内存合计 3.74 GiB，公开房和只知阵营房分别已签收第 29、19 步，另外两间房各保留至第 7 步。内存为该时点的进程 RSS 合计。[双局运行记录](../../../build/ppo-v31/roster-families-01/external-dual-resume.public.json)

当前 Hold Position 任务通常在第五轮完成，也有提前达到 10 分领先等自然终局条件。用当前局第一轮的实际步数乘五，仅作为工期情景。用最近 20 次签收的步长分位数估算剩余采集时间。后续轮次数、实际动作数、尚未覆盖的能力和外盘争用都会改变时间。12 月 2 日 01:24–01:32，四工位 7.55 分钟共新增 22 步。领先局第一轮用了 59 步，窗口结束为第 87 步。若总长 295 步，剩余 208 步。该房最近 20 步的 25%、50%、75% 分位数分别为 89.5、112.5、169.0 秒，按这三个速度估算余下采集约 5.2、6.5、9.8 小时。这些数值是情景估算。独立冷验、场景准入和正式批次采集另计。

## 可执行入口

完整工程局通过原生冷验且仅缺场景准入时，现有冷验程序写出 `pilot-scope-request.public.json`。复核者检查该军表、地图、规则和本地底座证据后，可独立核准其中一项记录。前瞻试采参数 `--scopeApproval` 接收该单项决定，并在每次创建或冷重开时核对原完整局、校验摘要、原始军表和所有开局事实。复核者可用批准记录的 `reviewNotes` 记下估算底座的尺寸与适用范围。新房和策略冻结信息都绑定该决定的哈希。原军表赛程运行在工程范围，使用独立输出目录收正式试采。

以下变量指向相应本地真实文件，仅在这些产物存在时使用。`PAIR` 是同一份已验军表，`SCOPE` 是该场景的单项批准决定，`BATCH_APPROVALS` 是这一批的轨迹与 rollout 双哈希批准数组。第一个命令以锁定基线收四局，若仅验证第一条端到端训练入口，可先用一个新的输出目录取一局。

```sh
node scripts/run-starcraft-ppo-v31.mjs --mode=collect --games=4 --maxSteps=4096 --seed=5101 --candidateVersion=v31_native_spatial_candidates_v6 --rosterPair="$PAIR" --scopeApproval="$SCOPE" --out=build/ppo-v31/admitted-pilot-01
node scripts/verify-starcraft-ppo-collection-v1.mjs build/ppo-v31/admitted-pilot-01/collection.public.json
node scripts/run-starcraft-ppo-v31.mjs --mode=train --collection=build/ppo-v31/admitted-pilot-01/collection.public.json --approvals="$BATCH_APPROVALS" --out=build/ppo-v31/admitted-pilot-update-01
node scripts/run-starcraft-ppo-v31.mjs --mode=evaluate --pairs=2 --maxSteps=4096 --seed=8101 --checkpoint=build/ppo-v31/admitted-pilot-update-01/candidate-checkpoint.json --opponent=build/ppo-v31/admitted-pilot-01/behavior-checkpoint.json --rosterPair="$PAIR" --scopeApproval="$SCOPE" --out=build/ppo-v31/admitted-pilot-eval-01
```

四局同批采集复用第一个检查点和场景来源。两个席位使用各自的随机流，评估种子与训练种子隔离。四路冻结实局的签收、实测吞吐与首局条件估时见[外盘实局窗口](../../../build/ppo-v31/roster-families-01/external-four-real-training-pilot.public.json)。

首段窗口后，种子 2101 的两间闭表房因旧进程读取 Ravager 出生补给失败，分别停在 9 和 16 步。两间原房保留。调度器将另一个冻结种子的闭表换边对补入空位，两个公开房继续原局，四个不同房间均已重新观察到签收。[四工位补位快照](../../../build/ppo-v31/roster-families-01/external-four-replacement.public.json) · [准入入口正反例](../../../build/ppo-v31/roster-families-01/prospective-scope-contract.public.json)

四间在跑的外盘数据库均已由独立进程读回最新加密状态，并核对解密后的状态哈希。两个旧闭表房的失败前缀分别为 9 步和 16 步，现已逐步复算并登记重赛。另一个独立的非计分工程房停在第三轮第 191 步，其 SQLite 部分页面读错，源文件保留。近战生成器已在条件局面通过两种原生参数校验，三枚狂热者可原地攻击或移动接敌，两种选择都分配了 12 颗攻击骰。该条件局面只用于规则调试。[四间房的独立认证读回](../../../build/ppo-v31/roster-families-01/external-four-independent-heads.public.json) · [原生近战测试](../../../build/ppo-v31/roster-families-01/conditioned-fight-options.public.json)

北京时间 01:24–02:16，把原房和所有补位房都计入，52.5 分钟合计签收 74 步，约 1.41 步/分钟。该窗口包含三间旧房停止、调度补位和同机诊断。达到第二轮第 95 步的公开房在阿拉纳克「高阶领主之怒」选择友军支付伤害时停下，已由另一间公开房补位。01:32 时的 5–10 小时外推以原房持续前进为前提，目前无法据此给出首个自然终局或首次正式更新的时刻。[含全部补位的实测窗口](../../../build/ppo-v31/roster-families-01/external-four-all-backfills.public.json)

对原窗口四间房的逐行读取发现，公开房第 34 步的原始 NDJSON 中有空字节，其余三份在该次读取时连续可解析。采集器已在每次提交动作前同步落盘并校对本次追加的全部字节，用外盘真实 12 条记录复验，随后独立重读完整文件与原值逐条一致。单次追加、同步和读回耗时中位数 0.43 秒，最慢 0.67 秒。[轨迹读回](../../../build/ppo-v31/roster-families-01/external-four-live-samples.public.json) · [写后校验实测](../../../build/ppo-v31/roster-families-01/sample-append-readback.public.json)

若获准后仍能以该长窗口的合计吞吐稳定收集，并假设每局 295 步且每步均进入有效终局，单种信息条件的四局约占 14.0 个四工位小时，两种条件的八局约占 27.9 小时。它是样本量的折算，首个完整工程局、冷回放、场景审核和重新采集失败局都需另计。

补位后对四间正在运行的房间再次做快照，逐条读取 72 条完整决策并复算 72 个观测哈希，全部一致。此前第 95 步停下的旧公开房在关闭后重读 SQLite 开局时出现解码错误。其签名检查点仍可用于逐步重建。两类核查分别保留结果，完整局的独立验收仍按本方案执行。[补位后四房的逐条观测检查](../../../build/ppo-v31/roster-families-01/external-four-after-backfill-samples.public.json)

同一次外盘四工位试验中，去掉首次席位连接，四房最近 50 个签收间隔的中位数为 140.6 秒，25%–75% 分位数为 119.4–172.4 秒。50 步里有 0 步在一分钟内完成。按这段窗口的每步均值，执行约 34.3 秒、预演 29.7 秒、空间候选 28.9 秒、回放 27.7 秒、确认 12.2 秒。该窗口包含同机诊断负载。[单步实测](../../../build/ppo-v31/roster-families-01/external-four-single-step.public.json)

对补位后的四间活动房又从各自 SQLite 独立解密了原始开局，逐间复算开局状态哈希，并与该房第一条席位决策的状态和比赛绑定哈希核对，四间均一致。对其中一个公开换边房，在它继续运行时用 SQLite 在线备份取到已签收 34 步的一致性副本，关闭备份连接后检查 SQLite 完整性并逐字节读回 34 条原始采样。[四房开局认证](../../../build/ppo-v31/roster-families-01/active-four-opening-health.public.json) · [外盘在线快照](../../../build/ppo-v31/roster-families-01/external-live-prefix-snapshot.public.json)

### 从第一场自然终局到可试玩对手

第一场双满点自然终局及整局冷验可用于界定训练场景。该场景获准后，训练策略在同一军表、地图及信息条件下重新采集。首批按每种信息条件 4 个独立种子、合计 8 场获准完整局安排。样本量按各场实际签收决策数相加；这两间探索房已经分别达到 407 和 303 手。待首个自然终局冷验完成后据实更新采集工时。公开军表和只知阵营分别成批，先成熟的一组可以先做。

公开局前 40 手有 27 手出现多个候选，只知阵营局前 38 手有 26 手。78 条原始采样中的选中项、概率、价值及种子流均已复算。初始策略对多候选菜单的概率接近均匀，与均匀分布的平均总变差距离分别为 0.0016 和 0.0020。这里的候选数只覆盖当前生成器提供的选择。实际终局数、胜负分布和多选步数需要分别记录。[原始开局菜单与冻结策略](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/policy-choice-density.public.json)

房间已有 user_vs_agent 单席对手模式。训练后先重载候选权重，与原基线在保留种子换边实测，再在真人房检验席位权限、人的回合等待、反应窗口和终局。第一版试玩可限定在通过这些验证的地图、军表和信息条件。后续以更多独立种子和实际用户对局衡量棋力。军表探索另按各阵营及各信息组等待本组 8 或 16 场有效结果，随后再做族内微调。

Standard 网页场景的建房入口当前只接受 human_vs_human。另一个 user_vs_agent 入口通过玩家配置的外部决策服务启动。PPO 的现有对接是采集器内的原生 Bot Seat。网页试玩需要为已准入的 Standard 场景接入本地候选检查点、只附着对手席并验证回合等待、反应窗口及终局。采集和换边评估的时间估算单独计算。[Standard 建房入口](../../../scripts/support/starcraft-product-room-host-v1.mjs) · [PPO 采集器](../../../scripts/run-starcraft-ppo-v31.mjs)

### 连续自博弈和跨军表对手

第一批候选评估后，可用 collect 的 --checkpoint 加载该候选，在已准入的同一场景使用新的策略种子重新打完整局。复核新一批的旧策略概率、终局收益和独立回放，再进行下一次更新。每场提供一个终局结果。只有一个可选动作的步骤仍用于状态价值与回报计算。应同时报告实际完整局数、有多个可选动作的步数及保留种子评估结果。

种子控制两席各自的动作抽样流。裁判掷骰另由房间比赛绑定、状态哈希、步号、动作和骰子序号生成签名结果。换边组可对齐操盘种子，两个房间各自掷骰。

冻结检查点校验军表配对、起始棋盘、发行版本及候选生成版本。同一套棋子在新房间的转移会核对完整开局。首版对手可限定这套军表和信息条件。玩家自带军表时，需要单独设计跨配对的模型加载与数据准入，覆盖多个表族并预留整组未参与训练的军表和种子做换边复评。军表选择继续使用已冻结的操盘基线完成每组比较。
