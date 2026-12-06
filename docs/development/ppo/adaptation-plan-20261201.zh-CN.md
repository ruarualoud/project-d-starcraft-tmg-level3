# StarCraft PPO 规则适配改进方案

日期：2026-12-01。状态：**方案草案，尚未实现；正式棋力训练尚未开始。**

用户要求：重新检查本游戏的复杂维度，补齐地形、可观察对手信息、得分可见性及独有状态；先交付改进方案。本轮只读取现有实现与已保存的实跑记录，新增设计和审查证据，没有启动新的采样、训练或规则修改。此前已启动的 v1 工程评价单独保留，不作为本方案验收。

## 1. 结论与边界

保留原生规则执行、签名回执和 PPO 数学实现；重新设计玩家观察、动作语义、模型与训练场景。**当前接线能真实执行和更新权重，但不足以代表完整 StarCraft 决策问题。** 不能靠增加自博弈局数弥补输入与动作域的缺失。

正式训练的输入应是：**当前行动席按本局规则可知的战场、双方已披露军表及资料、可见状态、任务计分事实、本人私有资源、截至当步的可见历史，以及当步可执行的完整候选动作。** 它不是整份裁判状态，也不只是当前画面或单位中心坐标。

本方案针对战场决策训练。双方军表先由现有建军器生成、审计并冻结；不把“训练战场策略”同时扩大为“让 PPO 自行发明军表”。部署、入场、整轮行动和终局则必须原生执行。后续若训练建军决策，应另列环境与目标。

以下用“已证实”表示代码或现有记录支持；“待核”表示需要规则来源和针对性场景验证，不能据此宣布通过。审查依据见 [结构化证据](evidence/adaptation-audit-20261201.public.json)，含 23 个源文件 SHA256 及定位范围；本轮没有新增游戏实测。

## 2. 已发现的具体缺口

1. **观察过窄，已证实。** 当前 actor 只接收 16 维全局和每候选 24 维特征；critic 仅接收全局。没有完整实体上下文、地形、武器技能、公开军表、任务进度或历史。[S01–S02]
2. **合法动作不同，输入却相同，已证实。** 已批准 22 步轨迹的 revision 10 有 5 个护甲处理提案，参数分别为转换失败骰索引 [2]、[3]、[0]、[1]、[]，编码却完全相同。部分索引可能规则等价，但“转换一个”和“不转换”也未区分；网络只能给这些选项相同 logit。22 步中仅 8 步有多候选，14 步为强制动作。[S01、S03、现有 rollout]
3. **已公开的对手信息被丢弃，已证实。** 实际开表房的双方 publicRosterDisclosureBySide 均为 full，包含各自 2 单位及 4 张公开卡；模型没有读取这条公开渠道。原轨迹的 110 条私有映射告警不意味着所有对手资料都必须隐藏。[S04–S06]
4. **得分只是两个数字，已证实。** 当前 V3 投影公开 scores；原计分查询明确区分 exact、conditional、unknown，而编码没有任务、目标亲和、控制、进度或结算状态，并把缺失分数默认为 0。未知与零分必须分开。[S01、S05、S07]
5. **完整对局入口尚不满足，已证实。** 第 5 轮预摆、军费未花满、地形删减、移动与连续后继排除，且 fullMatchAdmission=false。v31 是具名规则作用域，不是全游戏全能力已获完整对局准入的证明。[S03、S20]
6. **玩家投影还需信息边界复审，待核。** V3 是字段白名单，不能直接视为“所有内容在所有模式都可知”。例如通用 pieces 分支逐单位投影，未在该分支看到闭表预备队过滤；需要连同 Room 前置过滤、offTableUnits、pending/history 和查询结果做闭表实证，现阶段不宣称已复现漏洞。[S04–S06、S08]

7. **旧工程评价出现原生后继失败，已观测、原因待诊断。** evaluation-01 计划 4 局，仅前两局完成（30/33 动作、均 0:0 自然终局、原规则重放通过）；第三局在 revision 22 后 LegalSpace 报 AUTOMATIC_HITS_PARENT_INVALID，进程 exit=1，第四局未启动。22 次采样/已应用前缀不算完整局，原 failure 标记 infrastructureFailure=true、eligibleForTraining=false。此例进入阶段 C 的自动命中/反应/护甲后继验收；本轮不重跑、不把它记为败局，不推测具体根因。见 [原失败记录](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/build/ppo-v31/evaluation-01/ppo-eval-2b6bc5b5-6a8f-40dc-a004-dd997af06f81/failure.public.json)。

## 3. 适配矩阵：必须覆盖哪些维度

| 维度 | 当前情况 | 新输入和适配要求 | 关键验收 |
|---|---|---|---|
| 当局身份与规则范围 | 有冻结 hash；模型范围粗 | 冻结 release、规则作用域、数据、任务、地图、可见性协议；标识仅用于绑定 | 规则或能力不在准入清单即阻断该正式场景，不默默忽略 |
| 时间与控制 | round、6 阶段和先手 | stage、剩余轮数、当前行动者、先手决定、首次 Pass、反应优先权、动作与激活序列 | 连续同席、反应换席、重复激活、最后一轮分别可表达 |
| 双方军表知识 | 模型未读公开披露 | 自己完整军表；对手按 open/closed、部署披露及已查阅信息形成已知军表；未知剩余独立标记 | 开表可读全部已公开编制；闭表不能由预备队行、数量或候选反推出未披露单位 |
| 单位与模型 | 个数、伤标、平均位置 | 单位类型、编制、逐模型物理底座/朝向/高度/生存状态；已知升级装备及模型分配 | 编队平均位置相同但个别底座遮挡/接战不同，可区分 |
| 数值与武器 | 基本未编码 | 已知印刷与当前有效 Speed、Evade、Armour、HP、武器射程/攻击/命中/伤害/特殊标签 | 单位或武器更换能进入相应语义字段；不凭名称猜有效数值 |
| 地形与通行 | 只间接限制合法性 | 完整规则轮廓、特殊地形、高度/表面、坡道与开口、阻挡与可落位语义；使用原几何查询 | 完整底座测距；路径、LOS、掩体、高低差和落点分别验证，不能互相代替 |
| 任务与已得 VP | 只有当前 scores | 已公开比分及来源、任务计分公式、目标亲和、已锁定控制与结算进度、轮末/终局条件 | 当前得分、条件预估、已结算结果分栏；不会把预估加进比分 |
| 目标与交互进度 | 未编码 | Marker/token 位置与状态、收集/破坏/携带等已支持任务变量、每轮进度与次数限制 | 每个声明支持的任务家族至少有正常/边界/终局轨迹 |
| Supply | 只读 currentSupply | Starting/Current、Supply Pool 占用、Marker Control/Objective/Disengage 各语境有效 Supply、部署上限与可用量 | 某能力改变池贡献，不能同步误改目标控制；不由 Supply 独自断言控点 |
| 伤害与损失 | 伤标汇总 | 单位伤标与模型伤亡分开；公开已发生伤亡、损失原因、得分归属、当前轮基线 | NON-LETHAL、自我牺牲/Consume、移除与摧毁不混为同一种击杀奖励 |
| 卡牌与支付 | 本席 ready 张数 | 自己卡种、资源类型/数量、就绪状态、支付组合、一次性/每轮/每激活限制；对手仅规则证实可见部分 | 对手卡面身份已公开 ≠ 资源数量当然公开；卡耗尽后合法支付与能力输入同步 |
| 状态、光环与持续效果 | 未完整编码 | 类型、施加源/受体、范围、叠加、有效修正、到期事件、来源死亡/离场后继 | Creep/On Creep、BUFF/DEBUFF、Infestation、持续 Token、净化/移除等按源规则验收 |
| HIDDEN/BURROWED/探测 | 未编码 | 表达真实状态及对行动模型的选取限制；信息是否可知另按观察协议决定 | HIDDEN 是具体规则状态，不自动当成整张桌面的位置战争迷雾；探测与失去 HIDDEN 后继验证 |
| 预备队与单位生命周期 | 当前只取场上单位 | 本人完整预备队；对手仅已披露且仍可知部分；部署、返回预备队、召唤、Morph、Respawn、链接单位 | 新模型/单位、原模型复活、变形身份与已损失账本保持一致 |
| 激活与多段战斗 | 动作类别粗 | 独立激活实例、已用武器/批次、攻击池、已掷公开骰、反应窗、Precision/护甲/伤亡分配、待恢复父动作 | Stukov 等再次激活不能仅用布尔已激活表示；SIDEARM/批次结束不提前终结整序列 |
| 所有权与控制 | 只分 own/opponent | owner/controller/team、控制转移及有效友敌关系 | 作用于友军/敌军的规则使用当时控制关系，不能只靠原 sideKey |
| 历史与已知事实 | 无记忆 | 每席可见事件前缀、已披露装备、已发生用卡/能力、必要次数与基线；记录可知性和新鲜度 | 不读后续事件；不能把曾知的静态身份误当当前不可见动态资源 |
| 动作参数 | 枚举部分离散域且压缩参数 | 完整行动/目标/武器/支付/骰子选择/逐模型落位/路径/顺序/后继引用 | 原生合法且有不同决策意义的提案不能无意压成同一表示 |

这张表是目标清单，不是通过清单。专项来源包括军表披露 [S06]、空间查询 [S08–S09]、Supply [S10–S12]、HIDDEN [S13]、重复激活 [S14]、状态/预备队/变形 [S15–S17]、任务运行时 [S18]。

## 4. 信息边界：先定义“该席知道什么”

建立独立、版本化的玩家观察合同，建议名 starcraft_ppo_player_observation_v2。每个字段登记：规则/数据来源、当前适用条件、允许哪些席位看、已知/未知、时间有效性、单位、更新事件和语义版本。不能只给整棵对象一个 public 标记。

信息分五类：双方公开事实、本人私有事实、依法披露的对手事实、历史可知但当前值未必可知的事实、裁判专有事实。未知使用数值占位加 knownMask 和 reason；0、false、空表与未知必须分开。self/opponent 规范化只改变关系表达，不能从另一席复制私有数据。

军表的首选来源是规则生成的 publicRosterDisclosureBySide、equipmentDisclosureByUnit 和查阅记录，以及自己的 ownTeamArmyRostersBySide。**不把对手 Builder 配方/预算审计映射当作新增公开训练接口**，也不取消旧治理器的告警。开表下应知的军表信息经专用公开 schema 进入学习投影，继续绑定原来源和签名动作。

候选列表、数量、禁用原因、查询输出、pending/history、缓存及推导特征都要做同样的审查。规则器在 Host 内可读取裁判全量状态；输出给模型的事实不能因此绕过可见性。物理 LOS、HIDDEN 的目标限制与信息保密是不同概念。

### 本轮优先待核

- **闭表预备队**：pieces/offTableUnits、公开军表、合法动作解释及损失汇总，是否能拼出未披露编制；这是代码审查发现的风险，尚未做实际闭表复现。
- **对手卡资源**：规则明确公开卡面身份；当前 Room 的 cardResources 仅给本人。对手 readiness、支付量、剩余资源哪些可直接看、哪些只能由公开行为推断，要逐项查规则来源。未证实前保持 unknown。
- **计分可见性**：当前投影公开双方 scores；不同任务的目标进度、未结算加分、最终预备队损失等，需分别核实可知范围。原 score forecast 的 conditional/partial 不升级为 exact。
- **动态状态完整度**：部分运行时效果/次数/激活身份位于规则专用结构或投影未保留的字段。给玩家提供经过审查的语义摘要；不直接放行规则 SourceBundle、执行器内部队列或证明树。

这些问题应优先通过现有本游戏规则来源与契约解决，只有规则来源确实不足时才列出具体裁定问题，不要求用户先替我们罗列全部维度。

## 5. 观察、模型与动作的推荐设计

### 5.1 分离三个接口

1. **规则状态 → 玩家知识投影**：Room/规则适配器决定可见性与准确语义，附当前 revision 和来源证明。
2. **玩家知识 → 网络观察**：只做标准化、关系编码、语义词表及 knownMask；无法确定的字段保留 unknown，不创建新的规则计算。
3. **当前 LegalSpace → 候选提案及特征**：Host 构造完整候选，经原 Native 实例化验证，向网络提供可见的动作语义；模型只选候选，原 Host 负责 preview → confirm → apply → replay。

建议数据结构包含 context、units、models、rostersKnown、cardsKnown、terrain、objectives、effects、relations、pendingDecision、visibleHistoryPrefix 和 candidates。大张量之外保留独立 provenance；roomId、签名/hash、源文件路径和数据库内部 ID 只做绑定，不作可记忆的棋力特征。

静态的印刷资料、公开规则、地图几何可按版本缓存；动态的当前状态、光环、支付和任务进度按 revision 更新。只在可见输入足以确定、且查询可见性审查通过时接入原生派生量；否则保留 unknown。静态语义不能代替当前有效状态。

### 5.2 网络结构

推荐从**小型有类型实体编码器 + 空间/规则关系编码 + 每席独立记忆 + 候选评分头**开始。实体覆盖单位、模型、地形、目标、卡与效果；模型归属单位、单位关联已知装备、效果来源/受体等关系显式表达。网络须看到当前全部可知实体，而不是只看到本候选的行动者和目标。

首个实现可用 2 层、64–128 隐维的实体 attention/图消息传递和 128 维 GRU 作为待性能验证的起点；最终尺寸以吞吐与消融结果决定，**不是本轮已安装或实现的模型**。动作评分读取场景上下文、行动者/目标/武器/支付/落位等语义。价值头读取同席相同信息范围的完整场景及记忆，不再只读 16 维 global；首版不接裁判全知 critic。

类别 ID 可结合已审查的印刷数值/效果词表表示，不能仅给单位名字一个 embedding 就声称理解全部独有能力。未编码的新增规则效果应标记 coverage gap，并阻止相关场景被标为完整适配。实体 padding/上限不能静默截掉敌人、地形、目标或状态。

记忆按席分别保存；每席可读取截至当前的允许事件，不串入另一席的私有观察。PPO 训练保存序列、初始隐状态、episode/seat 边界、burn-in 和 mask，重算时保持相同候选与历史；不用随机打散的单帧训练伪装成正确的 recurrent PPO。

依赖选择另作实现阶段的具体决定：可以复用交付包中合适的实体模块，但它不是现成 PPO。若需要 PyTorch 等训练依赖/硬件，届时列明包、用途、预计资源及复现实验入口，再遵守安装授权；本轮不安装。

### 5.3 完整动作与空间候选

先保留“网络从 Host 构造的候选中采样”，不直接让网络生成无约束坐标。候选生成覆盖：部署/Move/Run/Disengage、Charge、射击与多武器序列、技能、反应、支付、护甲/骰子转换/Precision/伤亡、召唤/变形/复活、Token 位移及任务交互。各类都由原 LegalSpace 和 Native 约束。

空间候选优先复用现有 space.solve_formation、合法资产放置、完整路径及 action_specific_threat 接口。按目标区、地形通路、射界/掩体和保留动作等多种意图提供候选，并保留探索分支，避免单一启发式预先决定策略。查询证明范围沿用原合同：找不到有限候选不是非法证明；静态编队不证明可到达；威胁不保证伤害或冲锋成功。

每个候选保存完整原生提案、候选语义、关联实体、路径/逐模型位置、费用、决策阶段、来源、覆盖与预算信息。可用固定的分层槽位先选动作家族再选参数，但总 log-prob 必须是完整提案的联合概率，并具备相应 PPO 验证；首版优先固定候选集，减少新数学分支。

出现连续必选后继时必须能完成，不能像 v1 一样直接排除整类能力。除非原生规则本身提供 Pass，不得在候选生成失败时自动 Pass。未覆盖的必选域终止为适配错误，不记为输或平局，也不进入正式训练。

候选预算、排序、去重、生成器版本与随机状态进入冻结身份。只在原生语义证实等价时合并动作，禁止重复采样点给同一个决策额外概率质量。参数语义不同的候选不能因为特征截断而碰撞；采样后若提案失效，不能静默改选后保留原 log-prob。

## 6. 场景、奖励与时间尺度

### 正式场景

- 双方使用现有建军审计的 **exact_budget：Standard 2000/2000**，并验证阵营、卡牌、编制、升级、唯一性、矿物/气体/槽位和规则支持。花满是本实验的基线要求；不把规则允许的 unspent_lost 说成非法。[S19]
- 从原生完整开局开始，执行先手/任务部署流程（按当局配置）、预备队与入场、完整轮次及自然终局；地图保留完整经过准入的地形、入口和几何，移除 v1 的 round=5 与地形删减覆盖。
- “只支持某些军表/任务”必须给出具名范围、能力依赖和验证结果。先做一个全部适配的满编对阵，再扩展非镜像军表、不同种族/任务/地图。闭表模式单独验收；首个开表基线通过不等于闭表已支持。
- 场景需获得真实 full-match 准入，不能直接把现有 false 改为 true；基础尺寸仍是工程估算的单位也须显式处理。

### 奖励

第一版正式基线继续使用**原生最终胜/负/平的 +1/-1/0**；中途无额外奖励。这样模型学习目标与游戏胜负一致。任务得分、控制条件、伤亡原因和资源是观察事实，不因此自动成为奖励。

补充原生终局标签校验：按任务处理轮限、提前胜利/消灭、最终预备队结算、分数比较与平局；由原生 winner/terminalReason 认定，不能仅凭当时分差、场上无人或超时猜胜负。自伤、Consume、自我移除与造成敌军可计分损失分别验证。

如果纯终局奖励在足够多的完整有效局后仍过于稀疏，再单独设计由可见规则事实构成的 potential shaping 和消融。不得直接加“伤害就奖励、走近目标就奖励、Pass 就惩罚”，以免覆盖任务目标。塑形版本必须独立冻结并与纯终局基线比较；当前不批准或实现该扩展。

### 时间尺度与多席信用分配

现有每个签名微步骤 gamma=0.99，会让插入更多反应/强制结算步骤改变折扣长度。正式基线建议有限自然终局采用 gamma=1 的胜率目标，lambda 作为估计器参数另验；或使用明确定义的策略决策时间尺度，不能把基础设施步骤当回合长度。

强制动作/纯原生掷骰仍保留回执与状态转移，但不计作可学习策略选择或熵统计；已掷且公开的骰池可输入，未来骰点/种子不可输入。奖励归属、价值与 GAE 在实际同席后继保持符号、实际换席才翻转，反应与再次激活必须有专项例子。截断需要真实 bootstrap，故障不能当败局/平局；正式效果评估只使用自然终局。

## 7. 交付顺序与退出条件

| 阶段 | 交付 | 达成条件 | 未达成时 |
|---|---|---|---|
| A：规则与信息清单 | field-visibility-manifest、规则/任务/能力/action 覆盖矩阵、待裁定表 | 目标场景每个影响决策的状态/效果都有来源和可见性；闭表/卡资源/计分问题明确 | 停在适配审查，不开正式训练 |
| B：玩家观察 v2 | 语义化只读投影、knownMask、公开军表及规则摘要、可重建序列 | 隐私不干扰与可见变化可表达均通过；新进程冷验逐步重建一致 | 修观察边界，不能用“无泄漏但什么也没给”通过 |
| C：完整候选与满编开局 | exact-budget 场景、完整地形、全部必选后继及空间参数 | 部署至自然终局真实运行，无手工跳轮/补状态/强制 Pass；每个声明家族实跑并重放 | 缺失域隔离，列出具体失败，不准入该场景 |
| D：新模型与训练核验 | 实体/关系/记忆网络、序列 PPO、版本化导出与重载 | 有限差分/联合概率等必要数学检查、序列重算、参数变化及完整 on-policy 绑定 | 回退数学或数据合同；不重用旧特征权重冒充兼容 |
| E：小批正式基线 | 经准入的新完整轨迹、固定对手/历史池、真实一次更新及换边 | 全部适配门通过，有足够真实策略选择及不同终局；观察输入和候选可回放 | 数据不足或全平则报告无效果证据，不擅自加奖励 |
| F：泛化与持续自博弈 | 留出军表/任务/地图，冻结快照对手池与独立评估报告 | 事前确定评价指标、样本量/区间；完整双方对局并追踪规则失败与覆盖 | 未达到门槛维持实验候选，不晋升 |

A→B→C 优先完成，随后 D；E/F 才是正式训练和棋力评估。小型诊断场景在每阶段可用，但必须标明工程或课程用途；不能把课程局计作完整对局成绩。具体预算应在新场景吞吐测量后制定，本方案不承诺未经验证的每小时局数。

## 8. 验收用例：检查“看得对、分得清、做得到”

1. **隐私成对检查**：构造在本席观察上等价、对手私有事实或未来骰点不同的合法状态；网络观察、模型可见候选及推导结果应相同。需先证明状态确实观察等价，不能无条件要求不同合法性仍产生同样动作集。
2. **可见信息检查**：改变公开得分、已披露升级、可见资源、状态期限、目标进度或地形，只要求相应语义输入/掩码按规则改变；不强求未训练模型立即选出专家动作。
3. **具体动作回归**：保留 revision 10 护甲转换反例；转换与不转换、不同支付、目标、武器、模型伤亡、路径/落位均能表达。相同特征只能来自有依据的决策等价。
4. **游戏专有用例**：Contextual Supply 的四种语境、Stukov 重复激活、Creep 与地面 Zerg On Creep 的区别、HIDDEN/探测、卡牌支付与次数、持续效果到期/源死亡、NON-LETHAL、Morph/Respawn/预备队最终结算，按声明支持范围挑选真实源绑定用例。
5. **计分用例**：同比分不同任务进度、sticky control 与当前可控、Marker 亲和、未结算条件分、已结算分、最终胜负分别验证；exact/conditional/unknown 不能互换。
6. **物理用例**：完整底座距离、同中心不同底座/编队、坡道/高台、LOS/掩体/可落位、冲锋路径与随机后继、Token 位移；不能只跑无障碍中央地图。
7. **时序用例**：同席连续动作、反应换席、反应后恢复父动作、多武器/护甲/伤亡序列、激活续期、轮末刷新、自然终局与显式截断，核对 value/reward/GAE 归属。
8. **冷验与治理**：从初始 Envelope 和签名回执重新生成观察/候选/记忆/概率/标签；来源、旧策略与 optimizer 版本一致；泄漏与家族分割通过原准入；批准绑定新批次哈希。
9. **真实可用性**：网络能只靠允许观察完成满编完整对局，包含真正可影响任务胜负的选择。记录候选失败率、未知率、动作家族覆盖、决策密度、自然终局率和轨迹体积；通过字段存在测试不算完成。

性能也是启动门：先测完整场景的 read/legals/候选/preview/apply/replay 与编译耗时、内存和轨迹体积。仅缓存冻结静态数据及经 revision 绑定的可重建结果，任何提速都不得改变原生规则、掷骰、签名或回放结果。全量裁判审计保留，学习投影最小化；避免再给每局重复导出巨量无需学习的来源树。

## 9. 数据、迁移与评价

v2 独立冻结 observation/visibility、语义词表、动作生成、网络结构、时间/奖励、场景族与规则/数据版本。旧 722 参数 checkpoint 和 collection-07 保持原样，继续只作 v1 工程证据；不把旧数据拼进新结构，不重新使用已批准一次更新的额度。新正式批次仍按现有独立准入流程处理。

每批自博弈冻结行为策略及对手版本，保存完整旧 log-prob/value、可见序列、候选顺序及生成随机状态。训练只消费该行为策略生成的 on-policy 数据，后续更新重新采集。对手池比例和强度属于可配置实验参数，不从四局工程平局推定。

评价分三层报告：规则/信息适配、闭环学习、棋力提升。效果使用同一场景组换边、不同地图/军表/任务家族留出及历史快照对手；保留实际原生 chance，除非已证明骰流逐事件对应，不宣称共同随机数。报告胜平负、得分差、席位偏差、样本量与区间，以及非法/故障/截断和覆盖，不能只报 loss 下降或挑几局获胜。

## 10. 本轮交付与下一步

本轮交付的是方案和代码/旧轨迹审查证据；未修改 PPO、规则或玩家运行时代码，未新开训练/采样、未安装、未联网、未调用付费模型、未晋升策略/记忆/规则、未提交发布。此前已启动的工程评价状态单独记录，不能当作本方案通过。

推荐下一项为 **PPO-V31-02/A：规则与玩家信息清单**，先解决闭表链路、对手卡资源、计分语义及状态摘要来源，再实现观察 v2。其结果应给出可审查的逐字段清单和首个满编对局目标范围，随后依次补候选和模型；此文没有把这些待做项写成已经完成。

## 依据索引

- **S01**：[packages/ppo/decision-port-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/ppo/decision-port-v1.mjs:9)。
- **S02**：[packages/ppo/actor-critic-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/ppo/actor-critic-v1.mjs:21)。
- **S03**：[scripts/support/starcraft-ppo-v31-host-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/scripts/support/starcraft-ppo-v31-host-v1.mjs:49)。
- **S04**：[packages/room-runtime/in-memory-room-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/room-runtime/in-memory-room-v1.mjs:197)。
- **S05**：[packages/client-domain/viewer-projection-v3.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/client-domain/viewer-projection-v3.mjs:58)。
- **S06**：[packages/rule-atoms/official-roster-disclosure-rules-kernel-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/rule-atoms/official-roster-disclosure-rules-kernel-v1.mjs:78)。
- **S07**：[packages/room-runtime/battle-workbench-score-rules-query-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/room-runtime/battle-workbench-score-rules-query-v1.mjs:116)。
- **S08**：[packages/online-agent-session/player-spatial-observation-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/online-agent-session/player-spatial-observation-v1.mjs:98)。
- **S09**：[packages/online-agent-session/spatial-query-contracts-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/online-agent-session/spatial-query-contracts-v1.mjs:54)。
- **S10**：[packages/rule-atoms/official-contextual-supply-projection-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/rule-atoms/official-contextual-supply-projection-v1.mjs:11)。
- **S11**：[packages/rule-atoms/official-round-supply-state-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/rule-atoms/official-round-supply-state-v1.mjs:48)。
- **S12**：[packages/rule-atoms/official-supply-loss-ledger-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/rule-atoms/official-supply-loss-ledger-v1.mjs:63)。
- **S13**：[packages/rule-atoms/official-hidden-burrowed-rules-kernel-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/rule-atoms/official-hidden-burrowed-rules-kernel-v1.mjs:146)。
- **S14**：[packages/rule-atoms/official-repeated-activation-identity-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/rule-atoms/official-repeated-activation-identity-v1.mjs:3)。
- **S15**：[packages/rule-atoms/official-status-stay-in-play-rules-kernel-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/rule-atoms/official-status-stay-in-play-rules-kernel-v1.mjs:94)。
- **S16**：[packages/rule-atoms/official-reserve-lifecycle-rules-kernel-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/rule-atoms/official-reserve-lifecycle-rules-kernel-v1.mjs:11)。
- **S17**：[packages/rule-atoms/official-respawn-morph-rules-kernel-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/rule-atoms/official-respawn-morph-rules-kernel-v1.mjs:15)。
- **S18**：[packages/rule-atoms/official-standard-mission-runtime-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/rule-atoms/official-standard-mission-runtime-v1.mjs:20)。
- **S19**：[packages/product-composition/official-standard-room-factory-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/product-composition/official-standard-room-factory-v1.mjs:392)。
- **S20**：[scripts/support/wave4-pvp-scoped-table-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/scripts/support/wave4-pvp-scoped-table-v1.mjs:390)。
- **S21**：[packages/training-data/training-governance-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/training-data/training-governance-v1.mjs:115)。
- **S22**：[packages/strategy-skills/strategy-observation-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/strategy-skills/strategy-observation-v1.mjs:1)。
- **S23**：[packages/rule-atoms/official-match-horizon-projection-v1.mjs](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/rule-atoms/official-match-horizon-projection-v1.mjs:1)。

实际反例：[collection-07 rollout](/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/build/ppo-v31/collection-07/ppo-v31-59dbb371-9e3b-4bfa-a470-bec7d6673af0/rollout.json)，第 11 个 step / revision 10。本轮结构化审查记录保存文件哈希和原轨迹双哈希，便于后续确认方案针对的实际版本。
