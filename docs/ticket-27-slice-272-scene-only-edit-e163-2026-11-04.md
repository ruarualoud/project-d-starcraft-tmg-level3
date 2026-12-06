# E163：修改场景来源时保留其余查询参数

T27/S272，P2/P3/P5。承接E162真实DeepSeek第12步：场景句柄选对，但重抄未改参数产生无效JSON。E162四项已过证据保留，不重跑；原B/D与正式军表不动。

新增明确命令 `select_saved_scene`：模型只选择已有步骤及已送达场景。Host从保留方法复制该步骤，替换它的父场景，去掉被明确替换的旧场景绑定，保留查询种类、区域、编队目标、其他绑定、guard、步骤位置和完成边界。不从模型理由猜操作，不修补已损坏JSON，不修改规则或战略参数。

| 边界 | 输入→输出 | 准出 |
|---|---|---|
| 请求装配→模型 | 原保留方法中可解析的spatial步骤、真实场景选项 | 仅枚举真实stepId/sceneId；旧合同不重解释 |
| 模型→Host | 明确选择步骤与场景 | 无需重写argumentsJson；未知选择拒绝 |
| Host→原编译器 | 只替换父来源后的原步骤 | 非来源参数逐值保持；损坏保留参数拒绝，不补造 |
| 原编排→父任务 | 正常补读／确认、编译、队列、冷恢复 | 同产品逐步验证，原记录不变，不执行Native或真实Provider |

先从实际第12步请求复现接口缺口，再执行这条受影响路径的工程门。通过后才续真实模型；K3已经编译的Native查询可先执行，不由本项重做。

## 工程结果

两个生产文件：共享保存场景模块增加保留步骤来源替换；编辑器3.3增加明确select_saved_scene命令，已有3.2/更早请求保持原解释。

- RED：`build/slice272-scene-only-e163-bnTDAs/result.json`，真实第12步确认重抄损坏与接口缺项。
- GREEN：`build/slice272-scene-only-e163-UXGwkp/result.json`，3/3，2次离线注入、0真实Provider、0Native：只改来源及拒绝边界；同Product补读确认后编译父级队列；冷恢复和原件未改。一次GREEN，无已过门重跑。
- 真实K3第9步Native已经执行，查询ok，1组完整联合队形，6000 milli-inches底盘最近距离，双方未接战；见 `build/e163-native-geometry-summary.json`。这是既有模型选择的查询结果，不是本工程注入产生的原生证据，也不是火力测量。
- 实际续行：91321 DS原参数修复；91322 K3原几何结果fact_summary；同版manifest已含E163验收和两处源变更，原D/B/A–C不动、旧账不清，不启动对局。导航 `build/e163-live-current.json`。

`harnessLoopUsed=true`。角色：局部方法修复／事实汇总；工具：原Product、compiler，实际Native只执行已编译的静态队形查询。工程与真实记录隔离，trainingTruth:false；场景选项不能晋级攻击/战略证明。下一依原父级交接选择/应用候选并完成有限火力比较，正式产物仍3/7。

## 真实DeepSeek已越过原阻塞

第13步真实选择select_saved_scene；保存提案的查询参数和guards与保留方法逐值相等，仅父场景变化（`build/e163-live-source-only-observation.json`）。第14步提交后编译1单/0失败。第15步原Native求解实际返回ok/unknownReason:null，6组候选全部底盘最近距离6000 milli-inches且双方未接战；见 `build/e163-deepseek-native-summary.json`。未应用候选或测量火力，不能据此声称哪张军表更优。第16步只进入原fact_summary；K3第12步处于正常来源确认。

## 继续实际执行：候选已应用

以下为同版 E158 隔离副本的后续进展，没有重新运行工程门或修改生产代码。

| 路径 | 实际模型选择与执行 | 结果及边界 |
|---|---|---|
| DeepSeek | 第18步编译 `formation_scene`，选2750号证据的完整选项0；第19步执行 | `resultStatus=ok`、`unknownReason=null`，1个Goliath模型及2个Stalker模型，真实后态 `f7334fcebf51dd836d56dba9e12587dfdafd3f522a9f1f9738008138ac098d90`。第20步为正常来源补读，随后原汇总确认；尚无火力数值。 |
| Kimi Code / K3 | 第15步编译“应用完整队形→保留位置、复核场景”，明确第二步是原任务完成点；第16步执行应用 | `resultStatus=ok`、`unknownReason=null`，真实后态 `4e99cd1f868ca17345c1dcad9fb89f488dc7e1ec97f03c5a246310020a91e890`；下一步复核实际后态，没有重新摆放。 |

原始证据：`build/slice272-provider-convergence-e158-zB9Dje/{deepseek,kimi}/turn-N-result.json`（N见上表）。目前只证明合法假设场景的构建与保存；不能冒充进场路径、攻击结果或策略优势。两路步骤和已读材料不同，不能用这些轮次数直接推导模型能力差异。

K3第17步原生复核返回ok、后态哈希不变；原`current-scene`通过同产品调度成为evidence_ready，原`current-ranged-activation`自动解锁。第18步真正执行该原查询，返回unknown：`RANGED_ACTIVATION_EXPLICIT_UNIQUE_PROFILE_SEQUENCE_REQUIRED`。逐值对比表明原方法和Native实际输入一致：四条武器步骤的parameters都是空对象；运行时validate要求每条含字符串targetUnitId。这是保留方法的缺参，不是新的场景丢失或Supply数值算错，也不是零伤害。原工具已创建局部input-repair职责，第19步仅沿此职责读取真实攻击菜单并修正，未手填模型答或改原Plan。

当前命中错误位置：`packages/online-agent-session/ranged-activation-probability-runtime-v1.mjs`的validate；一次检查同时处理空序列、无profileKey、缺targetUnitId和重复profileKey，故错误名较笼统。后续若现有修复角色无法据实际菜单自动完成，应改善该接口的精确参数交付，而非人工补结果或重复重建合法场景。原射击抽样数256、固定seed及比较控制未改。

## 菜单补查的真实差异

- K3第19/20步提出并确认从2754号证据绑定完整stateRef的inspect，第21步实际返回该实验场景的四个合法Goliath远程域。四个profileKey与旧序列名称一致，各自parameterSchema都要求targetUnitId，唯一可选值为player2-stalker-2；不是武器身份不存在，具体缺口是必填目标。模型此前将武器标识称作“guesses”是其公开解释，不能改写实际菜单事实。
- DS第24步原场景完成，第25步同一旧缺参拒绝；第26/27步选择inspect时参数为空、无来源绑定，第28步读回默认冻结根状态09cd8aa…，而不是已应用场景f7334f…。根状态actionSpace.parameterDomains为空；工具如实记录来源。第29步沿原事实汇总检验能否识别范围不符；此空菜单不得用来证明实验场景无合法攻击。两路源代码未变，原场景不重建。

性能观察：`build/e163-live-phase-timings.json`分开保存请求前、Provider、返回后耗时，属于现有记录的只读计算，不是新性能门。两份workflow快照各约121MiB，工程前后耗时不可算为模型耗时；此处未做清理或存储改造。
