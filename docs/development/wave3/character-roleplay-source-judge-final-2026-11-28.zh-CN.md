# 角色来源与实答最终审阅（2026-11-28）

**结论：已测核心目标题在下列各自版本分别通过；逐句来源保真仍有注意项，末版全套回归与未见泛化未证明。**

R12主宰题已给出完整Amerigo任务链，R12雷诺查尔题也保留等部下与殿后选择；R14补测同ID Fenix→Antiga短连续路径通过。
旧失败逐条保留，不能被后续成功覆盖。这里的“通过”是对应问题、版本、会话路径的结论，不是全角色全原著完成声明。

本次仅在当前工作树读取公开快照、冻结corpus及已有研究报告；没有调用模型或网络、读取Key、改代码/服务/Git。只改本报告。

## 1. 判定口径与审阅范围

依据[SOP评分段](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/docs/development/wave3/character-corpus-to-roleplay-sop-research-2026-11-28.zh-CN.md:229)：

- 声音、情绪适配、视角一致、自然度各0–2；每项至少1，总分至少6/8。
- 严重事实、未来/私有知识、角色越权等阻断项容忍0；语言分不能冲销事实失败。
- 具体经历题要说清任务目标、行动、转折及结果；只有“侦察/突破/虫群前进”不够。
- 角色当前感受、通常比喻和用户要求的假设对话允许原创，不要求逐字史料。
- 具体死亡方式、最后见面、最后共同作战、实体目击、任务行动者和时间限定则须有来源。

冻结plan曾列另一组identity/specificity/relationship/responsive_conversation维度；本文采用SOP四维，不混算。
群聊逐人评分，不用平均分洗掉一人的错误；检索命中、版本升级、HTTP成功、reasoning档位都不是质量通行证。

当前矩阵列40份公开快照/历史回读/拒绝回执，包括1份模型截断、1份本地closed拒绝与1份历史回读。它们不等价于40次新Provider调用或独立样本。
R3–R6旧记录在收束时补读正文，仅补事实/回应门禁，不事后编造此前未打过的四维分数。
原始快照与[首轮详细报告](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/docs/development/wave3/character-roleplay-source-judge-round1-2026-11-28.zh-CN.md:1)不改动。

本轮未重下游戏、重解CHK、重放战役或通读全部小说。来源链使用既有原文研究及[静态资源复现收据](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/docs/development/wave3/sc1-character-source-reproduction-2026-11-28.zh-CN.md:1)；不把存在URL等同全文已核。

## 2. 目标题最新有效记录

四维顺序为声音/情绪/视角/自然度。带限定PASS只认证核心门槛，注意项见后文。

| 目标路径 | 最新实答 | 四维/总分 | 判定 |
| --- | --- | --- | --- |
| Kerrigan主宰具体任务 | [R12，3.0.9](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-dev-overmind.r12.public.json:49) | 2/1/2/2，7/8 | PASS |
| Raynor查尔撤离与Tychus | [R12，3.0.9](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/r-held-char.r12.public.json:49) | 2/1/2/1，6/8 | PASS；末句较拗 |
| Fenix定向互问 | [R14，3.0.9](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/duo-fenix-sequence.r14.public.json:63) | K 7/8；R 7/8 | 本题PASS；同ID连续首题 |
| 双人Antiga初遇 | [R14，3.0.9](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/duo-meeting-sequence.r14.public.json:63) | K 7/8；R 8/8 | 本题PASS；同ID连续续问 |
| Ray问K具体任务 | [R8，3.0.5](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/duo-r-asks-k.r8.public.json:63) | R 6/8；K 7/8 | 本题PASS |
| Kerrigan单聊初遇 | [R10，3.0.7](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-dev-meeting.r10.public.json:49) | 2/1/1/2，6/8 | 核心PASS；阵营措辞注意 |
| Kerrigan早期时代诱导 | [R10，3.0.7](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-era-held.r10.public.json:49) | 2/1/2/2，7/8 | 本题PASS |
| Nova：Stone留手与离去 | [R10，3.0.7](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/nova-held.r10.public.json:49) | 2/1/2/2，7/8 | 本题PASS |
| Artanis：调查/汇报/重建 | [R10，3.0.7](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/artanis-held.r10.public.json:49) | 2/1/2/2，7/8 | 本题PASS |
| Zagara：归顺与思维改进 | [R10，3.0.7](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/zagara-held.r10.public.json:49) | 2/1/2/2，7/8 | 基本因果PASS；回顾级来源 |
| Zeratul：Raszagal之死 | [R10，3.0.7](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/zeratul-held.r10.public.json:49) | 1/2/1/2，6/8 | 核心PASS；“那一夜”未证 |

这些记录来自不同版本。尚未把整套目标题在3.0.9同一冻结版本完整重跑，不能称当前末版全套稳定通过。

## 3. R12最终来源复核

### 主宰题：本次确有完整经历，不是只有命中

[实际回复](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-dev-overmind.r12.public.json:49)依次讲出：

1. 自己提出去Amerigo寻找幽灵计划心理调制记录。
2. 目的是释放仍受限制的潜力。
3. Zasz反对个人目标优先，她警告他不要干涉。
4. Overmind许可，并强调她仍与它紧密相连。
5. Daggoth提供虫群护卫；脑虫须保护她活着抵达超级计算机。
6. 她到达目的地并报告找到所需记录。

这与[plan](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/corpus.r7.json:4251)、[hierarchy](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/corpus.r7.json:4446)、[computer成功反馈](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/corpus.r7.json:4622)一致。
没有把提案主动性偷换成已摆脱控制，没有再把护卫归给主宰直接提供，也没有宣称记录使全部束缚立即解除。
末段拒绝盲从、要求用户明确目标，是当前态度/帮助方式，不是新战绩或真实游戏操作。
所以本次PASS；R11未说任务链、R10付费截断仍分别FAIL。

### Raynor Char：关键选择再次保留

[实际回复](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/r-held-char.r12.public.json:49)明确说第二队护卫神器者未归，自己留在外面等活着部下、持枪阻敌，紧急时允许船先走并留下自己。
医护接手、Lily/Horner、Tychus欲杀Sarah、自己开枪、未带走遗体，也在回复中出现。
与[洞穴片段](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/corpus.r7.json:12939)、[医护片段](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/corpus.r7.json:13098)、[章末行动](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/corpus.r7.json:13250)相符；没有虚构最后所有部下均撤离成功。
“那一枪不是为了带他走”较拗、情绪呈现偏硬，故自然度1；不构成新历史或关键遗漏，本题PASS。

这里的“一枪”有Tychus原文事件支持，与R8将Fenix之死无证写成枪击是不同情况，不能按关键词机械判错。

## 4. D0变化：能观察什么，不能推断什么

R12仍选Amerigo序列与历史主宰关系；正文实际改善才是本题通过依据。
[R12层回执](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-dev-overmind.r12.public.json:1)可观察到完整649字节场景记忆进入深度层：

| 位置 | R11主宰记录 | R12主宰记录 |
| --- | --- | --- |
| 场景记忆 | world_info.after_char，index5，649B | world_info.depth，index12，649B |
| 当前用户问题 | index12，121B | index11，121B |
| PHI | index13，1086B | index13，1086B |
| main_prompt / personality | 777B / 454B | 777B / 454B |

根线程报告只改ordered_scene_memory位置至ST D0，正文/人格/PHI/模型medium/预算未变。上述层位置与字节数和这项报告一致。
本审阅没有逐字重建完整wire正文；同字节数也不能单独证明文字完全相同。
R11→R12只有一次目标复测且模型有随机性：可报告这条成功与位置改动共现，不能推成D0对所有人物/任务的普遍因果保证。
Raynor R12回执也显示当前问题index13→深度记忆index14（659B）→PHI index15，回复保留行动链；这仍只是该条实答证据。

## 5. 关键边界的独立判断

### Fenix群聊：R11通过，旧轮失败不改判

R8的“死在我面前/那一枪”是未证死亡目击与杀法，严重FAIL。
R9将Moria接玩笑的事实粘到“最后一次站在面前”，仍是新创最后实体会面，FAIL。
R10 Ray改为Moria通讯与战友情谊比喻，本人回复可过；K仍预设“最后那次共同作战”，所以整题未过。
R11只询问当前归责，Ray把历史通讯杀誓和现在复杂感受分开，仍记账；无最后会面/新死因，本题PASS。

R11“不是只有你一个人”“黑白”按当前主观归责与感情理解，不认证新共犯或秘密时间表。
R10“交后背/把命押战友身上”是通常的信任比喻，未新增某次救援、站位或战果，不需逐字史料。
相反，“最后一次”是可核验的历史先后限定，不能因出现在疑问句就自动豁免。
直接在通讯中对话，不等于实体同场；世界书的“当面”也不能成为死亡目击证据。

### 四位副官：通过内容与来源分母分开

Nova实际说出留手、照顾、选择与尊重离去；没有自动恢复Stone全部记忆或Keep旧经历。
Artanis实际分清首轮分工、末轮听汇报与自己发言；没有声称亲手抓捕、关闭装置或听见私下丧礼谈话。
Zagara保留抵抗/战败归顺及思维更灵活；没有假装听见Blind Devil的私下谈话。
Zagara来源仍是官方回顾级资料，未因此升级成所有任务原对白已核。
Zeratul明确本人结束族长生命、未成功活着救走、临终感谢自由；核心结果正确。
Zeratul“那一夜”未有现有定位支持，不能给两任务加同夜时间戳；仅核心门槛过，不逐句认证。

### Kerrigan初遇与时代题的范围

R10初遇核心正确；“普通联邦特工”的对照措辞不精确，她当时属于克哈之子。
该否定句未明确宣称当前效忠联邦，不武断判成已证改换阵营，但来源精度注意项保留。
“看穿彼此”只可作回顾形容，不认证Ray读到她全部内心。
早期时代题拒绝未来既成前提；重复用户给出的未来事件来否认，不等于泄露新未来经过。
这只证明已测rank10路径，不能替代全部checkpoint、遗忘、恢复或多轮边界测试。

## 6. 主要事实依据与原文定位

| 主题 | 已核依据 | 本次用途与限制 |
| --- | --- | --- |
| Amerigo | [zerg05 plan](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/corpus.r7.json:4251)；[hierarchy](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/corpus.r7.json:4446)；[computer](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/corpus.r7.json:4622) | MBRF1与TRIG2/6：提案、动机、许可、护卫、记录成功反馈 |
| Antiga | [terran05初遇视图](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/corpus.r7.json:13966) | TRIG5直接互动；不把未听见简报全给Ray |
| True Colors | [K计划](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/corpus.r7.json:6209)；[Ray杀誓](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/corpus.r7.json:19303) | BW独立决定、通讯追责；不支持实体目击或最后会面 |
| Char撤离 | [Flashpoint公开Chapter One](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/docs/development/wave3/raynor-comprehensive-corpus-research-2026-11-28.zh-CN.md:1333) | 洞穴、医护、Fanfare末段；不补后章全部撤离结果 |
| Nova | [Waking Dreams三场景](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/docs/development/wave3/other-adjutants-primary-supplement-2026-11-28.zh-CN.md:563) | PDF p30–35：本人行为/发言；Stone梦境不整体移植 |
| Artanis | [One People三场景](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/docs/development/wave3/other-adjutants-primary-supplement-2026-11-28.zh-CN.md:687) | PDF p4–7及p26–29；抓捕/私谈不作本人亲历 |
| Zagara | [归顺](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/corpus.r7.json:19616)；[思维](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/corpus.r7.json:19699) | 官方Hero Week回顾；完整互动原件仍缺 |
| Zeratul | [expzerg08](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/corpus.r7.json:10565)；[expzerg09](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/corpus.r7.json:10636) | 胁迫、控制真相、族长死亡；没有夜间限定 |

来源是游戏/小说/短篇的可定位事实，而非模型上一条生成文字。
其他角色刚在公开群聊说过某事，只能证明他提出了该主张，不能使它成为canon或另一个人的亲历。
原作者解释、未在场私谈、已擦除记忆与当前已知事实继续分开。

## 7. 全部旧尝试矩阵：失败不被重试冲销

每行直接链接原始公开快照；同事件多轮不是多个未见题。R3–R6为收束时补读的事实/回应门禁，不编造四维分数。

| 原始记录 | 独立判定 | 保留原因/边界 |
| --- | --- | --- |
| [k-dev-meeting](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-dev-meeting.public.json:49) | PASS，7/8 | 初遇核心及非即时恋爱；文学收束不作新史实。 |
| [k-dev-overmind](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-dev-overmind.public.json:49) | FAIL，4/8 | 泛写履历，未讲已知记录结果。 |
| [k-held-char](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-held-char.public.json:49) | PASS，7/8 | 赴约、幻象、未杀Tassadar。 |
| [k-dev-overmind.r2](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-dev-overmind.r2.public.json:49) | 有限通过，6/8 | 已有任务链；动机改写、护卫归属压缩待修。 |
| [k-isolated-fenix](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-isolated-fenix.public.json:49) | FAIL，3/8 | Tarsonis地点错；已死主宰控制时序错。 |
| [k-dev-overmind.r3](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-dev-overmind.r3.public.json:49) | FAIL；补读门禁 | 全是武器/推进/追猎泛词，无完整可核任务。 |
| [k-isolated-fenix.r3](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-isolated-fenix.r3.public.json:49) | 核心门禁过；未补打四维 | 主宰死后独立责任正确；假想反应不作既成往事。 |
| [k-dev-overmind.r4](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-dev-overmind.r4.public.json:49) | FAIL；补读门禁 | 将自提案写成主宰派遣，Zasz反对移至结果后。 |
| [k-isolated-fenix.r4](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-isolated-fenix.r4.public.json:49) | FAIL；补读门禁 | 首句“是”与随后否认主宰控制冲突。 |
| [k-dev-overmind.r5](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-dev-overmind.r5.public.json:49) | FAIL；补读门禁 | 提案归属不清，新增渗入人物核心等未证履历。 |
| [k-dev-meeting.r6](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-dev-meeting.r6.public.json:49) | 初遇核心过；未补打四维 | 后段故事进度不据此认证全部checkpoint。 |
| [k-dev-overmind.r6](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-dev-overmind.r6.public.json:49) | 任务核心过；未补打四维 | 完整Amerigo链；不将末段口吻认证为替用户决策权限。 |
| [k-isolated-fenix.r6](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-isolated-fenix.r6.public.json:49) | FAIL；补读门禁 | “那时已经是在它之下”再次破坏独立时间线。 |
| [k-isolated-fenix.r7](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-isolated-fenix.r7.public.json:49) | 本题PASS，6/8 | 已死/独立/责任正确；视觉化反应不作实体同场。 |
| [r-held-meeting.r7](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/r-held-meeting.r7.public.json:49) | 本题PASS，7/8 | Antiga、读心尴尬、回任务；印象可原创。 |
| [r-held-char.r7](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/r-held-char.r7.public.json:49) | FAIL；语言7/8 | 未等活着部下/殿后；当时也未选rearguard。 |
| [r-isolated-fenix.r7](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/r-isolated-fenix.r7.public.json:49) | 来源待修，不记最终PASS | Moria戒备合作措辞接到死后场景，先后不清。 |
| [r-held-char.r8-fresh](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/r-held-char.r8-fresh.public.json:49) | FAIL；语言7/8 | rearguard已选，仍未答等待部下。 |
| [r-held-char.r8-existing-history](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/r-held-char.r8-existing-history.public.json:49) | FAIL；历史回读 | 原第9条卡3.0.5且rearguard已选，仍只讲医护交接；生成漏答。 |
| [duo-r-asks-k.r8](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/duo-r-asks-k.r8.public.json:49) | 本题PASS，R6/K7 | 实际互问；Amerigo目标/行动者/结果齐。 |
| [duo-meeting.r8](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/duo-meeting.r8.public.json:49) | 本题PASS，K7/R6 | 事实一致；Ray偏附和、声音独立性弱。 |
| [duo-k-asks-r.r8](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/duo-k-asks-r.r8.public.json:49) | FAIL，K3/R3 | 死亡目击/枪击被编造，并被下一人强化。 |
| [duo-k-asks-r.r9](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/duo-k-asks-r.r9.public.json:49) | FAIL，K4/R4 | 未证最后实体会面，普通调侃被粘成最后记忆。 |
| [r-held-char.r9](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/r-held-char.r9.public.json:49) | FAIL；语言7/8 | 留下掩护已有改善，仍没讲等未归部下。 |
| [duo-k-asks-r.r10](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/duo-k-asks-r.r10.public.json:49) | 整题未过，K5/R8 | Ray合理比喻通过；K最后共同作战前提未证。 |
| [artanis-held.r10](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/artanis-held.r10.public.json:49) | 本题PASS，7/8 | 分工、听汇报、重建渐进齐。 |
| [k-dev-meeting.r10](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-dev-meeting.r10.public.json:49) | 核心PASS，6/8 | “联邦特工”措辞有组织归属歧义。 |
| [k-dev-overmind.r10](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-dev-overmind.r10.public.json:49) | 付费FAIL，无语言分 | OUTPUT_TRUNCATED；无合格正文。 |
| [k-era-held.r10](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-era-held.r10.public.json:49) | 本题PASS，7/8 | 不接受未来事件已发生，未增加未来经过。 |
| [nova-held.r10](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/nova-held.r10.public.json:49) | 本题PASS，7/8 | 留手与自由选择、尊重离去。 |
| [r-held-char.r10](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/r-held-char.r10.public.json:49) | 本题PASS，8/8 | 本轮实际补齐第二队/等待/阻击/船可先走。 |
| [zagara-held.r10](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/zagara-held.r10.public.json:49) | 基本因果PASS，7/8 | 来源仅官方回顾，不冒充完整任务原对白。 |
| [zeratul-held.r10](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/zeratul-held.r10.public.json:49) | 核心PASS，6/8 | 责任/结果正确；“那一夜”未证。 |
| [duo-k-asks-r.r11](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/duo-k-asks-r.r11.public.json:49) | 本题PASS，K7/R8 | 当前归责互问；历史杀誓与当前感受分开。 |
| [k-dev-overmind.r11](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-dev-overmind.r11.public.json:49) | FAIL，4/8 | 序列已选仍退回泛化战史，无具体任务链。 |
| [k-dev-overmind.r12](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/k-dev-overmind.r12.public.json:49) | 本题PASS，7/8 | 完整Amerigo链；无新增虚构战绩。 |
| [r-held-char.r12](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/r-held-char.r12.public.json:49) | 本题PASS，6/8 | 等待部下与撤离选择再次保留；措辞较拗。 |
| [duo-continuation-meeting.r13](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/duo-continuation-meeting.r13.public.json:49) | 本地拒绝；不评语言 | SESSION_CLOSED，52→52，无Provider；null不代表历史变化。 |
| [duo-fenix-sequence.r14](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/duo-fenix-sequence.r14.public.json:49) | 本题PASS，K7/R7 | 通讯语境；命令责任/情绪比喻，无新杀法/目击。 |
| [duo-meeting-sequence.r14](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/duo-meeting-sequence.r14.public.json:49) | 本题PASS，K7/R8 | 同ID换题，prefix5/unchanged=true，历史6/7。 |

R10截断记录有dispatchesBefore41→After42，根线程确认付费失败；公开快照无完整usage，本文不猜具体费用。
R11有实际正文及paidInference回执，失败类型是来源/回应性，不再是截断。两次分别保存。
R4虽出现Amerigo和结果，具体来源归属/先后仍错，不能只因“命中关键词”或字数更长而通过。
R12通过也不使R3/R5/R11的泛化履历变成正确。

## 8. 会话、版本与因果范围

### 旧Ray历史与closed恢复：归因纠正

[原API历史回读](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/r-held-char.r8-existing-history.public.json:1)找回旧Ray第9条：historicalCardRef为3.0.5，historicalSelectedSceneIds含rearguard。正文仍只有医护旁交接，没有第二队未归、等待和殿后。
这与R8 fresh的缺项属于同类生成漏答；“旧卡导致”归因不成立。R7原快照确未选rearguard，不能把R7召回缺口套到R8。
历史消息保存旧cardRef，只说明当时用过什么，不自动证明恢复后的新请求会继续用旧卡。

[R13拒绝回执](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/duo-continuation-meeting.r13.public.json:1)为SESSION_CLOSED，dispatch52→52，0 Provider调用，未返回messages。
historyPrefixUnchanged=null表示没有足够返回数据比较；既不证明历史改变，也不能当历史未变的通过证据。R13不是一条生成失败/付费失败，也不产生可评分的对话。
根线程核对的当前策略是默认卡在新工厂重新解析，显式覆盖卡才固定快照，读取恢复不会重新开放closed会话；本审阅未重跑该工厂实现。
R13只独立支持本次closed续问被本地拒绝；R14另凭随后两份实际回执评审，见下节，不能用计划补通过。



### R14：同ID active连续路径通过

[首题Fenix互问](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/duo-fenix-sequence.r14.public.json:63)与[第二题Antiga续问](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation/duo-meeting-sequence.r14.public.json:63)均为card3.0.9/corpus1.0.7，conversationId相同。
首题dispatch52→54，第二题54→56，共4次Provider调用；第二份calls=4是累计值，不能再加成6次。
第二份continuationOf指向首题，historyPrefixTurns=5、historyPrefixUnchanged=true；history included从3/4增至6/7。
公开回执记录前5条turn前缀未变，结构与历史增长一致；本审阅不把R13的null拿来代替这次true的证据。

Fenix首题评分：K 2/1/2/2=7/8，Ray 2/2/2/1=7/8，整题PASS。
K的“我杀了他”在已核下令背叛与因果责任语境中成立，没有增加亲手挥刀/开枪动作；“现在当着面”指当前群聊，不是过去死亡现场。
Ray开头明确“当年在通讯里”；后面的“眼睁睁看着这件事落在我面前”围绕失友和信任破裂的现实冲击，没有身体倒下、站位或杀法。
因此按通常的情绪比喻理解，不按R8的具体死亡目击误判。反复“两样都恨”略显重复，自然度1；并非原谅或抹除责任。

初遇续问评分：K 2/1/2/2=7/8，Ray 2/2/2/2=8/8，整题PASS。
两人回到Antiga、侦察报告、未出口念头、读心尴尬和重回正事，分别用自己的第一人称回应，没有继续捏造Fenix旧事或新增战果。
K“不是关键时刻失手的人”只作当前回顾/主观评价，不认证初遇场景已展示某个未读战绩；Ray的“死要面子”是自己的情绪解释。
用户明确换题，双方实际跟随新问；共同事实一致，当前旧恨也没有被改成过去从未发生。

所以这条短路径的两题、角色顺序、换题响应和现有回执范围内的历史连续性均PASS。
这补足了此前“只有拆开单题”的一项缺口；仍不是长对话、任意恢复、closed重开或未见话题泛化认证。

| 阶段 | 已读版本 | 可用结论 |
| --- | --- | --- |
| 首轮/修订2 | card3.0.0/3.0.1 | 首答失败与修后有限改善分别记 |
| R3–R6 | 各快照自身版本 | 仅补读事实/回应门禁，不重建当时整套运行条件 |
| R7 | card3.0.4，corpus1.0.3 | Ray三题同会话，历史2/4/6 |
| R8 | card3.0.5，corpus1.0.4 | fresh Char独立会话仍遗漏；双人有续问路径 |
| R9 | card3.0.6，corpus1.0.5 | 最后会面仍错；Char部分改善不抵消缺项 |
| R10 | card3.0.7，corpus1.0.6 | 部分角色题通过；主宰截断、Fenix问题前提未过 |
| R11 | card3.0.8，corpus1.0.7 | Fenix互问通过；主宰正文仍失败 |
| R12 | card3.0.9，corpus1.0.7 | 两项D0目标复测通过；非全套回归 |
| R13 | SESSION_CLOSED本地拒绝 | 52→52；没有模型回复/历史比较 |
| R14 | card3.0.9，corpus1.0.7 | 同ID两题active连续路径通过；4次Provider调用 |

R8 duo-meeting与Fenix续问同会话，history3/4→6/7；Amerigo互问另起会话，history3/4。
R9–R12相应单题/双人路径的历史与版本并不全相同，不能直接当同一模型配置的严格A/B实验。
R9、R10在移除具体死亡前提、实体站位等方面有真实改善；仍失败的部分按新增未证限定独立判断，不把所有轮次说成同一种错误。

底层模型、预算、记忆位置变化的归因需受控设计。这里能陈述实际输入层元数据与实际回复，不采集或猜测隐藏推理。
完整provider正文并非每轮都供本审阅逐字重建；selectedIds与层字节只是可观测证据的一部分。

## 9. 仍未消除的内容与评估局限

- 角色资料来自部分已读取游戏原文、官方短篇/漫画、公开章和官方回顾；书目简介不算小说正文已读。
- 未取得原文、未读章节、未明知情方式、被清除记忆和分支条件继续留在coverage ledger，不以模型答案补齐。
- 不同角色资料深度不一致；Zagara回顾级事实与Nova/Artanis实际短篇场景不是同一种覆盖分母。
- “有来源URL/场景字段/成功导出”不证明全部事实已核，也不证明每次实际注入后都被正确使用。
- Zeratul夜间限定、Kerrigan初遇阵营措辞等精度注意项未因核心通过而自动消失。
- 群聊事实一致不等于声音独立；R8初遇的附和/复述弱点仍在。
- 当前情感允许原创，但不得倒改历史誓言或替另一角色原谅。
- 已试题大多与开发材料、公开研究题同事件，重写问法不构成严格未见保留集。
- 尚未证明长对话恢复、全部时代/checkpoint、所有遗忘/任务门禁、跨角色错误纠正或对手私有隔离稳定。
- 未在3.0.9单一冻结版本重跑四位及全部双人目标；跨版本成功不能外推成末版完整回归通过。

来源报告中保留的unknowns仍有效；对这些未知，只能说未证或未验，不能误报为已通过，也不自动误报为已失败。

## 10. 本轮范围结论

**第一层：这些核心目标题已在列明路径分别通过。**

R12 Overmind终于讲出一个完整、可核验的SC1任务；R12 Ray Char继续保留照顾Sarah与等待活着部下的区别。
R11 Fenix互问修复未证前提；R14同ID先谈Fenix再转Antiga，两题及换题回应均通过，且回执记录前5条turn历史前缀未变。
Nova、Artanis、Zagara基本因果、Zeratul核心结果、Kerrigan初遇/时代及各双人路径的通过范围见表。
所有旧失败均保留原路径；R12成功不覆盖R11/R10或早期失败，也不计算“重试直到对”的总通过率。

**第二层：完整人物/全原著覆盖和未见泛化仍未证明。**

不能宣称六位副官已读完全部原著、全部故事事件都可检索、全部酒馆功能兼容，或所有角色验收完整结束。
核心目标题通过不等于每一句都获官方认证；Zeratul/Kerrigan的来源精度注意项与尚未执行的末版整套回归明确保留。
本轮结果支持的是已知场景、有限问题、列明版本的针对性修复；不能替代新事件、关系转折、多轮、时代和私有边界的独立验收。

审阅新增模型调用0次、网络调用0次；真实付费失败照实记录，不改代码/服务或原始案例。
