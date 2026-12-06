# StarCraft v31 PPO 路线

本路线在外接盘独立工作树 `codex/starcraft-ppo-selfplay` 开发，基线为 `ea0e75fe872e8b5a7613dc2b0a6e74ee1ebc6fd2`。代码、隔离 SQLite、采样、checkpoint 与评估输出均在本树。Git 公共对象沿用原仓库；未移动原树、安装依赖、联网、调用付费模型、提交或发布。

PPO-V31-02 已接入按行动席编码的观察、双 2000 点原生开局与完整对局训练条件。开表/闭表、公开卡牌和计分的逐项定义、验证结果与尚待覆盖的规则见[双席可见性与 PPO 输入](player-visibility-v2.zh-CN.md)。整体改进顺序见[适配方案](adaptation-plan-20261201.zh-CN.md)。

当前工作为 **PPO-V31-02**。当前状态由本树 `coordination/current-development.json` 及其生成的 `CURRENT_WORK.md` 维护。这里的路线状态不代表人人、LLM/F7 或搜索路线的进度。

## 早期 v1 工程闭环

- `packages/ppo/actor-critic-v1.mjs`：独立候选共享 MLP 策略与席位价值网络；categorical 采样、PPO clipped surrogate、clipped value loss、熵正则、Adam、梯度裁剪与 KL 提前停止。没有搜索损失或行为克隆更新。
- `packages/ppo/decision-port-v1.mjs`：只从行动席投影和当步 Host 候选提取数值特征；只返回提案和公开解释。16 维全局、24 维候选、各 12 个隐藏单元，共 722 个参数。它是小场景工程起点，未覆盖完整技能语义或完整空间搜索。
- `scripts/support/starcraft-ppo-v31-host-v1.mjs`：复用实际 v31 发布、建军、场景和 Native 实例化器。收集所有有限候选及有界离散表单实例。连续路径、冲锋、含连续落位后继的重定位能力及尚未支持的字段逐域登记，不将未采样参数当作非法动作。
- `scripts/run-starcraft-ppo-v31.mjs`：把策略注入原 `createStarcraftTmgHostedBotSeatRuntimeV1.decisionPort`。原 Host 继续执行 LegalSpace → preview → confirm → control lease → apply → replay。席位凭据留在 Host，策略无确认或执行接口。

每步保存候选完整顺序、所选 index/key/proposal、编码及哈希、旧 log-prob、旧 value、概率向量、行动席、策略版本、随机流断点和已签回执引用。奖励在动作后回填，输入编码不含结果。终局用当前行动席视角的 ±1/0；未结束时 reward=0 只表示本步无终局奖励。

`samples.ndjson` 是执行前采样流，尚未包含完成后的奖励和回执绑定；训练只消费核验后的 `rollout.json` 及 `learner-trajectory.json`，不直接消费该临时流。

GAE 在实际同席后继保持符号，换席（包括反应窗）翻转符号。自然终局 bootstrap=0；显式步数截断要求保存下一行动席的可见观察和 value，不能标作平局。当前项目准入拒绝截断与基础设施失败轨迹，因此这些记录只能用于诊断，不能进入真实训练。

## 当前训练输入与正式训练缺口

当前阶段是工程流程验证。16维global仅包含回合/阶段、双方分数、场上可见模型数和伤标、本席就绪卡数、先手归属；24维候选包含动作类别、行动单位/目标的模型数、Supply、伤标、归一化位置与距离等。critic只接收global；actor接收global及当前候选特征。没有历史记忆。

地形进入原规则器的合法性/几何检查，但网络尚无完整地形轮廓、高度、掩体、LOS或通路编码。对手仅通过可见单位统计及候选目标特征体现，完整公开军表、单位类型、武器、装备、技能与卡牌资源语义尚未完整编码。当前场景还删减地形并预摆，不能称为正式棋力训练。

用户于本聊天指出正式基线应花满军费；后续正式训练要求合法2000/2000分军表、完整开局、可见实体/公开军表/地形/动作语义编码，以及部署、移动、冲锋候选生成。现有22步训练和换边结果始终保留为工程验证。未来骰点与终局结果只作结果标签，不作决策输入。

## 冻结场景与范围

`ppo_v31_alarak_zealot_round5_v1` 从 Hold Position 第 5 轮轮初预摆开始，两席各 Alarak 和小编制 Zealot，三张 Forge / Templar Archives / Gateway。预算 Standard 2000，未花满；前四轮没有模拟。初始比分 0:0；轮初与各阶段均由 Native 实际推进，地形按具名夹具删减。初始棋盘、规则 runtime、geometry、dataset、发布与候选版本进入 checkpoint 冻结签名。

这只检验明确的局部决策至原生任务终局，不是从建军／部署开始的完整对局，也不是任意军表或完整动作域覆盖。Alarak 底座沿用工程估算。换边评价保持同一棋盘与规则，只交换候选策略所控席位；chance 来自各房原生签名机制，不宣称两局骰点逐个相同。小样本属于开发集评价，不能证明泛化棋力。

原生开局的地图编译、房间冻结、地形证书和编队 coherency 结果含房号派生身份，因此不同房的完整初始棋盘 hash 不相同。checkpoint 保留首次采样的完整冻结身份；跨房使用需携带该次 `scenario-source.public.json`。`verifyPpoScenarioTransfer` 逐字段比较完整初始状态，只在兼容比较副本中分离 13 个具名派生哈希，其他字段及规则／数据／候选版本必须一致；原房状态、证书和签名均未修改。每局另记实际 `roomFreeze` 与兼容证明。位置改变和 runtime 改变的负例已被拒绝，证据见 [scenario-transfer.public.json](evidence/scenario-transfer.public.json)。这不是通用地图等价证明，只适用于该固定初始场景。

## 交付包对照

原包 v0.1.0 的 SHA256 为 `88171aa18afd032d258c81af48b4fcd0b6b3a7e03a7df18f893eb73e725ade99`，保持原字节。包声明 commit `a6c71b22889435f8dbc671fac6948dd1b089e433`；其 Project D 接口锁在旧提交 `d6bed43fa03b9e806750b2d494ef6414226112a7`。

[接口核对记录](evidence/contract-lock.public.json)逐项对照 11 个文件。decisionPort Host、transition、空间 runtime 与三份训练模块的文件 hash 相同；玩家投影、Room、客户端 transport 已变更。v31 新增资源卡字段、能力禁用投影、双人纠错、LOS 与战斗时间线。这里直接使用 v31 的 Room 席位过滤及原始预览接口，完整转发状态绑定；不经旧 transport 的预览分支。

原包的实体 Transformer、PUCT、BC／搜索监督、toy 示例和决策桥仍按作者描述保留，未作为本路线的 PPO 或预训练权重。新网络只依赖 Node 24 内置模块，无需 PyTorch 安装；CPU 工程验收不代表吞吐或棋力已达标。

## 验证与训练准入

`node scripts/verify-starcraft-ppo-math-v1.mjs` 已通过正／负优势裁剪、value clipping、熵、tanh 反传的有限差分；最大梯度误差约 `3.01e-11`。诊断样本完成 8 次 PPO Adam 更新，参数实际改变，JSON checkpoint 重载相同；旧策略、错误 log-prob 和改序候选均被拒绝。产物为 `build/ppo-v31/math/`，明确只属数值诊断，不是 StarCraft 学习或棋力证据。

真实采集用原 `createStarcraftTmgPlayerViewTrajectoryCompilerV1` 生成治理轨迹。PPO 细节保存在独立 sidecar，不改旧格式中 `probabilityKnown:false` 的冻结合同，也不翻转 `trainingTruth`。冷验进程重新打开同房，从初始 Envelope 用原 Native 重放签名动作；逐步重建席位投影、候选顺序、编码、log-prob、value 和奖励，并检验额外隐藏／未来字段不影响数值编码。

通用原轨迹在本工程房携带了对方建军配置、预算、编制选择、升级选择和建军审计五类映射，原治理器报告 `OPPONENT_SEAT_MAP_LEAK`。这些映射没有进入 MLP。原文件 `trajectory.json` 和原审计完整保留，不获准训练。`packages/ppo/training-data-v1.mjs` 另建具名 `starcraft_ppo_numeric_trajectory_v1`：actorInput 仅含实际数值网络输入、当步候选 key 及状态绑定，行为概率和奖励放在标签区域。新投影绑定原轨迹 hash、rollout hash、原签名动作、原始状态及完整五轴家族；其 verifier 重建并逐项核对来源，冷验另逐步从原规则和席位投影重算输入。实际22步来源轨迹126.76 MiB，最小学习投影约0.10 MiB。`learner-trajectory.json` 接受原治理器的原样审计，没有放宽泄漏规则。独立批准必须绑定此学习投影的 hash；sidecar 中 `trajectoryHash` 始终指向未修改的原来源轨迹。

一条真实 1 步截断已完成原规则冷重放、数值投影重建、隐藏／未来字段不干扰和陈旧状态拒绝；数值 actor 输入审计为 0 条发现，准入仍因截断及缺少独立批准拒绝。记录位于 `build/ppo-v31/truncation-01/verification.public.json`，该诊断采用 v2 候选版本，不与后续 v3 数据混用。有基础设施故障记录的恢复房仍供工程诊断，原准入继续以 `infrastructure_failure` 拒绝。

真实训练还需原 `training-governance-v1.mjs::assessEligibility` 的独立批准。批准必须绑定实际 `trajectoryHash`；本路线额外要求绑定 `rolloutHash`。程序不会自动填写 `approvedBy` 或签发批准。终局、无泄漏、回放和谱系通过后，将具体双哈希及报告交给独立审核者。即使获准训练，原始轨迹和候选仍保持 `trainingTruth:false`，上线另走独立门。

`build/ppo-v31/collection-07/` 已自然终局：22条签名动作，9次连续同席、12次交接；第5轮 `mission_scheduled_round_limit`，0:0平局。22次预览、确认、Apply和Room回放均通过，完整初始Envelope＋22条签名回执的原规则重放哈希一致。最小数值输入审计0发现；原来源轨迹保留110条映射告警。新进程冷验22/22通过。用户明确批准该双哈希数值投影后，已完成一次真实PPO更新（22帧：8帧有多个候选、14帧为强制动作；4 epochs），候选 `99811db8b0332d7cd994120765cce262765726992fa1a711d3fdfdb2a9b4122b` 已保存和重载，完整冻结身份保持。actor最大参数变化0.0080233，critic为0.0079870；value loss从0.0036448降至0.0011071。这只证明更新通路；本批次是单场0:0平局，不证明策略变强。训练证据在 `build/ppo-v31/train-01/`，用户批准与治理复核均单独保存。失败的 `collection-01` 至 `collection-06` 保留作初始化／接线诊断，不作为训练样本。不同初始checkpoint的两席1步评价接口诊断已完成：2条截断、0条完整局、score=null，不计胜负；换席后实际策略版本正确交换，bootstrap来自实际下一席策略，均为 evaluation_only。见 [评价接口诊断](evidence/evaluation-api-diagnostic.public.json)。真实训练候选已产生；`build/ppo-v31/evaluation-01/` 计划两组换边4局，实际仅前两局完成（30/33动作、均0:0自然平局、原规则重放通过）。第三局revision 22后合法动作查询报 `AUTOMATIC_HITS_PARENT_INVALID`，进程退出；第四局未启动。失败前缀不计胜负、不准训练，原房和 failure.public.json 保留；未完成4局，不声称策略效果。当前优先交付上述适配方案，本轮未修复或重跑。

## 本地入口

命令均须在本外接盘工作树执行，输出只能位于本树 `build/ppo-v31/`。使用前继续遵守用户当轮的本地验证、安装和网络授权。

```text
node scripts/run-starcraft-ppo-v31.mjs --mode=collect --games=1 --out=<本树/build/ppo-v31/具名采集目录> --seed=101
node scripts/verify-starcraft-ppo-collection-v1.mjs <采集目录/collection.public.json>
node scripts/run-starcraft-ppo-v31.mjs --mode=train --collection=<采集目录/collection.public.json> --approvals=<独立双哈希批准JSON> --out=<本树/build/ppo-v31/具名训练目录>
node scripts/run-starcraft-ppo-v31.mjs --mode=evaluate --checkpoint=<训练目录/candidate-checkpoint.json> --opponent=<采集目录/behavior-checkpoint.json> --pairs=2 --seed=9001 --out=<本树/build/ppo-v31/具名评价目录>
```

后续一轮必须用新的行为 checkpoint 重新 on-policy 采样。可用 `--optimizer=<前轮/optimizer.json>` 恢复同策略的 Adam 状态；不重用旧局充当当前策略数据。评估与训练的 run/seed/mirror 家族分开登记；本场景固定军表重复测试仍属开发验证，不冒充独立泛化留出集。非法动作、截断或规则／编码漂移均阻止候选晋升，保留父 checkpoint 可回退。

## Harness 证据边界

`harnessLoopUsed=true`，`targetGames=[starcraft-tmg]`，路由为 `selfplay_agent_prompt`（非 LLM Prompt 执行）。实际工具链为 Room read、LegalSpace、Host Native 实例化、preview、confirm、claim、apply、replay、轨迹编译与治理。UI 证据不适用，本轮消费者是 CLI 的原 HostedBotSeatRuntime。未加载或更新策略 Skill、Plan、记忆；模型费用 0。决策证据为实际 categorical 采样及签名后继；训练候选保持 raw，回退依据为规则非法、泄漏、错版、数据准入失败或独立评估退化。
