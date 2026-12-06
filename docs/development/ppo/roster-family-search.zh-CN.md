# 双 2000 点军表搜索与对局评估

军表由约束搜索器生成。PPO 只接收已锁定军表，在玩家可见局面上选择对局动作。每次实验冻结规则、候选动作版本、操盘策略、任务、地图、部署和随机种子批次。一份合法军表可多次复赛。

## 两个原房间的轮末传送

公开军表局在第 317 步遇到桌边使徒残影。原菜单试了 336 套落点，110 套越过桌边，226 套底座重叠。补充搜索只在原菜单缺少摆放选项时运行，按行动席可见的模型底座重新组合落点，再交给原裁判。四个使徒均有合法落点。摆放和跳过在原房副本上都通过了预演、签收与独立重放，摆放分支的四个坐标也与行动席输入逐模型一致。[第 317 步的两个后继](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/shade-r317-qc_gwdgg/branches-r317.public.json)

只知阵营局在第 225 步遇到破坏者隧道。裁判要求从标记中心建立一条具有 3 英寸通行宽度的队形连接。一只己方小蟑螂的圆形底座半径为 0.630 英寸，中心距标记约 1.609 英寸，已经占住了连接的起点，任何方向都无法绕开。菜单保留该几何证据，提供原生的跳过动作。独立对照确认，仅保留这个阻挡模型便会切断连接，移走它则恢复连接。原姿态作为摆放请求被裁判拒绝，跳过在原房副本上通过签收与重放。[第 225 步的几何对照](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/shade-r317-qc_gwdgg/branches-r225.public.json)

两份外盘归档均恢复到独立目录，SQLite 完整性和全部 542 条采样的签收链接通过核对。现有两局沿原军表、席位、策略检查点和随机种子续跑。完整对局的计数仍取决于自然终局、整局独立重放和双席可见性检查。[公开局恢复记录](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/shade-r317-qc_gwdgg/resume-r317.public.json) · [只知阵营局恢复记录](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/shade-r317-qc_gwdgg/resume-r225.public.json)

停下前的最后 64 步，公开局单步中位数为 127.9 秒，闭表局为 130.7 秒。其中分别有 2 步和 3 步在 60 秒内完成。按各自这 64 步取平均，空间候选生成占 43.8 秒和 89.6 秒，策略选择占 1.4 秒和 1.6 秒，落子后的回放占 37.3 秒和 35.0 秒。这些计时来自两间原房的并行采集。[逐阶段统计](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/shade-r317-qc_gwdgg/prior-64-step-timings.public.json)

北京时间 19:42，公开原局已签收 320 步，外盘确认到 319 步。第二席第 318 步选择传送，四个使徒的落点与独立重放的状态哈希一致。闭表原局已签收并归档 244 步，第 226 步选择跳过，与原裁判的独立重放一致。两局恢复前分别有 49,406,855 和 33,681,664 字节的采样，续跑后逐字节相同。[原局签收与外盘核对](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/shade-r317-qc_gwdgg/same-room-verification.public.json)

## 12 月 3 日的部署规则修正与赛程入口

本地规则的预备队章节、Deploy 速查和部署章节要求检查对手入场边的 6 英寸影响区。裁判 1.6.1 从本局绑定的敌方入场边读取影响区，逐一检查领队和随队模型的最终底座。公开军表旧局保存至第 98 步，10 次实际部署均合规，但第 26 次决策的菜单多出了一个越界方案。只知阵营旧局保存至第 96 步，第 3 步实际部署有 5 个底座与敌方影响区相交。两局均保留作为复现材料。把旧局第 3 步交给修正后的裁判，领队可单独通过，整队落点被拒；沿同一入场边整体平移 2.5 英寸后可合法部署。

修正后的赛程沿用原有的 48 个配对任务、军表、换边安排及种子，两局从开局重新采样。运行库在本机，每次新增裁判签收后异步向 Lenovo 写入累计归档并读回核对。两间新房的第 2 步归档已在独立目录恢复。前 4 步共检查 67 个部署候选、2 次实际部署，均通过底座检查。00:40 公开局和只知阵营局分别签收 7、6 步，外盘均已追平。完整有效场次为 0/48。计分及正式训练检查军表场景的空间裁判版本。[修正前后实局对照](../../../build/ppo-v31/roster-families-01-deployment-zone-v1/deployment-restart.public.json) · [活动赛程](../../../build/ppo-v31/roster-families-01-deployment-zone-v1/status.public.json)

## 仅凭房间号恢复备份

原进程退出后，先比较本机签收步号与外盘已确认步号。本轮公开原房本机有 199 步、外盘有 192 步，闭表原房分别有 112、109 步。备份日志的 SQLite 13 发生在本机临时快照写入，两间运行库的 SQLite 自检均通过。空间恢复后，对原房运行备份脚本的 `--once` 模式，补齐累计归档。将两份归档还原到空目录后，全部 311 条样本及其签收与本机记录一致。另行保留了公开原房尚待裁判签收的第 200 条采样。[公开局还原](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/same-room-resume-xFCjma40/locked-restore.public.json>) · [闭表局还原](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/same-room-resume-xFCjma40/faction_pool-restore.public.json>)

用各自开局的检查点与原种子复算上述 311 手，动作、全部候选概率和价值都与保存的策略输入对应。其中公开局有 102 手、闭表局有 61 手提供多个候选。公开局中断前记录的第 200 手是 P2 从 35 个候选中抽到的冲锋。原房续跑后，裁判签收了这条原始样本，前 199 条及第 200 条样本的字节与中断时一致，外盘已验证到第 200 步。闭表原房已在原第 112 步之后签收第 113 步，前 112 条样本逐字节匹配。[冻结策略复算](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/same-room-resume-xFCjma40/frozen-draws.public.json>) · [公开续跑签收](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/same-room-resume-xFCjma40/locked-continuity.public.json>) · [闭表续跑签收](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/same-room-resume-xFCjma40/faction_pool-continuity.public.json>)

两间本机房继续沿原签收链运行。外盘旧归档目录列举不到公开房第 23 步、闭表房第 20 步的文件，按完整路径仍可读回并核实 SHA-256。每个房间现在有两个固定位置存放最近的已验证回执。新备份按每 8 个步号分目录，写完后核对 ZIP 和回执均能列举，并重新读取和校验内容，再推进备份步号。

使用 `python3 scripts/restore-starcraft-ppo-room-archive.py --latest-room <房间号> <外盘归档目录> <本机恢复父目录>` 可以在新目录恢复。最新回执或归档无法通过验证时，程序尝试上一份并报告原因和实际恢复步号。两间现役房已用新目录的归档独立恢复公开第 28 步、闭表第 26 步。两份恢复结果均与本机原房的签名和盘面哈希相同。[外盘回读、恢复与故障对照](../../../build/ppo-v31/roster-families-01-deployment-zone-v1/archive-and-trajectory-storage.public.json)

两份近期索引都无法还原时，恢复工具按步号从新到旧查找同房的已验证归档回执，重算整包和各成员的哈希，再从还原库逐步核对采样与裁判签收。隔离试验中，第 34 步的包缺失，第 33 步的包损坏，工具从第 32 步恢复成功，全部 32 条采样与本机原房逐字节相同。恢复目标空间不足时会报告写入失败并清理本次未完成的副本。[历史回执恢复](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/recovery-history-npckja86/streamed-and-history-recovery.public.json>)

公开局签收第 177 步时，本机临时 ZIP 曾因空间不足写入失败。备份现在每次只临时保存一份本机一致性 SQLite 快照。两个后台备份进程共用临时快照工位。样本从本机原记录按快照中的签收顺序直接写入外盘 ZIP，发出的整包字节同步计算 SHA-256，写完再绕过缓存读回并核对。两间原房各自在本机采样和签收。[临时文件与回读验证](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/recovery-history-npckja86/streamed-and-history-recovery.public.json>) · [最后一步及恢复回归](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/recovery-history-npckja86/archive-exit-regression.public.json>)

新启动且开启压缩的收集器把原始玩家轨迹写为 `trajectory.json.br`，在采集清单中记录文件名和压缩字节的 SHA-256。回放和训练入口按清单验证文件，再核对原始轨迹身份。已有 JSON 和 gzip 轨迹沿用原清单读取。相同的 8 步标准局原文共 60,457,177 字节，gzip 占 10,681,821 字节，Brotli 占 467,963 字节，解压后的原文 SHA-256 相同。公开第 199 步和闭表第 112 步恢复时，两个续跑进程均启用了新版压缩导出，整局文件将在自然终局后验收。[8 步轨迹实测](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/terminal-storage-Cjr20A74/reference.public.json>) · [历史 gzip 与长文件读取验证](../../../build/ppo-v31/roster-families-01-deployment-zone-v1/archive-and-trajectory-storage.public.json)

闭表原房的前两步曾在独立回放的开局检查被拒。原始记录绑定了空间裁判 `1.6.1`，重建的房间记录漏掉了该字段。配对房现在核对原始检查点与实际加载的裁判版本。旧的无版本检查点保留原始身份，现行赛程要求明确绑定。用同一份两步副本重放后，新旧压缩格式得到相同的签收、抽样、轨迹身份及两席可见输入摘要。双方各复核了开局和两手之后共三个盘面，截断副本的训练准入申请为零。[原房副本的独立回放](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/terminal-storage-Cjr20A74/verification.public.json>)

### 长局的可见历史

原始玩家轨迹保存每个决策时该席能看到的日志。公开局第 317 步的一个席位视图已有 432 条，序列化后为 421,375 字节。现在对同一席的连续视图比较完整的旧日志字节，并检查后面确实追加了新的数组元素。符合条件时，先前的不可变记录可在内存中共用。历史记录被修订、日志缩短或切换席位时，各席仍按自己的投影保存内容。

用两间原房的独立存档取了 70 份真实席位历史，66 次追加中共复用 12,930 条既有记录。只计保留这 70 份日志所占的堆内存，原实现为 21.2 MiB，新实现为 4.9 MiB。逐份输出字节相同。闭表双满点开局的两次签收已用现行裁判从原房副本重新编译，轨迹哈希和 Brotli 文件哈希均与原件一致。旧 22 步工程终局的轨迹读写与末步篡改检查也通过了；该旧房绑定的裁判版本与当前版本不同，本次原生重算只覆盖前述两步。[内存、字节和原房验证](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/trajectory-history-yqep9gnd/verification.public.json)

本次轮末恢复从放行到核实首个新签收，公开局约 3 小时 29 分，闭表局约 2 小时 41 分。这段墙钟时间包含历史重放、冻结策略抽样复核、首个新动作和外盘确认。上述实验只测轨迹的内存占用，实盘单步耗时仍以采集日志为准。[公开原局连续签收](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/shade-r317-qc_gwdgg/continued-r318.public.json) · [闭表原局连续签收](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/shade-r317-qc_gwdgg/continued-r226.public.json)

### 终局冷验中的原始轨迹校验

独立冷验从磁盘读取并冻结原始轨迹，校验内容身份后，原始输入审查与数值样本构建可共用同一对象的证明。另一份对象需要逐项校验。裁判仍从开局逐手重放，双方席位输入仍逐盘面重建。

从闭表原房的两步归档实测，原始轨迹完整校验从 6 次降至 1 次，校验所用 CPU 时间从 6.52 秒降至 1.24 秒。这组计时只覆盖原始轨迹校验。另起进程执行完整冷验，两个原生动作、每席三个盘面、数值输入、抽样、末状态和准入结果与先前冷验逐项相同。重新编译该归档也产生相同轨迹哈希。只冻结外层的副本在改动最后一步后会被拒绝。[原计时](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/cold-source-verification-7r0mgp0r/two-baseline.public.json) · [复用后计时](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/cold-source-verification-7r0mgp0r/two-protected.public.json) · [独立冷验结果](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/cold-source-verification-7r0mgp0r/cold-comparison.public.json)

对已归档的 22 步工程终局重复同样的对照，原始轨迹校验 CPU 时间从 57.11 秒降至 9.76 秒。两次都读出相同的自然终局、0 比 0、训练轨迹身份和准入结果。该工程样本来自早期场景，本轮 48 场满编赛程继续按自己的原房签收与整局冷验计数。[两组对照与终局样本](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/cold-source-verification-7r0mgp0r/verification.public.json)

### 第四轮十二模型冲锋

闭表局第 288 步掷出 6，12 只迅猛虫冲锋哨兵，领队最多移动 11 英寸。旧搜索得到的 34 个完整提案均未通过领队路线的模型间隙检查，裁判也拒绝了距离不够和目标分散两种失败理由。补充的候选只在原菜单没有可执行方案时启用。它在行动席能看见的桌面上寻找与目标圆底接触的领队落点，再围绕领队安排其他同尺寸圆底。每一整队提案都交回原生裁判检查。

在第 288 步的外盘还原副本上，两套不同落点都通过预演、执行和独立回放，双方各看到了 12 个模型的最终位置。少放一个模型会被拒绝。续跑前逐字节核对了全部 288 条样本、策略和军表，保留原房号与已签收的冲锋骰。[原生回放](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/charge-r288-mc8g94_u/branches.public.json) · [原房续跑依据](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/charge-r288-mc8g94_u/closed-resume.public.json)

### 第五轮射击宣告的席位输入

公开局第 383 步后，当前行动席是玩家一。攻城坦克的射击宣告有 `pass`、`Shaped Blast`、`Smart Shells` 三项，玩家二在这一盘面没有该宣告菜单。输入编码现在从行动单位的原生菜单读取所选名称。若规则版本带有卡牌支付参数，还会核对所选能力与支付组合，并将卡牌映射到本席可见的卡牌引用。本局的三个选择都没有支付字段。目标选择在后续动作发生，宣告时尚未掷攻击骰。

从外盘恢复的 383 条签收与本机样本逐字节相符。按原种子 2101 复算全部 383 次策略抽样后，完整菜单有 213 个候选。策略在副本选择了冲锋，该分支和坦克的三个宣告分支均已分别执行并独立回放。赛程已用原房号接回公开局，原房下一步仍以实际新增签收为准。[原生菜单与双方权限](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/charge-r288-mc8g94_u/ranged-menu.public.json) · [四个分支及冻结抽样](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/charge-r288-mc8g94_u/ranged-branches.public.json) · [原房续跑记录](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/charge-r288-mc8g94_u/open-resume.public.json)

## 比较条件

- 对手已公开并锁表时，固定其同一份军表。此口径用于已约定的公开对阵。
- 只知道阵营时，预先冻结该阵营的代表表池和权重，默认各代表等权。参赛表须在抽取实际对手前锁定。闭表房按玩家投影发牌面信息，保留对手未公开预备队的隐藏状态。
- 两种条件分别排名。各自保留胜、平、负、胜率与样本数，同时用胜 1、平 0.5、负 0 计算对局积分率。按同一对手、种子、换边两局成组比较。宣称提升前使用另一批种子复验。计算区间时以换边组为单位。探索期不能把领先的小样本写成最高胜率。

## 先找不同的表，再找相似的改良表

1. 按本版原生 Builder 确认单位、编制、升级、卡、气体与编制位限制。每张表实际花费必须恰好 2000 矿。起始池用历史补点候选和工程固定军表作种子。首次运行的搜索空间及其局限应随结果保存。
2. 同一阵营内对三个多重集合计算加权 Jaccard 相似度，各自使用交集数量之和除以并集数量之和。单位型号及大小编制占 65%，单位所带的整组升级配置占 20%，战术卡占 15%。相同单位多编一队会改变计数。调整数组顺序和实例编号不应产生新表。权重衡量构成，相同作战职能或打法仍需从实局验证。
3. 初始代表用距离最远的两张起步，再逐次选与已有代表的最大相似度最低者。任意两代表相似度上限初设 0.65。中间地带保留，避免把差一点达不到门槛的候选硬拉入新族。
4. 族内以领先代表为母表，优先改一个单位配置或一张战术卡，维持满点及合法性。与代表的相似度至少 0.85，且须确实发生变化。固定母表为锚，避免多轮变异偏离原族。两阈值可按观测分布另立版本。局部奖励使用同条件新表相对母表的配对积分率增量。母表和候选同时参加新种子的复评，增益不确定则保留母表。
5. 原生自然终局、原始回放全长冷验与席位重编码通过，双方完整花满 2000，才计胜负。截断、基础设施失败、缺边或对手覆盖不足列为待补，不能算平局。正式 PPO 准入沿用独立流程。

## 本轮实现和使用

工程池包含两席既有精确补点器产物和两张固定工程表。10 种构成均重新通过 PPO 工作树的原生 Builder。塔达林两个代表的相似度为 0.364，斯图科夫为 0.170。固定对手模式以预先指定的工程表为基准。只知阵营的模式对另一阵营的两个代表等权评估。正式约战可用 --locked 指定包含两份已确认原生军表的 JSON 数组，并将结果写入新的赛程目录。

首批每阵营有固定对手 8 场、闭表对手池 16 场，合计 48 场。两种条件有独立赛程和排行榜。开局、恢复和冷验读同一份绑定发布版本的军表，规则端逐席重新构筑。操盘采用同一组初始化权重，搜索期间冻结。种子控制两席各自的策略抽样流。独立冷验从两席起始种子出发，在每个签名前局面重新编码玩家观察、重抽动作，并逐步比对随机流状态、动作与策略概率。计分要求两席已核对的抽样数之和等于签名动作总数。各局的原生机会事件按签名回放核对。不同轨迹可能触发不同的机会事件。

当前 48 个场次的冻结输入已在本机保留。17 份文件合计 146,975 字节，包括赛程、军表、配对和空间裁判版本。用保存的 10 张军表重新计算表族、14 种有序军表配对及全部任务标识，得到与原件逐项一致的 24 组换边。按任务分为公开 16 场、只知阵营 32 场。部分配对在另一阵营的评估中再次出现，每个任务分别采集自然终局并复核。探索使用 2101、2102 两个策略种子，复评预留 8801 至 8808。两间正在运行的房间都已核对到各自的军表和操盘检查点。[本机赛程核验](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/frozen-campaign-5kasmjnz/verification.public.json>) · [原文件哈希](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/frozen-campaign-5kasmjnz/file-hashes.public.json>)

族内每一轮以该批探索实测胜率、其次积分率选择一个代表。仍并列时按稳定军表 ID 选择本轮搜索母表。局部邻域试换一张战术卡，或一个单位的等价矿费配置，由原生 Builder 再审。只有配对胜率和积分率均提高的变体才进入保留种子复评。默认 8 个保留种子，按种子汇总两边及对手池的成绩，报告配对胜率差、积分增量、单侧符号检验。首版晋级要求两个增量均为正且单侧 p ≤ 0.05。保留种子仅比较母表与预先选中的一个变体。下一轮实验需重新冻结种子。

- 生成时运行 `node scripts/run-starcraft-roster-family-search.mjs --mode=prepare --source=<本地精确预算候选文件> --out=build/ppo-v31/<新赛程>`。
- 新赛程也可用 `--drafts=<原生未满点草案数组>` 替代 `--source`。此入口调用原生精确预算搜索，保留每个草案的已购项，尝试追加不同单位配置和战术卡，再分族。搜索节点、合法完成数和截断状态随候选存档。
- 同目录运行 `--mode=run` 会逐个开启原生房，调用收集器及独立冷验。中途截断、工程故障或复核不合格会保留原件供诊断。
- 同目录运行 `--mode=advance` 会计算已完成阶段的分数，输出下一阶段清单。
- [当前军表与各族距离](../../../build/ppo-v31/roster-families-01-deployment-zone-v1/campaign.json) · [开局场次](../../../build/ppo-v31/roster-families-01-deployment-zone-v1/explore.json) · [分条件进度](../../../build/ppo-v31/roster-families-01-deployment-zone-v1/status.public.json)

开赛前用两份真实代表做了邻域抽查。每席各找到一份换卡、一份改单位配置的合法 2000 点变体，相似度在 0.925 至 0.964 之间。重排卡、单位、升级并改实例名后，两份原表的构成标识均保持一致。[邻域原生审计](../../../build/ppo-v31/roster-families-01/neighbour-preview.public.json)

已用当前冻结发布逐一核验四份代表军表。两份塔达林代表之间的相似度为 0.364，两份斯托科夫代表之间为 0.170。每份代表都能生成 6 份不同的合法近邻。四份母表和 24 份变体分别放在两席时，正式写表器都确认花满 2000 点。48 项探索任务的种子、对手、换边和军表哈希均与冻结任务相符。[四份母表和 24 份变体的逐席审计](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/frozen-family-neighbours-_b3mw11p/verification.public.json)

| 阵营及代表构成标识前缀 | 改单位配置 | 换战术卡 | 与母表的相似度 |
| --- | ---: | ---: | ---: |
| 塔达林 `935dd8f79e` | 1 | 5 | 0.940–0.964 |
| 塔达林 `faab3bc28b` | 1 | 5 | 0.950–0.964 |
| 斯托科夫 `1d5e6a7043` | 2 | 4 | 0.925–0.960 |
| 斯托科夫 `f3e0377437` | 3 | 3 | 0.963–0.964 |

这些数字描述变体数量和构成差异。公开锁表与只知阵营分别等待各自的真实探索结果，确定母表后，再按原方案比较胜率和换边积分。

军表搜索评分用于冻结工程条件下的比较。正式 PPO 沿用独立准入，局内奖励沿用原生胜负。

数值轨迹从实际采样和签收重建时，适配器会保存当时的内容哈希与格式标识。以后核验时重新计算待验记录的哈希，与这份基准比较。调用方修改自己的内存副本后，原始归档仍能独立验过，修改过格式标识的副本会被拒绝。现行闭表两步归档和旧工程终局 22 步的数值轨迹哈希均与原件一致。闭表两步副本还重新通过原生冷回放，两席各复核三个盘面，整份结果与之前的冷验一致。该副本止于开局两步，训练准入请求为零。[数值轨迹和冷验记录](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/numeric-source-8cl_xrh5/verification.public.json)

闭表首个配对另行通过只读重开。开局状态哈希与首次建房一致，两席分别可见己方 10 和 9 个编制，均可见 0 个对手预备队编制，对手公开卡分别可见 4 和 5 张。双方原生审计各花满 2000 矿。[双席闭表开局记录](../../../build/ppo-v31/roster-families-01/closed-opening.public.json)

从两份未满点草案直接进入同一生成入口的结果为 1840 矿草案得到 1 份满点配置，1840 矿草案得到 4 份满点配置。两个输入各自只覆盖到一个代表族，按范围保留，未混入已冻结的 48 场。[原生补点搜索回执](../../../build/ppo-v31/roster-families-01/draft-intake/exact-budget-options.json)

固定公开对手的首场已从原生开局独立重建前 4 个签名动作。四步均由第一席决策，部署时有 39 个候选。按赛程种子 2101 重算的动作、概率和随机流状态一致，换成 2102 即被拒绝。第二席抽样及整局胜负待该房后续签名记录。[首场种子复核](../../../build/ppo-v31/roster-families-01/seed-replay-r4.public.json)

第二席在第 7 个签名动作从 54 个候选中选择桌边部署。独立回放重建了第二席的可见输入、动作概率和本席种子流，匹配 6 个模型的落点和朝向。误用第一席的种子流会被拒绝。[换席部署原件](../../../build/ppo-v31/roster-families-01/second-seat-deploy-r7.public.json)

PPO 的只读查询已接入原生 RoomStore 的不可变局面。对同一签名开局交替读取 4 次，普通读取用时 366–433 毫秒，复用只读局面用时 91–135 毫秒。在实局第 10 步的同一状态下，两种读取的两席可见信息、3 个原生参数域、5 个候选及策略输出一致。此测量只覆盖状态读取，完整对局总耗时仍待实测。[读取用时](../../../build/ppo-v31/roster-families-01/room-reads.public.json) · [实际菜单对照](../../../build/ppo-v31/roster-families-01/room-reads-menu.public.json)

首场公开军表对局第 13 个签名状态中，斯图科夫已发动孵化、两次菌毯扩张及扫描。双席的玩家观察均显示 2 个菌毯瘤、6 英寸扫描区域和召唤炮塔的当回合限制（Structure 除外）。4 张已耗尽的公开卡可支付资源均为 0，当时双方看到相同的 0 比 0。该记录只对应本场公开军表及此状态。[双席实局观察](../../../build/ppo-v31/roster-families-01/public-ability-views.public.json)

### 双工位的签收速度与可选动作数

12 月 3 日从两间持续运行的冻结原局逐步核对了策略采样、原生回执、动作类型和签收前状态。公开局前 252 步中，126 步有多个合法选项，两席分别为 67 和 59 步。只知阵营局前 165 步中，有 86 步可选，两席分别为 48 和 38 步。其余 205 步各有一个合法选项。两个区间末端的外盘归档均已在独立目录恢复，SQLite 通过完整性核验，原始采样文件与本机参与统计的 252 步和 165 步逐字节一致。训练准入仍需两局各自的自然终局、完整冷回放及双席观察复核。[两份实局归档的恢复结果](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/two-room-training-yield-s18mb7om/external-restoration.public.json>)

| 对局与连续步号 | 每步中位数 | 每步平均 | 第 90 百分位 | 60 秒内完成 |
|---|---:|---:|---:|---:|
| 公开军表，第 201–252 步 | 103.5 秒 | 128.0 秒 | 205.2 秒 | 2/52 |
| 只知阵营，第 114–165 步 | 95.8 秒 | 158.5 秒 | 519.3 秒 | 8/52 |

计时从上一步完成当步回放到本步完成当步回放，排除了进程启动时的席位接入。公开局的时间分别有 23.5% 用于当步回放、22.0% 用于生成空间候选、21.5% 用于应用动作、18.8% 用于预演。只知阵营局有 46.0% 用于生成空间候选。策略决策在两个区间各占约 1%。两段局面和动作分布不同，整局结束后的独立回放另行计时。[每步计时、选项数与回执对应](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/two-room-training-yield-s18mb7om/verification.public.json>)

在上述 212 个有多个选项的步骤中，按每步实际候选数建立等概率基线，再计算策略给出的概率与基线的总变差距离。公开局的中位距离为 0.00324，只知阵营局为 0.00406。两局使用冻结初始化权重，实测抽样接近等概率。包括单选步骤在内的 7,307 个候选，在各自菜单内的 256 维数值表示均能相互区分。策略能否利用这些差异提高胜率仍待训练和换边评估。[候选表示与实际抽样分布](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/two-room-training-yield-s18mb7om/policy-choice.public.json>)

### 单步耗时与并发

目标为一次真实决策从读取行动席局面至签收并完成当步回放用时不超过 60 秒，30 秒作为优化方向。收集器在进程内保留最近 64 个完整步骤的墙钟时间、行动和阶段，独立记录候选、预演、确认、落子与回放耗时。签收间隔包含上一动作的回放，和单步指标分开报告。首场第 1 至 28 个签收之间，中位间隔 135.6 秒，P95 为 229.4 秒，27 个间隔均超过 60 秒。[原始间隔统计](../../../build/ppo-v31/roster-families-01/signed-intervals-r28.public.json)

第 144 步实际四模型移动和重摆的两份菜单逐项一致，包括候选顺序和拒绝统计。每个动作域的原生查询均由 16 次降至 14 次。共享机器上，两次独立测量中移动分别用时 40.1 和 61.5 秒，重摆分别用时 59.3 和 86.8 秒。单次对照未显示墙钟改善。[原始队形菜单对照](../../../build/ppo-v31/roster-families-01/formation-menu-timings-r144.public.json)

启动赛程可用 `--mode=run --workers=2` 同时处理两场独立对局。每场单独收集与冷验，单个调度器持有赛程锁，签名与行动席顺序在各自房间内保持。默认单工位。公开进度以有序、至多一笔在途的写入与下一步重叠，退出前等待写完。原生房仍在 SQLite 提交成功后签收。正式训练和表族计分沿用原有完整局准入。

真实首场从第 16 步检查点验证到第 18 步。已有第 17 步的验证结果时，原生引擎追加核验第 18 步用时 18.2 秒。新开的独立引擎从检查点重算两步用时 54.9 秒。两边完整状态和回执链一致，改动开局分数、检查点分数或前一份回执均被拒绝。两个用时覆盖的动作数不同。存储对照另行核验了事务冲突、完整日志和旧调用方的返回值。[原生回放对照](../../../build/ppo-v31/roster-families-01/step-speed-replay-r18.public.json) · [存储和调度检查](../../../build/ppo-v31/roster-families-01/step-speed-contracts.public.json)

双满点测速房第 5 至 6 步的原生动作是结束激活。完整状态 JSON 为 13,608,996 字节，记录顶层变更和删除项为 176,265 字节，占 1.30%。独立用原状态和差异重建的全量对象逐字段相等，状态哈希与第 6 步签收回执一致。这是单步状态体积试验，现行 SQLite 存档格式未切换。[状态差量重建](../../../build/ppo-v31/roster-families-01/step-state-delta-r6.public.json)

已在隔离测速收集器加入 `--compressRoomSnapshots=true`。大快照用快速无损压缩后再做原有 AES-GCM 认证写入，压缩格式与普通格式使用不同的认证上下文。新读取器可逐条读取两种格式。原有日志、采样和小对象维持原编码。一次真实房间 JSON 从 13,705,018 字节压到 2,031,088 字节，压缩 607 毫秒，解压和逐字节比对 370 毫秒。磁盘签收与游戏步骤单独实测。原赛程沿用其当前写入格式。[原始编解码测量](../../../build/ppo-v31/roster-families-01/room-payload-size-r6.public.json)

在相同第 6 步签名局面启动两个隔离分支，使用相同两份满点表、策略与随机流。第 7 步部署普通写入 156.6 秒、压缩写入 120.5 秒，第 8 步技能重摆分别为 99.1 秒、117.1 秒。压缩分支两步的进程 CPU 时间为 52.2 和 50.4 秒。逐步核对完整行动席样本、动作概率、提案、原生事件和后继状态均一致。另一个新进程读回两种第 8 步存档，完整开局和最终状态相等。当前房间加密快照从 18,365,066 字节缩至 2,721,098 字节。两步的预演、落子、回放每步平均分别 29.9、28.8、28.1 秒。该对照在共享主机上运行，尚未达到 60 秒目标。赛程入口接受 `--compressRoomSnapshots`，默认保持原格式。[完整动作对照](../../../build/ppo-v31/roster-families-01/compressed-step-timings.public.json) · [独立进程读回](../../../build/ppo-v31/roster-families-01/compressed-cold-reopen.public.json)

冻结赛程已实际并行启动首场公开对手和首场闭表对手池对局。闭表房开局两席各花满 2000 矿，分别可见己方 10 队、9 队和对手的 4 张、5 张公开卡。双方只能看到己方的军费明细，得分均为 0。分别改变一枚对手预备模型的朝向，所属席观测随之变化，对手观测哈希保持一致。第一席完成桌边部署后，第二席可逐枚看到该队 3 个模型的位置和朝向，另外 9 队 23 个预备模型继续隐藏。首四步完整用时依次为 78.8、56.2、118.4、113.3 秒。部署的候选、预演、确认、落子、回放分别占 26、20、17、24、17 秒。调度器和独立收集器可共享同一场次路径，每个场次的 SQLite 写锁覆盖开房或恢复到收集结果落盘，全程仅允许一个收集器写入。[冻结闭表房双席观测与计时](../../../build/ppo-v31/roster-families-01/closed-scheduled-observations-r4.public.json)

闭表房第 4 步后，两个 12 模型的 Raptor 编制和一个 18 模型的 Swarmling 编制都缺部署候选。原生裁判要求每枚底座都在领队编队距离内，并通过避障检查。现在，原有桌边队形覆盖不了该动作域时，收集器会调用原生队形搜索。对于可由原生圆底座距离判定排除的整个刚性队形，直接跳过沿不同桌边、不同深度的重复尝试。三个编制各获得 3 个合法选项。第 4 步同一签名局面的菜单保留 31 个候选，节省 216 次无效原生查询，完整菜单生成实测 47.6 秒。核对了未剪枝菜单的每个候选、顺序和原始拒绝计数，重新编码并独立重放此前 4 个回执，策略概率与抽样全部一致。[闭表第 4 步校验](../../../build/ppo-v31/roster-families-01/closed-deployment-prefilter-r4.public.json)

公开房打到第 2 轮、第 62 个签名动作。斯图科夫的 For the Swarm 额外移动中，原有 12 个刚性平移都被拒绝。零候选时接入原生队形搜索后，六模型 Infested Marine 有 2 种合法选择，均逐一核对了领队路径和全队落位。该局面完整菜单共 96 个候选，含对新选项的再次验证，共用时 201.6 秒。每个工位先覆盖一种对手信息条件；调度器验证原失败、局面和修复凭据后，才允许该冻结场次从零开始重赛。原房间文件及失败标记保留在原路径。[公开第 62 步校验](../../../build/ppo-v31/roster-families-01/open-extra-move-recovery-r62.public.json) · [双工位和重赛回归](../../../build/ppo-v31/roster-families-01/paired-worker-retry.public.json)

两条重赛工位已实际从开局完成签收和当步回放。逐局对比了旧房与重赛的军表、操盘网络权重和候选版本。公开房前三步为 71.2、63.3 和 142.8 秒，闭表房首步为 87.1 秒；这四步均超过 60 秒。两间原失败房继续保留。[双局重赛签收快照](../../../build/ppo-v31/roster-families-01/two-lane-clean-retry.public.json)

主机为 6 物理核、12 逻辑线程、32 GiB。曾同时运行 2 场冻结赛程和 2 间工程房；直接观察到四间房都有签收。15.1 秒实测中，全机 CPU 忙碌率 55.2%，四个行动进程分别占用约 0.42 个逻辑核；同场次等待锁的进程只占 0.1% 单核。同期外接盘三段观测为 13.0 至 18.5 MB/s。上述是共享主机的短窗口，无法确定硬件的并发上限。[主机和工位实测](../../../build/ppo-v31/roster-families-01/host-four-rooms-load.public.json)

按单工位先达标、再做四工位吞吐对照的顺序验证。第 6 个签名检查点的原实现复测中，部署 167.6 秒、重摆 110.7 秒，包含独立当步回放；恢复初始化曾预热第一份菜单。新版把已有权重且没有悬挂动作的恢复首步菜单放回计时区间。采样执行栈跨越异步进度写入，只用于定位本窗口的热点；独立步骤以收集器阶段时钟计量。SQLite 原生提交和重复读取整份房间占了该窗口的大部分时间。已在私有工程连接用 SQLite 事务版本识别已认证的同一行，并在热回放只读开局、检查点和完整日志。另一连接使用相同游戏计数器替换密文时能够检测，损坏密文、回滚、CAS 和原始冷读均已复核。[剖析窗口](../../../build/ppo-v31/roster-families-01/profile-r6-r8.public.json) · [写入并发回归](../../../build/ppo-v31/roster-families-01/committed-row-cas.public.json) · [冷热回放读一致性](../../../build/ppo-v31/roster-families-01/replay-inputs-r8.public.json)

冻结 PPO 已做数学等价的共享局面前向计算，实体编码器方案及席位排列对照见[策略网络评估](policy-architecture.zh-CN.md)。


### 单步持久化和双盘对照

同一 R6 检查点、种子 2101、双满点军表的首轮优化，部署和重摆分别用时 297.3 和 55.8 秒。原实现为 167.6 和 110.7 秒。两次首步计时均未含双席接入，第二步连续计时。八份完整行动席样本、提案、动作、随机结果、原生事件和后继状态逐项相同。新计时器将接入两席及生成首份菜单列入首步，并单列接入耗时。非突击阶段的远程枚举保留原生验证、待选项和禁用说明，两席 R8 的单次调用从 424–713 毫秒降到 35–70 毫秒。[完整分支对照](../../../build/ppo-v31/roster-families-01/single-step-optimized-r8.public.json) · [远程枚举对照](../../../build/ppo-v31/roster-families-01/ranged-preparation-r8.public.json)

将 SQLite 页缓存调到 32 MiB、将自动检查点推迟到 8192 页，在最初四次合成写入中较快。跨检查点的 14 次写入连同最终关闭，在当时的共享外盘上总计为默认 161.3 秒、调参 578.4 秒；因此已撤回该配置。压缩私有连接仍使用每次提交完整同步。R62 旧存档的一次开局读取需返回 18.1 MB。热回放现在可缓存一次不可变开局；相同游戏计数下另一连接改写开局、回滚或损坏密文均已实测。进度文件更新可合并为最新已签收状态，落子和逐步样本仍各自按顺序写入。[持续写入](../../../build/ppo-v31/roster-families-01/sqlite-wal-commit-r6-shape.public.json) · [开局缓存](../../../build/ppo-v31/roster-families-01/replay-opening-version.public.json) · [进度写入](../../../build/ppo-v31/roster-families-01/progress-writer.public.json)

双盘验证入口为 `scripts/benchmark-starcraft-ppo-local-spool.mjs`。它从隔离副本恢复，使用原生收集器采样、预演、确认、落子、签收和重放。本机先备份活跃 SQLite 的一致版本，关闭读事务，后台才复制这一份独立数据库与对应的样本前缀。外盘通过完整性检查后原子更新快照指针。最后由新进程仅用外盘文件重开规则引擎，复核完整签名链、玩家样本摘要与参考分支。基准只在指定步数运行，不生成训练批次。

同一份有效的 `--source` 是含 SQLite、权重与逐步样本的签名房。`--through` 指定停止签收的修订号，`--seed` 沿用原席位种子，`--reference` 提供目标修订的参考回放。首次运行生成的 `template.sqlite` 可通过 `--template` 供后续对照使用。`--lanes=1` 和 `--lanes=4` 分别运行一间、四间独立副本；本机模式传 `--localRoot` 指向项目内的系统盘工作目录，外盘直写对照传 `--storage=external`。基准使用原生逐步和最终签名重放，比较结果保存在每组的 `report.public.json`。

实际双盘对照使用同一签名 R6、两张 2000 点军表、种子 2101，向前打部署和技能重摆两步。每个新进程均完成在线签收与回放，另起规则引擎从磁盘读回 8 步。10 个房间的玩家样本、动作、随机结果、原生事件和后继状态与原参考分支逐项一致。测试时同机另有两间对局。以下速率从首个工位接入到最后一个动作签收，初次进程加载和后续独立冷验另计。

| 存储 | 并发房数 | 首步部署（含接入） | 连续技能重摆 | 合计签收步/分钟 |
| --- | ---: | ---: | ---: | ---: |
| 外盘直写 | 1 | 69.0 秒 | 57.5 秒 | 0.95 |
| 本机热写、异步外盘 | 1 | 108.2 秒 | 56.4 秒 | 0.73 |
| 外盘直写 | 4 | 126.0–129.6 秒 | 69.0–72.2 秒 | 2.32 |
| 本机热写、异步外盘 | 4 | 139.7–140.6 秒 | 68.2–69.9 秒 | 2.27 |

本机四路各形成两个一致快照，取快照用时 0.47–0.93 秒；固定资料和首次快照传输校验合计 17–20 秒，后续快照 1.7–3.0 秒。每间短局保留约 43 MiB 工作文件。四收集进程同时驻留内存的采样峰值为 7161 MiB，系统盘可用空间最低为 236 MiB。本机后台同步可将归档移出签收路径；该对照中连续重摆仅略快，合计吞吐未提升。冻结赛程沿用现行落盘方式。四路本机重摆平均耗时包含空间候选 14.7 秒、预演 12.5 秒、落子 15.9 秒与回放 18.1 秒。下一轮提速应对照这些调用的重复工作。[完整双盘对照](../../../build/ppo-v31/roster-families-01/local-storage-comparison.public.json)

### 闭表实局第 13 步的召唤和变形

在双方各 2000 点、只知对手阵营的冻结场次中，Corpser Roach 可用三张资源卡召唤三枚 Roachling，Cocoon 卡可把一枚现有模型变形为 Ravager。收集器按己方母体模型、编队朝向和新模型底座生成接触位置，再由原生规则检查。第 13 步的四个参数域共给出七个候选。两种能力各有两个合法位置，每种均可选择不同的母体。执行召唤后母体队保持三枚，变形后由三枚减为两枚；新建的 Ravager 受当轮激活限制。这些位置是有界采样。当前校验覆盖这两项能力与该签名局面。

训练输入把母体编码为当前席可见的己方模型；尚未出现的三枚 Roachling 只使用本次召唤动作内的模型编号。改变一枚对手预备模型的朝向后，用更新后的完整状态重新生成原生菜单。所属席能看到变化，行动席七个候选的特征、顺序、策略概率和价值估计逐项相同。独立重建了开局以来的 13 份观测、动作提案、同种子抽样与签名回执。原失败房保留，重赛沿用原种子、军表和冻结策略。[落点、原生效果和 13 步前缀](../../../build/ppo-v31/roster-families-01/closed-lifecycle-flanks-r13.public.json) · [重建菜单与隐藏朝向对照](../../../build/ppo-v31/roster-families-01/closed-lifecycle-hidden-menu-r13.public.json)

新房放下 Ravager 后，原损失补给投影缺少新生单位的初始值。现依据原生变形裁决、官方卡面、母体模型和出生事件复核。该实局中的 Ravager 出生补给为 1，出生时损失为 0；模拟该枚后来被移除，损失为 1。篡改出生事件的补给值被拒绝，双方均能在场上看到新模型。[出生补给与双席观测](../../../build/ppo-v31/roster-families-01/closed-ravager-born-supply-r14.public.json)

## 公开房的第 34 步采样恢复

种子 2101、被评军表在第一席的公开房于第二轮 R95 停止。其 R34 原始 NDJSON 行长 39,556 字节，混入外来规则正文和空字节。使用独立冻结开局、原签名 R32 检查点和原回执重建行动前状态，按冻结种子和双方各自的抽样流重建原决策。所有 17 个完整决策字段与旧记录吻合，包括完整观测的原始哈希、动作、概率和价值。对应原始签名动作的后继状态与 R35 相同。复原文件独立保存并完整读回，95 步的冻结策略抽样均与其记录相符。[字段对照](../../../build/ppo-v31/roster-families-01/locked-sample-r34-rebuild-comparison.public.json) · [原件与复原件哈希](../../../build/ppo-v31/roster-families-01/reconstructed-locked-sample-r34.public.json)

同房从 R80 原始签名检查点重放了 14 份原回执，再用原采样提案重建末步，各步均核对原状态哈希。恢复的 R95 与原失败局面一致。当前原生域列出一个己方伤害支付选择，已验证其输入、签收和后继回放；两份修复证据共同登记该配对可从开局重赛。[阿拉纳克支付](../../../build/ppo-v31/roster-families-01/locked-alarak-r95.public.json) · [重赛证据](../../../build/ppo-v31/roster-families-01/open-wrath-recovery-r95.public.json)

公开换边房种子 2101 在第一轮 R34 遇到同一能力。用该步的外盘一致性快照打开原局，支付唯一合法的己方伤害目标后，原生裁判授予阿拉纳克 4 英寸奔跑。该距离写入行动席全局输入，跟随窗口给出 7 种经原生规则验证的走法。另行落下一种走法并独立回放，确认授权被消耗。两种席位的原配对均已登记从开局重赛。两次验证使用原签名局面上的独立分支。[换边支付与后续奔跑](../../../build/ppo-v31/roster-families-01/reverse-highlord-run-r34.public.json)

闭表第 34 步的外盘归档还对照了两种续跑方式。从开局逐手重演需要 34 次原生转换。先核实裁判签名历史、再用检查点恢复规范化动作和尾段，需要 30 次。两条路径重现相同的 34 次抽样、11 个动作规范化结果、盘面和签收链头。测试分别改动签收、顺序、检查点、模型或合法动作菜单等，共七组无效输入均被拒绝。两次运行分配的 CPU 时间不同，墙钟时长不能用于推算加速比。[原房归档对照](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/resume-checkpoints-q5i0flwc/verification.public.json)

### 逐步冷验的实际成本

终局独立验证与训练轨迹编译每次从当前局面回放一份签名回执，下一步换用其后继局面。现在这两条逐步路径可以省去只供重复前缀使用的指纹准备；在线房间的整段回放沿用前缀复用。以种子 2101 的公开换边房第 32 至 34 步做顺序平衡对照，两种路径所得状态、签名链头均相同；篡改回执或起点状态均被裁判拒绝。两个步骤的平均墙钟时间分别为原路径 108.9 秒、逐步路径 110.1 秒，CPU 时间分别为 29.2 和 25.4 秒。共享机器上的这次对照未观察到稳定的墙钟加速。单独测同规模真实冻结局面的前缀准备，每步约 0.97–1.35 秒 CPU。实局采样速度仍单独计量。[签名与计时对照](../../../build/ppo-v31/roster-families-01/streaming-cold-ab-r32.public.json) · [准备成本](../../../build/ppo-v31/roster-families-01/streaming-cold-memo-cost.public.json)

种子 2101 的闭表第一席配对已在新房从开局重新签收。首份加密回执的前状态哈希与独立解密的开局一致。种子 2102 的闭表第二席在 R30 遇到阿拉纳克友军支付，原始开局、R30 头和 30 条采样观测哈希均从外盘读回核对。[原种子重赛签收](../../../build/ppo-v31/roster-families-01/closed-2101-return-to-campaign.public.json) · [闭表 R30 原始证据](../../../build/ppo-v31/roster-families-01/closed-highlord-r30-storage.public.json)

### 冷回放与闭表额外奔跑

收尾时，采集器从开局用原生规则重放签收，同时核对策略所选动作、行动席及参数，并生成玩家视角训练轨迹。独立冷验随后从开局重新运行。通过采集入口验证的闭表 2 步和公开 4 步分别核对了每席 3 和 5 个盘面。公开局的部署、位移能力均重现原签收的模型参数。历史 22 步工程终局使用其冻结的 1.6.0 空间裁判，22 次原生转移重现原 0 比 0 结果以及采样、原始轨迹和训练轨迹的哈希。当前 48 场赛程按独立冷验通过的双满编自然终局计分。 [副本与独立冷验](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/collection-replay-6zatvpbg/verification.public.json)

公开换边房从签名开局重放至第 34 步，双方分别有 19 和 15 次决策，逐次复算的席位输入、冻结策略抽样及末状态均相符。闭表房第 30 步完成友军支付后，规则给出 4 英寸额外奔跑和 7 种合法候选。改变未披露的对手预备模型后，行动方菜单、概率及价值相同，预备队拥有者的可见输入发生变化。该配对已登记重赛。[34 步冷回放](../../../build/ppo-v31/roster-families-01/external-live-prefix-cold.public.json) · [闭表额外奔跑](../../../build/ppo-v31/roster-families-01/closed-highlord-run-r30.public.json)

旧工程房的 22 步自然终局在逐步冷回放和直接从原始房间重编译两条路径上通过。重编译恢复同一条原始训练轨迹哈希，覆盖两个席位。双 2000 探索赛程单独计数。[冷回放对照](../../../build/ppo-v31/roster-families-01/streaming-terminal-cold-regression.public.json) · [轨迹重编译](../../../build/ppo-v31/roster-families-01/streaming-compiler-terminal-regression.public.json)

### 灵能转移的整队落点

公开房第 60 步原本只剩跳过。逐一重建当时的 24 个落点，15 个队形碰到西侧地形，另外 9 个碰到阿拉纳克。对这类缺失放置选项的局面，候选生成器围绕灵能标记试探不同的模型间角度、半径和朝向。原房额外生成的第 12 组位置通过了四个模型的完整原生几何检查。棋盘状态和原效果绑定均已核对。是否计入赛程仍要由正式房从开局打到终局并整局冷验。[第 60 步的碰撞与落点](../../../build/ppo-v31/roster-families-01/adept-r60-formation-geometry.public.json)

### 伤亡选择的席位可见性

公开与闭表两间第 49 步的原房都在自动命中造成伤亡后要求防守者从六个己方模型中选一个。裁判提交仍带原生选择哈希。玩家输入按原生目录查回所选模型，再核对防守席、目标单位、所属模型和移除数量。需要按顺序移除时，实体网络也保留顺序。防守方这些候选按己方选择内容排序，以便同一随机抽样不受隐藏棋盘改变裁判哈希的影响。

复验入口为 `scripts/verify-starcraft-ppo-casualty-visibility.mjs`，输入原房间目录及报告路径。它在未更改的原始头状态签收选择并重放；如遇伤亡前反应，沿原生允许的放弃反应分支验证最终实际移除的模型。闭表对照单独变更一枚隐藏预备模型的朝向，并用规则函数重算这份假设局面的伤亡校验值。分别重建双方投影、行动席菜单和两种网络的输出。传入 `--queue-retry` 后，全部断言通过才登记原配对重赛。额外补写的候选诊断标明来源为原失败记录、诊断发生在失败之后。原失败文件和原对局日志继续保留。

### Ravager 深潜标记

闭表房第 44 步复用了原生标记落点和支付采样，给 Ravager 找到两个经过真实规则检验的不同坐标。选定其中一个坐标，在原房预演、确认、签收并独立重放这一步。支付牌耗竭，32 毫米标记出现在所选坐标，两席均可见。原配对已重新进入可调度队列。[原房深潜验证](../../../build/ppo-v31/roster-families-01/closed-deep-tunnel-r44.public.json)

### 原房存储损坏与冻结配对重赛

五间旧房分别在数据库头修订 43、93、34、37、39 遇到可重复的 SQLite 读取故障。复验逐房读取同一个出错的日志位置，核对冻结军表、席位、抽样种子、基线权重、首条玩家样本和最后进度。三间在恢复入口失败，错误记录的本次决策数为零，原房实际已有进度。每个配对可以在新房从开局重赛；原房和已有样本保存在原位置，重新验证时可重复读取。健康的原始日志行在负例中无法生成重赛凭据。[五间房及原始证据](../../../build/ppo-v31/roster-families-01/storage-restarts-readback.public.json)

复验脚本为 `scripts/verify-starcraft-ppo-storage-restart.mjs`，参数依次为原房目录、私有日志序号或 `public-tail`、可选的 `--queue-retry`。独立存储标记由更新后的调度器读取。旧调度器继续完成它已在运行的两个工位。

公开军表 R49 的防守方有六种己方模型选择。原房签收选择后，第二席、第一席依次放弃反应，到第 52 步核对了实际移除的模型；三步都从各自的前状态独立重放。只知阵营 R49 已重放选择并完成隐藏预备模型对照，反应结算仍待原房复验。[公开军表的三步分支](../../../build/ppo-v31/roster-families-01/locked-casualty-r49.public.json)

### 回放读盘、伤亡反应与重赛

公开 R60 的跳过、放置两条分支已从同一原房分别签收并重放，逐一核对四个模型坐标。只知阵营 R49 的防守方伤亡选择、双方放弃反应及实际模型移除已通过，改变隐藏预备模型后四个固定种子的决策仍相同。公开 R92 的友军支付、4 英寸额外奔跑与实际后继也已重放。三个冻结配对均登记重赛。闭表 R36 原数据库的头、开局及两个检查点读错，36 条原始采样仍可读；独立诊断将逐步对照原始签收和保存的状态哈希。[灵能转移](../../../build/ppo-v31/roster-families-01/open-adept-r60.public.json) · [闭表伤亡](../../../build/ppo-v31/roster-families-01/closed-casualty-r49.public.json) · [公开额外奔跑](../../../build/ppo-v31/roster-families-01/locked-highlord-r92.public.json)

运行中的只知阵营房在第 50 次采样时报告 SQLite 损坏，公开进度停在 R49。R37 一致性快照之后有 11 份原始签收能连续对到 R48，第 49 份的私有日志行 200 读错。原表、原种子已登记从开局重赛。外盘为 USB ExFAT，当时仍有约 674 GB 空间。新开的赛程房默认直接在外盘写现有压缩快照格式；开局、聚合和检查点可压缩，签收格式沿用原样。此改动减小写入量，介质故障原因仍未确定。[损坏位置和可读签收](../../../build/ppo-v31/roster-families-01/faction-pool-storage-r49-tail.public.json)

公开 R65 的真实快照有 261 行私有日志，含 65 份签收；R64 检查点密文约 18 MB。私有 SQLite 回放现在在同一读事务内复用已验证的日志前缀和检查点，只解密新增部分；其他连接提交后重读。三个重复读取的中位数由 4137 毫秒降至 0.1 毫秒，对照的完整开局、检查点、261 行内容和签收链头一致。这是固定状态的读盘时间。实际 R61 全步 374.5 秒，其中 236.8 秒生成空间动作，202 次参数尝试得到 101 个候选。[原房读盘对照](../../../build/ppo-v31/roster-families-01/replay-store-r65-comparison.public.json) · [实际 R61](../../../build/ppo-v31/roster-families-01/round-two-spatial-r61.public.json)

整局独立验证新增原房私有日志、回放导出和训练轨迹位置的逐条核对。旧 22 步终局的原始签收逐项相同。标准工程房 8 步原始轨迹达 57.7 MiB，公开规则资料占可见快照的大头。轨迹编译现在直接记录每步的奖励事实；终局价值仍取重放结果。长局的完整文件读写和内存上限还需验证。[22 行签收核对](../../../build/ppo-v31/roster-families-01/original-ledger-22-receipts.public.json) · [按字段测量](../../../build/ppo-v31/roster-families-01/trajectory-size-by-field.public.json)

编译器在一条双 2000 非终局动作和一局 22 步工程自然终局上重新编译，两个原始轨迹哈希均与旧版本逐字相同。[原轨迹哈希对照](../../../build/ppo-v31/roster-families-01/replayed-reward-facts-regression.public.json)

闭表 R36 的首次独立重建对上前 14 步状态，其中 12 步直接重放原签收，2 步重算。第 15 步有原始回执，但前序已有重算签名，整链验证正确拒绝了直接拼接。后续诊断沿重算链应用保存的玩家提案，分别记录原始连续签收、重算次数和已断开的回执，逐步核对原局面哈希。

旧 22 步工程终局已在独立进程完成整局冷验，22 份回执均与房间私有签收相同。原始玩家轨迹的采集、冷验和训练读取现已按步处理标准 JSON。编译时分别比对各席看见的字段，只有 JSON 内容完全一致的对象才共用内存。标准开局第 1 步经旧文件读取、新格式写入和再次验证，轨迹哈希相同，改动末步价值后验证失败。8 步标准样本、22 步工程终局、新编译器的原房重算及超过单字符串上限的读写测试已排入串行验证。[原始签收整局冷验](../../../build/ppo-v31/roster-families-01/original-ledger-engineering-terminal.public.json) · [单步真实往返](../../../build/ppo-v31/roster-families-01/trajectory-record-wrMlH1/verification.public.json) · [分块边界与写入失败验证](../../../build/ppo-v31/roster-families-01/trajectory-framing-rpIqdk/verification.public.json)

两工位运行期间，用同一 Node SQLite 驱动在线备份了公开房第 94 步和闭表房第 28 步。副本通过 quick_check，分别解密 377 和 113 条私有日志，并由开局逐次对上 94 和 28 条采样的状态、行动席、菜单哈希及最终房间头。公开房 69 条、闭表房 21 条的原始提案与签收的规范化哈希直接相同，完整动作复算仍由整局冷验负责。公开房第 30–93 步的签收间隔中位数为 140 秒，闭表房第 1–26 步为 90 秒。公开窗口中空间菜单、回放和应用动作分别占墙钟时间的 21.7%、21.7% 和 21.2%。目前已安排在原局面复算 R61 的 101 个候选和动作概率，并采集 CPU 栈以定位大菜单耗时。[公开房备份](../../../build/ppo-v31/roster-families-01/signed-prefix-yzPZ6b/verification.public.json) · [闭表房备份](../../../build/ppo-v31/roster-families-01/signed-prefix-wKm74I/verification.public.json) · [双局窗口](../../../build/ppo-v31/roster-families-01/dual-step-windows-r94-r28.public.json)

公开房在采样第 98 手时报告 SQLite 损坏，裁判最后签收第 97 步。原库读取最新聚合、开局和第 98 条公开日志均返回 SQLite 11，quick_check 还报告空闲页计数损坏。第 94 步在线副本保留了完整房间，其后的 12 条原始加密私有日志、3 份裁判回执、第 96 步检查点和 4 条采样已另外保存。3 份回执的前后状态与日志哈希连续接至原房第 97 步，第 98 次采样尚未签收。裁判独立重放和待选动作复算已进入验证队列。空位由另一个冻结配对接手。[原始尾段](../../../build/ppo-v31/roster-families-01/original-tail-YzUb4p/verification.public.json)

### Lenovo 外盘 APFS 双局续跑（2026-12-02）

本机暂存共 61 个文件、247,829,380 字节，已逐文件比对 SHA-256 后迁到 Lenovo 的 APFS 映像。原暂存路径链接到外盘，外盘另存压缩归档。赛程仍可能改写的文件也已迁移，共 86 个文件、345,916,718 字节。22 个已标记失败的旧房原样保留在原外盘目录，历史查询经链接读取。旧公开 R97 库直接读取到 150,994,944 字节处返回 EINVAL，原库及此前独立提取的可读记录均已保留。[暂存迁移](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/local-spool-migrated.public.json) · [赛程切换](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/campaign-cutover.public.json)

两局沿用原房间、军表、策略和种子 2101。公开军表局从第 10 步接到第 15 步，只知阵营局从第 6 步接到第 13 步。已核对迁移前后的原始采样前缀、两条待签收动作，以及其后 5 和 7 份连续签收。两个进程打开的数据库及 WAL 均位于该 APFS 卷。独立存储实验通过了 128 次事务、8 次重开、进程中断恢复及备份读回。整局自然终局和正式准入仍待完成。[双局签收链](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/live-handoff.public.json) · [恢复实验](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/apfs-wal-recovery.public.json)

映像文件为 Lenovo 上的 StarCraft-PPO.sparsebundle。重连时使用 hdiutil attach -nomount，按 UUID 95212AB5-D0E9-4864-A8C1-5CC3B85EE3D4 找到当前 APFS 卷，再用 diskutil mount -mountPoint 挂到项目内 build/starcraft-ppo-external-apfs。启动前核对卷身份文件、赛程 games 的实际目录及设备号。映像逻辑上限为 32 GiB，长赛程需持续查看卷内可用容量。[映像和挂载入口](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/external-apfs-volume.public.json)

旧公开房第 94 至 97 步的 3 份原始签收、旧闭表房第 28 至 36 步的 8 份原始签收均已通过裁判复演。两处未签收采样的候选菜单、行动席输入、策略概率及价值也与原样本一致。[公开房](../../../build/ppo-v31/roster-families-01/original-tail-YzUb4p/native-replay.public.json) · [只知阵营房](../../../build/ppo-v31/roster-families-01/original-tail-VzVru4/native-replay.public.json)

### 两个存储故障配对重赛与外盘步耗时（2026-12-02）

公开 R97 的原库公开尾行返回 SQLite 扩展错误 266。闭表 R36 的原库第 145 行能读，第 147 行返回 SQLite 11。闭表原日志只保留了裁判封装的 ERR_SQLITE_ERROR。重赛入口现可识别这种原始记录，仍须对指定的原库位置复现存储错误；以正常行作为诊断时重赛登记会被拒绝。两个配对都已按原军表和原种子登记从开局重赛，继承样本数为零。通用错误使用新版标记，当前两工位继续运行，原调度进程退出后由新版接手。新版读取器核对 48 个配对，43 个可从开局打、4 个有可续房间、1 个待验阿拉纳克能力。[两份原库证据和赛程读回](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/storage-restarts-and-remaining.public.json)

排除切换后包含双席连接的第一步，公开局第 12–25 步的签收间隔中位数为 88.5 秒，只知阵营局第 8–22 步为 76.6 秒。空间候选约占总墙钟时间的 28% 和 29%，应用动作加回放各约占 43% 和 41%。[外盘两个实局的逐步计时](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/dual-step-windows.public.json)

标准工程房 8 步和旧工程终局 22 步的原始轨迹均已写出再读回，原始哈希、席位及顺序一致。用原生房间重新编译的标准 1 步和工程 22 步轨迹逐步匹配原件。将同一条真实记录重复 74 次，547,625,875 字节的压力文件也通过分段读写与哈希复核；完整双满点对局仍按自然终局和冷验单独计数。[五份轨迹验证结果](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/trajectory-storage-checks.public.json)

闭表第 36 步的阿拉纳克支付诊断会在逐步重建完成后写入独立的原生签名检查点，并从落盘检查点读取局面，再核验支付与奔跑分支。可用 --reuse-diagnostic-checkpoint 从该点继续分支检查。复用检查点的报告只证明该局面的分支，原始签收与重算数量仅由实际重建过程给出。当前赛程放行仍取决于原局面的能力验证结果。

公开局第 61 手的 101 个候选已从原房间重建，候选顺序、全部参数、覆盖记录、行动席输入及选中动作概率一致。此次单独生成菜单用时 161.9 秒，进程 CPU 用时 63.8 秒。其中普通移动尝试 82 次，能力位移 24 次，部署 60 次，战场设施能力 36 次。能力位移合计 50.7 秒，普通移动 43.3 秒。CPU 采样中执行次数最多的单个叶帧是 structuredClone（2,093 / 17,032），还可见规范化、哈希和路径计算。采样未保留上层调用栈，各复制调用的具体占比待对照核实。[真实局面 CPU 剖析](../../../build/ppo-v31/roster-families-01/locked-r61-spatial-cpu.public.json)

### 外盘读取定位与原房间连续签收

公开旧库头部声明 46,675 个 4 KiB 页，与文件标称大小一致。绕过 SQLite 做只读 pread，在字节偏移 151,515,136 可读一页，紧邻的 151,519,232 处返回系统 EINVAL；每 MiB 一页的后续抽样至文件尾均读失败。SQLite 的扩展码 266 为 SQLITE_IOERR_READ，专指短读的代号为 522。只知阵营旧库的抽样文件页可读，但 SQL 读取第 147 条日志报 SQLITE_CORRUPT。设备经 USB 以 exFAT 挂载，SMART 状态不可用，根因尚未定位到介质或文件系统。[原库只读页抽样](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/original-file-read-map.public.json)

迁移后两局各做了一次原生 SQLite 在线备份。在副本中分别认证了 161 和 159 行私有日志，40 和 38 条完整原始采样从开局连续接至相应房间头。两局共 1,424 个候选的参数与保存的键一致。独立冷验现逐个比对原生重建候选的具体提案；将未被选中的一个模型落点横移千分之一英寸且保留原键，在两个房间样本上均被拒绝。[公开局副本](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/signed-prefix-OnNTsZ/verification.public.json) · [只知阵营局副本](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/signed-prefix-y9q6X9/verification.public.json) · [备选落点对照](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/recorded-menu-controls.public.json)

内存推进基准使用同一冻结策略的决策端口、当前行动席投影及原生预演、确认、应用与签收。它在只读副本的签名检查点恢复随机流，独立选择动作，再逐步对照原件；另计整段裁判回放的耗时。公开局第 33–40 手和闭表局第 33–38 手已排入串行对照，结果单独记录。

闭表阿拉纳克第 36 手已从 12 条连续原签收加 24 次重算复原，全部 36 个状态哈希相符。这个局面的两种支付都产生 4 英寸奔跑，未造成伤亡。一次支付后另核对六个原生选项，并改变对方隐藏预备队，行动席的输入、候选、概率及价值相同。调度器保留故障原房，从开局重排，继承样本为零。重新读取 48 个配对，44 个可从开局打，4 个可续，待隔离诊断为零，有效完赛仍为零。[原局面复验](../../../build/ppo-v31/roster-families-01/closed-highlord-r36.public.json) · [全赛程读回](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/post-highlord-runnable.public.json)

### 同动作内存推进与位移试摆

独立决策端口从原房认证快照重新抽样，原生裁判预演、确认并应用动作。公开局第 33–40 手、只知阵营局第 33–38 手合计 14 手的全菜单、席位输入、所选动作、事件哈希和后继状态均与原件一致。另行从起点重放整段新签收，关闭前缀复用。平均墙钟时间如下。[逐手对照及计时](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/native-memory-comparison.public.json)

| 信息条件 | 手数 | 原房签收间隔 | 内存推进 | 内存推进含整段回放摊销 |
|---|---:|---:|---:|---:|
| 公开军表 | 8 | 157.8 秒 | 113.5 秒 | 139.3 秒 |
| 只知阵营 | 6 | 133.0 秒 | 86.7 秒 | 114.4 秒 |

公开局对照采用原几何实现。只知阵营的内存进程启动时已包含新的冻结快照试摆复制。采集和对照运行在不同时间。内存数字未计持久存储、故障恢复或整个终局的独立进程冷验。

在第 61 手公开实局的同一签收起点，正常原生入口复核了 202 次参数尝试、101 个候选及可见观测，生成后的原盘面哈希匹配。试摆只复制行动单位及需要替换的棋盘和单位容器，身份由私有冻结快照登记。单次菜单的 CPU 用时由 63.8 秒变为 37.8 秒，墙钟用时由 161.9 秒变为 111.4 秒。[正常入口实测](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/r61-production-projection.public.json)

### 闭表远程动作与第二轮原房

只知阵营局第 38 手有 68 个候选。原生远程动作在同一私有冻结快照内按席位和禁用项选项复用准备结果，普通输入仍逐次校验。正常入口重建了全部候选、原始参数、选择概率、观测和未变的来源盘面。四次远程参数查询的墙钟合计由 78.9 秒降至 13.5 秒，完整菜单的 CPU 由 51.0 秒降至 24.6 秒，墙钟由 151.5 秒降至 71.6 秒。两个席位和两种禁用项选项逐个对照了普通调用。动态席位选项仅读取一次，下一阶段拒绝旧参数域，原冻结盘面仍能复现。以上只计这一手的菜单。[原始调用](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/closed-r38-native-callers.public.json) · [正常入口与失效对照](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/closed-r38-ranged-production.public.json)

位移试摆的旧版路径问题已用本地原始资料在独立目录复现，随后通过当前几何规则的原生读取、编译、执行、后继状态与独立重开回放五项检查。[位移试摆验收](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/native-relocation-check-qvns81jc/result.json)

第二轮在线备份覆盖公开 89 手、只知阵营 95 手，两个备份均已独立读回。184 次决策中，107 手有多个候选，77 手只有一项。北京时间 17:03 两间原房分别签收到第 92 手、第 100 手，双方所见均为 0 比 0。该时点尚无有效自然完赛。[两份备份与候选数](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/round-two-prefix-choice-counts.public.json) · [原房读回](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/original-room-status-1700.public.json)

### 只知阵营原局第 107 步的精准射击

斯图科夫受感染陆战队员掷出 20 枚命中骰，其中 8 枚可选，最多转换 2 枚。原通用枚举器在可选项超过 6 个时丢掉整个选择，房间停在射击方做决定之前。修正后，原生规则接受了放弃的 1 种、转换 1 枚的 8 种和转换 2 枚的 28 种。三种数量各取一条分支，执行后都独立回放到对手可以反应的窗口。

射击方可以看见已掷出的点数、各骰阈值和可转换位置。另一席没有代选权限。改变对方一枚未公开预备模型的朝向后，它的所有者观测随之改变，射击方可选动作顺序、两种策略的概率与价值保持一致。此次对照的范围是这一处未公开状态。[第 107 步验证记录](../../../build/ppo-v31/roster-families-01/closed-ranged-precision-r107.public.json)

该场原种子已排回队列，将从部署重新开始，旧房的 107 步保留作诊断。腾出的名额已经开始另一场只知阵营对局。17:42 核查 48 个冻结配对，44 个待开局、4 个有可续房间、0 个待故障处理、0 个有效完赛。可续房间数包含等待工位的房间，同时实跑上限为两局。[重排后的赛程](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/post-precision-runnable.public.json)

### 同一射击盘面的重复校验

冻结查询中重复读取第 107 步的已验证射击状态，12 次测量平均每次耗用 0.49 秒 CPU。原生入口现在仅对自己递归冻结的盘面记住已通过的校验。首次读取仍做完整校验，改变行动席的新快照和随后修改的普通对象都被拒绝。

原生菜单生成用时由 33.4 降到 1.8 CPU 秒，墙钟由 108.9 降到 5.4 秒。两次运行的 37 个原生动作、参数、发生顺序、两个网络的观测与输出，以及原盘面和回执哈希逐项相符。用时只覆盖这次精准射击的候选生成。[优化前](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/precision-r107-baseline.public.json) · [优化后](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/precision-r107-checked.public.json)

两份测量文件在外盘诊断目录的最后一次改名返回 ENOENT。临时文件均完整可读，分别独占写入新目标并重新读回逐字节核对。该目录内的小文件测试也复现 ENOENT，以及跨目录改名时的 EILSEQ。独立新目录内的测试通过。以上错误来自诊断报告的文件操作。随后分别在线备份两间房。公开原局第 126 步与只知阵营新局第 30 步均通过 SQLite 完整性快检和独立读取，逐手核对 126 / 30 条样本与签收状态链。[公开局备份](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/signed-prefix-ooM3oA/verification.public.json) · [只知阵营新局备份](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/signed-prefix-1XalvV/verification.public.json)。[同目录对照](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/rename-recheck-DkM2wi/result.json) · [跨目录对照](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/cross-dir-publication-s4q1aC/result.json)

### 公开原局第三轮部署与第 125 步耗时

18:29，公开军表原局在第三轮第 128 步停止。第 129 步轮到攻城坦克部署。原菜单尝试了 36 组坐标，24 组通行宽度不足，8 组底座重叠，4 组进场点无效。换边的另一间公开房已经从开局补位。两间原房均以动作适配故障结束，有效完赛仍为 0/48。[原局卡点](../../../build/ppo-v31/roster-families-01/games/d09f6ab8cbf397d5ce93170a2ce3a122696056d2e1868a9dbf9c82ec8aca0b2f/ppo-v31-80a3d16b-64ba-40e8-ab95-441ddf6519f0/candidate-gap-r128.public.json)

攻城坦克本局使用直径 5.906 英寸的圆底，部署速度为 7 英寸。在签收盘面上，原生空间规则分别接受了顶边 1 个和右边 2 个贴边落点。诊断沿底座中心可进入的区间，以四分之一英寸间距检查最短垂直进场，并另试边界和中点。三个落点单独通过空间规则。完整产品规则逐一要求同时指定碰到的标记移到哪里。直接提交落点的 210 个样本均被拒绝，其中 3 个要求配套的标记位移。[完整规则对照](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/locked-r128-entry-nwyxnby4/wrapped-entry.public.json)[原生路径与落点](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/locked-r128-entry-nwyxnby4/straight-entry.public.json)

该局第 125 步共耗时 478 秒，其中生成候选耗时 305 秒。用当前实现从同一签收状态重建，81 个候选及其顺序、观测和原策略输出相符。菜单用时 247.8 秒，其中 12 次灵能转移标记查询合计 108.8 秒，主要在重复计算盘面哈希。[同一手的原生重建](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/r124-action-menu-_4op__91/current.public.json)

### 坦克与菌毯标记的联合部署验收

完整产品查询在三个坦克落点各接受两种菌毯标记落位，共六种组合。行动方从可见桌面标记中选择，已有原生位移查询按提交顺序结算。在第 128 步的训练菜单中，两条桌边各保留一个坦克落点，每个落点各有两种标记选择。这四个选择全部由正常入口执行和独立回放，双方看到的坦克和标记坐标均与提交坐标一致。删除位移、指定无效桌边或加入未公开标记的反例均被拒绝。该手全部 30 个参数动作域均有原生可执行选项。[六个完整产品选项](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/locked-r128-entry-nwyxnby4/token-entries.public.json) · [四个实局分支回放](../../../build/ppo-v31/roster-families-01/locked-round-base-r128.public.json)

公开原配对已保留故障记录并按原种子从开局重排。19:37 核查 48 项冻结赛程，44 项待开、4 项已有可续房间、0 项仍隔离、0 项有效完赛。此时两个补位对局分别为公开局第 30 步第一轮突击阶段、只知阵营局第 62 步第二轮移动阶段，两席所见比分均为 0 比 0。[重排后的独立核查](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/post-round-base-runnable.public.json)

### 第 125 步的动作生成与终局比分复核

在同一个公开房历史盘面重建第 125 步。灵能转移的 12 次标记查询共用同一份已冻结盘面的哈希，用时从 108.8 秒降至 5.7 秒。整个候选菜单的墙钟用时从 247.8 秒降至 163.5 秒，CPU 用时从 71.2 秒降至 48.7 秒。19 个动作域、81 个候选及顺序、按席编码的观测、所选动作的对数概率和价值估计均通过原始记录复核。普通可变盘面会重新计算哈希。这次测量中移动查询仍占 85.3 秒，两间在跑的房间沿用其启动时载入的版本。[原始测量](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/r124-action-menu-_4op__91/current.public.json) · [改动后测量](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/r124-action-menu-_4op__91/frozen-hash.public.json)

整局独立回放现在还会把终局胜者、结束原因和双方的具体得分与两席可见盘面、采样记录、赛程记录及源轨迹逐项核对。用已独立回放的 22 步工程平局验证，两席都看到 0 比 0。分别把三份记录中的比分改成 1 比 1，平局奖励仍为零，三次均被拒绝。篡改胜者或结束原因也被拒绝。本次对照未产生冻结赛程完赛。[终局核对与反例](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/terminal-score-M0rhO6/verification.public.json)

### 只知阵营第 67 步的变形与公开局第 37 步的存储故障

第 67 步使用「茧」变形时，原来的 48 个位置有 27 个重叠、21 个出界。按三个母体各自的接触环扫描原盘面，桌边、可见圆底模型和矩形地形排除了第一和第三个母体的全部整数坐标。第二个母体有 1,004 个坐标通过这三项必要条件。现在原采样用尽时，收集器围绕可选母体逐次细分方向，由完整规则核准最终坐标。[接触环分析](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/morph-r67-vPNSJo/contact-annulus.public.json)

原生规则接受了 (11.641, 31.671) 与 (11.426, 31.542) 英寸两个位置。两条分支分别从同一签收状态执行并独立回放。第二枚母体模型被移除，原队从三枚变为两枚，双方都看到新破坏者在所选位置。基线网络和候选网络都能选择这两个位置。改变对手隐藏预备模型的朝向后，补采样给出的所有位置与支付选择均相同。原房故障保留，配对按原种子从开局重排。[两条签收与回放](../../../build/ppo-v31/roster-families-01/closed-crowded-morph-r67.public.json)

公开房另在恢复时读到损坏的 SQLite 私有日志，第 133 条记录返回错误 11。权威库头为第 37 步、149 条私有记录，最后发布的进度文件为第 35 步。原文件在 APFS 映像上，数据库快检也报告三个未使用页，两次只读文件哈希相同。底层损坏原因待查。此配对已按原种子从头排队，继承样本为零。[数据库读回](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/public-r37-storage-HdVE7q/verification.public.json) · [重排记录](../../../build/ppo-v31/roster-families-01/storage-restart-ppo-v31-33673c82-d11c-4199-9830-c7baffd1a682.public.json)

20:49 复核 48 项冻结赛程，44 项待开、4 项已有可续房间、0 项隔离、0 项有效完赛。外盘两间活动房分别取得独立 SQLite 快照，公开房前 5 步、只知阵营房前 44 步的样本与签收链均已逐一核对，两个快照的 SQLite 快检均通过。[公开房快照](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/signed-prefix-BZMdRW/verification.public.json) · [只知阵营房快照](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/signed-prefix-DXxsDV/verification.public.json)

场景准入读取器现在按已登记的赛程迁移记录定位外盘对局，同时使用原项目相对路径复核请求。已核实真实迁移任务及原目录下的工程集合，并检查了同一卷的另一路径、未批准请求和旧工程终局。此次没有签发批准。[外盘准入路径核对](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/registered-scope-C7QKzp/verification.public.json)

上述两个快照中的房间数据库与原始采样另存到 Lenovo 的外层文件系统，逐文件校验 SHA-256 并从副本重新打开 SQLite。两份副本的快检、步号和私有日志条数均相符。它们与 APFS 映像位于同一块物理盘。[映像外副本](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/verified-prefix-mirror-Y4MurK/verification.public.json)

### 第 61 步移动的耗时

只知阵营原房第 61 步从读盘到签收约 666 秒，其中 514 秒用于生成候选，策略网络约 3 秒。从同一签收盘面单独重建菜单，优化前用了 125.8 CPU 秒，优化后为 74.2 CPU 秒，降低 41%。两次墙钟分别为 465.3 和 76.8 秒，同机负载也有变化。对局签收的 58 个候选、完整原生参数与顺序、席位观测、所选动作对数概率和值估计均通过。召唤与变形的候选查询现在复用其私有冻结盘面中的只读数据，投放的新单位和变动的编制保留独立副本。原图的 1,804 块矩形地形边界与哈希均通过逐块核对。[同盘面对照](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/signed-prefix-YDjHI3/terrain-lifecycle-comparison.public.json) · [地形与可变坐标反例](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/signed-prefix-YDjHI3/terrain-footprint-control.public.json)

后台双局的实际签收间隔另行统计。公开补位局第 6–15 步的中位数为 40.0 秒，10 步都在一分钟内。只知阵营补位局第 41–50 步的中位数为 71.1 秒，10 步中有 3 步在一分钟内。两段覆盖的局面不同。[逐步耗时](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/volume/runtime-qoivBG/live-intervals-OQsppF/verification.public.json)

把停止写入的公开第 37 步数据库复制到映像外，两个文件 SHA-256 完全相同。分别打开 APFS 原件和 exFAT 副本，均在私有日志第 133 条返回 SQLite 11，快检报告的三个页号也相同。损坏已存在于保存的文件内容中，首次出现错误的时间与底层组件尚待定位。作为对照，两份健康快照的映像外副本均可用原生存储读取器打开，21 和 177 条私有记录均可读，分别核对 5 和 44 步的原始观测、状态链及最终房头。[损坏库跨文件系统复现](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/public-r37-replica-RdQ0sC/verification.public.json) · [健康副本原生读回](../../../build/ppo-v31/roster-families-01/apfs-storage-QAh4gtxF/verified-prefix-mirror-Y4MurK/native-readback.public.json)

## 本机签收与逐步外盘备份（12 月 2 日）

主机 21:49 重启。重新挂载原映像后，macOS 的只读卷检查报告目录记录哈希异常及 APFS 目录树损坏。另一份新建外盘映像里，也有已核对的文件第二次读取返回 EINVAL。现有证据不能区分盘体、连接、驱动或断电时序。公开旧房的原始数据库、跨文件系统副本和之前的故障登记均已保存。

公开故障局的进度文件停在第 35 步，数据库已提交到第 37 步。149 条私有日志里，序号 133 的记录无法读取。已从同一事务的幂等应答取回第 33 步原始签名，并逐项比对房间聚合、已封存的预演、确认、租约及公开回执。在新库重建这一条日志后，数据库完整性和外键检查通过。从部署逐步用原生规则重放 37 步，37 次策略抽样、原盘面和最后回执哈希均相符。该结果只用于恢复历史局面。[本机恢复记录](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/recovered-r37.public.json>)

现按用户确认，本机同一工作区持有运行库。冻结赛程的逻辑路径、房间身份、配对与种子继续沿用。切换时核对了 147 个常规文件及 277 个历史归档链接。两局重启时分别有 42 和 75 步已签收。第二局另有一条未经执行的采样，续跑器会先重建原观测和原抽样，再处理这一步。[存储切换记录](../../../build/ppo-v31/roster-families-01/local-storage-bk0_ol4d/campaign-cutover.public.json)

外盘备份由独立进程执行。本地 SQLite 提交是备份队列的依据。备份进程在本机取一致性快照，将每次提交对应的采样与公开回执逐条核对，再把数据库、采样和恢复房间所需的元数据打包写入外盘。若外盘暂时落后，下一份快照覆盖从部署到最新提交的全部步骤。每份备份写完后重新打开外盘文件核对 SHA-256，才同时在本机和外盘登记回执。发生错误时保留本机原件并重试。公开军表房的 42 步与只知阵营房的 75 步均已从外盘归档恢复到新目录，并复核完整性、采样数量与原回执链末端。[42 步恢复](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/restored-room-3jgr55kl/verification.public.json>) · [75 步恢复](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/restored-room-3f6vg3p7/verification.public.json>)

备份工具为 `scripts/mirror-starcraft-ppo-committed-rooms.py`。用 `python3 scripts/restore-starcraft-ppo-room-archive.py <外盘 .verified.json 回执> <外盘归档目录> <本机恢复父目录>` 可恢复到新目录。此前单条私有接受日志损坏时，使用 `scripts/recover-starcraft-ppo-signed-transition.mjs` 在副本验证原始回执和冷重放。恢复和备份均沿用完整自然对局的训练准入条件。

### 完赛文件的外盘恢复

采集结束后，独立冷验还会写出双方可见输入的复核结果、移动关系和准入报告。使用异步外盘备份的赛程会启动一个低优先级归档进程。它等冷验发布完成标志，再将采集索引、行为策略、场景来源、原始与学习轨迹、回放、决策证据及准入文件复制到外盘，并附上同一步的原生数据库和全部已签收样本。每个文件写完都绕过缓存重新读取、核对长度和 SHA-256。本机原房继续使用自己的 SQLite。

外盘回执位于 `<逐步归档根>/completed-collections/<房间>/<批次>/archive.verified.json`。从该回执恢复到新目录可执行以下命令。

```sh
python3 scripts/mirror-starcraft-ppo-completed-collections.py restore \
  --receipt "$collection_receipt" --destination "$completed_archives" --output "$restore_parent"
```

其中 `completed_archives` 为外盘上的 `completed-collections` 目录，`restore_parent` 为已存在的恢复父目录。输出给出 `restoredJob` 和 `replayCollection`。前者保留原采集索引及其已冻结的逻辑路径。将后者传给 `node scripts/verify-starcraft-ppo-collection-v1.mjs`，可在新位置重新运行独立冷验。赛程继续从原局的对局结果、独立冷验和双席检查决定有效场次。

已用闭表原房的两步归档验证恢复。16 个文件共 48,205,694 字节，14 个导出文件恢复后与原件逐字节相符，数据库通过完整性和签收链检查。学习器从恢复目录重新构建数值轨迹，两步原种子抽样及准入结果与原件相同。等长内容篡改、采集哈希错配、冷验未完成和签收回执错配均被拒绝。该两步样本属于工程恢复验证。 [恢复及逐项验证](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/completed-collection-86wkvm8h/verification.public.json)。

以同一真实房间的第 5 与第 42 步冻结副本做外盘中断试验。外盘路径不可用时，已确认备份停在第 5 步，本机样本和数据库仍在。外盘恢复后自动补齐 37 次签收，使用外盘自身的校验回执在空目录还原出全部 42 步并与原房头一致。赛程的后续新房也支持相同的独立备份进程；该模式下原生整局冷验共用一个验证工位。[中断与补传实测](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/mirror-outage-drill-24mpymcc/verification.public.json>)。

公开军表房已在本机从第 42 步继续完成第 43 步。后台备份自动追到该步，只凭外盘包与其外盘校验回执，在本机另一目录还原了全部 43 步，并与正在对局的原房逐项核对该步盘面及回执哈希。[首个续跑新增步的外盘恢复](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/first-live-backup-after-local-cutover.public.json>)

## 从逐步归档重建第一步移动

只读原生存储此前会在打开归档时要求 SQLite 切换到 WAL，已在真实还原件上复现错误 8。只读连接现在按归档原有日志模式读取。对同一份第 42 步归档执行原生读取，数据库 SHA-256 和目录文件清单均相同。写入连接仍使用 WAL，通过了 272 条日志的提交、回滚、篡改检测和检查点切换回归。[还原件原生读取](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/store-modes-RZtJOR/verification.public.json>)

公开军表局从还原件重放第 43 步。行动席从 51 项合法候选中选了 5 英寸奔跑，其中 29 项是移动或奔跑方案。四个模型的最终位置及 15 项单位或任务标记距离与输入预测吻合。两席都能查看对方已公开的军表条目。双方可见得分均为 0 比 0。[公开军表移动](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/cutover-movement-QWu5Vu6X/locked.public.json>)

只知阵营局从第 75 步归档独立重建了第 76 步的完整菜单。69 个候选的顺序、参数、观测和概率全部一致，48 项移动的几何关系也逐项相同。按开局种子还原两席的抽样后，实际选中同一条路线，重启前已采样的原记录逐字节相同。领队可走 8 英寸，选择走 3.999 英寸，原生冷重放验证了其落点和 18 项距离关系。这个局面中两席都看得见对方 7 个场上单位，对手军表条目为 0；各自只能读取本席私有资源行。本次完整候选生成使用 54.6 CPU 秒，低优先级离线核验时墙钟为 106.1 秒。[闭表菜单、抽样与原生落点](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/cutover-movement-QWu5Vu6X/faction_pool.public.json>)

赛程调度器重启时先检查活动采集锁，将已运行对局计入双工位。任一房间释放锁后即可检查该局、安排后继。真实两房由同一调度器接管，原进程和房间身份均保留。独立双锁试验验证一个工位补入新任务时第二间原房仍持有锁，同时进行的调度任务上限为二。[实局接管](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/joined-campaign-handoff.public.json>) · [双工位释放试验](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/scheduler-lease-CZTBtl/verification.public.json>)

北京时间 23:10 从两间原房的认证记录读回，公开军表局第 57 步进入第一轮清理，闭表局第 77 步处于第二轮移动，两局均为 0 比 0，对应备份均已通过外盘读回。[双席分数与原房签收](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/cutover-movement-QWu5Vu6X/two-current-heads.public.json>)。

## 闭表局第 151 步的候选耗时

这一步最后选择了部署。裁判确认的两次动作相隔 541.6 秒，其中 453.3 秒用于生成空间候选。三个移动动作域合计记录 734 次提案，得到 5 个可选走法；四个部署动作域合计 35 次提案，得到 13 个可选落位。加上 1 个有限动作，策略共有 19 个选项。两个移动域分别尝试 412 和 267 次，各得到 1 个更换领队的走法。此处记录的是这一真实盘面的耗时。[签收、动作域及分段计时](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/movement-r150-erqh5_v4/timing.public.json>)

## 第 75 步的移动候选耗时

在只知阵营局的同一份第 75 步快照上，原生裁判共检查 366 次参数提案，拒绝 298 次，最终菜单含 69 个候选。基线 CPU 采样中，19.6% 经过摆位校验的战场几何哈希。普通地面摆位现在复用同一冻结棋盘过滤草地后的结果和已计算的棋盘哈希前缀。每种摆位都重新计算模型部分。带支撑地形的摆位按各自声明过滤，可变棋盘继续走完整计算。

| 同盘面候选生成 | 优化前 | 优化后 |
|---|---:|---:|
| 进程 CPU 时间 | 59.4 秒 | 37.2 秒 |
| 双局运行期间的离线墙钟 | 98.3 秒 | 84.4 秒 |

候选顺序、参数、覆盖记录、观测、动作概率、所选对数概率和价值与原件逐项相符。用原签收动作从第 75 步独立重放到第 76 步，盘面、回执哈希和双席视图均与归档相符。回归也覆盖改变模型坐标、修改浅冻结棋盘内的障碍、带取值器的棋盘和非法数值。两间正在运行的房间继续使用各自启动时加载的实现。此次计时只含生成候选。[同盘面与原生回放对照](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/profile-movement-r75-UAdcaLbH/comparison.public.json>)。

北京时间 23:39，两间原房在第二轮移动阶段分别签收第 77 和第 86 步。双席可见比分均为 0 比 0，外盘备份回执与两房当时的提交一致。48 场中已通过自然终局与整局冷验的场数为 0。[活动房与外盘签收](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/profile-movement-r75-UAdcaLbH/live.public.json>) · [外盘再次读取](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/profile-movement-r75-UAdcaLbH/archive-readback.public.json>)。

## 对局退出时补传最后一次提交

备份进程在对局退出后会重新打开本机数据库，核对最终提交步号与外盘已验证步号。用同房第 75、76 步的已还原归档复现了一次退出时序：写完第 75 步后、发现对局已退出前，本机出现第 76 步。旧实现只归档到 75。修复后外盘归档到 76，再用外盘回执和归档在新目录还原，SQLite 完整性检查及 76 条动作样本与裁判回执都通过。回归入口为 `scripts/verify-starcraft-ppo-mirror-final-commit.py`。[还原与校验](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/mirror-final-commit-lms86umk/verification.public.json>)。

当前两间房的备份进程启动较早，已安排一个后台进程等它们释放各自的备份锁，再按新实现复核最后一次提交。后续新房直接加载新实现。23:48 从本机认证记录读到公开房第 82 步、只知阵营房第 88 步，两间的外盘回执均追平。两局位于第二轮移动阶段，双方可见得分均为 0 比 0。[双房签收](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/mirror-final-commit-lms86umk/live.public.json>) · [备份进程接管记录](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/mirror-final-drain-handoff.public.json>)。

12 月 3 日 00:13，两间原房处于第二轮移动，公开军表局签收 93 步，只知阵营局签收 94 步。双方可见比分均为 0 比 0，外盘均追平。独立冷回放已接入从开局到最后落子后的逐盘面双席核查，公开与闭表短回放及两间原房中盘均已验证。完整有效完赛仍为 0/48。[原房与备份](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/dual-seat-full-replay-2xwufiwi/live.public.json>) · [双席复核范围](player-visibility-v2.zh-CN.md)。
