# 未知对手军表：军表如何逐步成型（r0 → r9）

快照时间：2026-11-06T14:02:57.716Z。Ticket 27 / Slice 272；未知对手产品工作流 decision-95de3c52-7ce9-4e6d-9d9e-831546234b07。

第6次提交形成2000矿、120气的合法候选；第7–9次提交军表不变，补计划与措辞。现已完成终审，产品状态ready_for_release；没有待处理阻塞，未接受开局或启动对局。这里展示实际保存的公开决策理由、prompt、工具证据和修改结果；原稿与分析分开。

## 先看结论

已经发生了“提出军表 → Builder查询 → 同时提交军表与Plan → Teach → 再改表与Plan”的闭环。但目前证据主要证明合法性和费用，还不能证明这些改表让策略更强。两项最有价值的Teach建议——集中与分散占点、继续堆步兵与Dropship投送——尚未完成场景比较。

## 本轮输入边界

- 己方：Terran Armed Forces，空军表开始，Standard，目标2000矿，气上限200。
- 对手：只知道Kerrigan’s Swarm子势力，不知道实际单位、数量、升级或卡牌。
- 使用既有冻结地图、任务Hold Position、规则与策略Skill；没有下载新数据。
- 实验室公开占位组合是工具载体，不是对手军表，也不是给模型的推荐军表。
- 这里通过Web/App共用产品HTTP适配器执行，不是另写生成流程；本次没有录制浏览器点击。

## 实际过程

```mermaid
flowchart TD
    A[空军表 / 无Plan] --> B[作者选择4单位步兵基线]
    B --> C[Builder审计：合法 / 580矿110气]
    C --> D[r1：提交军表与Plan1]
    D --> E[Teach：集中还是分散占点？]
    E --> F[作者保留集中思路 / 选择扩军分支]
    F --> G[r2：1110矿 / 6单位 / Plan2]
    G --> H[Teach：继续加步兵还是Dropship投送？]
    H --> I[作者暂不做投送实验 / 继续补步兵与治疗]
    I --> J[分支与重复编辑被误拦 / 工程无损去重]
    J --> K[r3：1410矿 / 7单位 / Plan3]
    K --> L[r4：1590矿 / 升级与Supply纠正]
    L --> M[添加Marine遭槽位拒绝]
    M --> N[r5：作者换卡修复 / 1720矿]
    N --> O[r6：2000矿 / 9单位 / 完整候选]
    O --> P[r7-r8：补单位用途与逐轮标记安排]
    P --> Q[审核误把4支Marine当全军4单位]
    Q --> S[r9只改摘要 / 相同误拦重现]
    S --> T[暂停重复循环 / 工程修复计数主语]
```

| 版本 | 矿 / 气 | 单位 / 模型 | 总Supply（规则器） | 实际变化 |
|---|---:|---:|---:|---|
| r1 | 580 / 110 | 4 / 17 | 4 | 先选两支Marine、一支Marauder、一支Medic，形成射击步兵＋支援的最低基线；先用Builder审计，而不是直接把自己估的费用写成事实。 |
| r2 | 1110 / 110 | 6 / 23 | 8 | 在现有步兵核心上加入Goliath和第二Medic；Marauder扩为large并装Kinetic Foam，第一Medic装Advanced Medic Facilities。选择来自Builder枚举的已审计组合。 |
| r3 | 1410 / 110 | 7 / 26 | 9 | 继续加强Marauder和Medic，并增添第三Medic。选择已审计组合；重复精确编辑由工程去重。 |
| r4 | 1590 / 110 | 7 / 26 | 9 | 补Rocket Launcher等升级；把先前错误的Supply叙述6纠正为9。 |
| r5 | 1720 / 120 | 8 / 32 | 10 | 第三支Marine被槽位规则拒绝后，作者将Armory换成Barracks(Proxy)，调整配装，合法提交。 |
| r6 | 2000 / 120 | 9 / 38 | 11 | 加第四支Marine与最后280矿升级，第一次满足2000矿目标。 |
| r7 | 2000 / 120 | 9 / 38 | 11 | 表不变；补单位用途、保留80气的理由。 |
| r8 | 2000 / 120 | 9 / 38 | 11 | 表不变；把占点意图细化为每轮单位、标记与回退条件。 |
| r9 | 2000 / 120 | 9 / 38 | 11 | 表不变；为审核误读重写摘要。没有产生新策略收益。 |

## 第1轮：先搭步兵核心，建立获胜路线

**作者选择**：Marine small ×2、Marauder small ×1、Medic small ×1；卡牌为Barracks (Tech Lab)、Academy、Armory。

**为什么先这么写**：以Marine负责射击与占点，Marauder负责模型设想中的反重甲支援，Medic维持存活；卡牌先提供后续Core/Elite/Support的编制空间。这是作者的初始战略偏好，未做同对抗伤亡比较。

**实际查了什么**：Builder审计上述明确组合，返回合法、580矿、110气、17模型、4 Supply。查询没有证明占点路线、到达回合或火力更优。

**Plan首次写入**：以Hold Position争点为主；声明第2/3/4/5轮累计目标2/5/8/11 VP；Marine先行动、Marauder随后、Medic支援；对敌方近战群与远程群分别保留低置信度假设和条件反制。目标分数是计划，不是模拟所得。

**第一轮Teach**：质疑紧凑集群能否同时支撑多个标记，提出“分散占点＋接战时局部集中”的替代。它把Omega Worm/Creep作为可能影响机动的条件，未断言对手一定这样部署。

**作者怎么处理**：保留紧凑思路，将比较留作可选实验；继续扩军。此时没有实验结论证明紧凑更好。

## 第2轮：补Goliath、第二Medic，强化原思路

**实际改表**：Marauder small→large，加Kinetic Foam；第一Medic加Advanced Medic Facilities；新增Goliath small和第二Medic small。费用从580→1110矿，110气不变。

**模型的理由**：Goliath补远程反装甲支点；Marauder增强核心生存；第二Medic扩大治疗覆盖。模型也列出了不选部分纯Medic或不同升级组合的理由。

**证据到哪里为止**：Builder支持该候选的地址、组合和费用合法；没有对伤亡、反装甲缺口、治疗收益做量化比较。因此“这个分支更符合路线”是模型判断，不是工具证明的结论。

**Plan改动**：增加新单位用途和行动顺序，更新预算及兵力说明；得分路线、主要对手假设和反制框架没有实质改变。

**第二轮Teach**：明确提出Dropship替代路线——用40气增加投送能力，在远端标记建立第二支点，对比继续把890矿放入原有步兵群。它读了冻结卡牌正文，但没有执行投送场景测量。

## 第3轮：继续增治疗，没有采纳投送路线

**实际改表**：Marauder增加Laser Targeting Systems；第一Medic增加Stabilizer Medpacks；第二Medic增加Advanced Medic Facilities；新增第三Medic及Advanced Medic Facilities。费用1110→1410矿，110气不变。

**作者的选择理由**：继续支持集中步兵群的输出和治疗冗余；不依赖分散投送，所以暂不加Dropship，将其场景查询保留为可选。

**必须区别两件事**：作者可以选择不调查、不购买；但这不等于已证明Dropship收益低。它写的“边际收益未超过机会成本”目前没有定量工具依据，也没有明确说清剩余90气的实际代价比较。

**工程停顿与策略修改分开**：此轮三次重复拦截来自同时提交分支ID和4条完全相同的单位编辑。已用实际原答复现并修复：只折叠与已读候选完全一致的重复表达，保留原策略、原回复和费用，未替模型改选单位。

## r3阶段军表（保留当时原貌）

| 单位 | 规模 | 模型数 | Supply | 升级 |
|---|---|---:|---:|---|
| Marine（marine_1） | small | 6 | 1 | 无 |
| Marine（marine_2） | small | 6 | 1 | 无 |
| Marauder（marauder_1） | large | 4 | 2 | Kinetic Foam；Laser Targeting Systems |
| Medic（medic_1） | small | 3 | 1 | Advanced Medic Facilities；Stabilizer Medpacks |
| Goliath（player1-branch-a778b39cffc2） | small | 1 | 2 | 无 |
| Medic（player1-branch-9a9a5c9c2009） | small | 3 | 1 | Advanced Medic Facilities |
| Medic（player1-branch-9a9a5c9c2009-2） | small | 3 | 1 | Advanced Medic Facilities |

卡牌：Barracks (Tech Lab)、Academy、Armory。合计1410矿、110气、7单位、26模型、9 Supply。仍欠590矿才能达到用户本轮的2000矿生成目标。

## r3阶段的早期Plan准备怎么打

以步兵群集中部署于己方部署区中线，Marine×2与Marauder（large）形成射程覆盖，Goliath作为反重甲支点，三Medic居中支援。第1轮向中线推进，第2轮起争夺中立标记（5）与己方亲和标记（1、3），保持队形避免被分割。

Hold Position：第2轮起每控制一个中立或己方亲和标记得1VP，控制对方亲和标记得2VP；领先10+立即结束。计划以步兵群集中控制中线及己方亲和标记（1、3），机会性争夺对方亲和标记（2、4）与中立标记（5）。

计划行动顺序：marine_1 → marine_2 → marauder_1 → player1-branch-a778b39cffc2 → medic_1 → player1-branch-9a9a5c9c2009 → player1-branch-9a9a5c9c2009-2。这是声明顺序，尚未证明进场额度和空间路线能全部兑现。

- **Kerrigan's Swarm近战压制（low）**：对手可能以Zergling等近战快速单位为主，试图快速接战并分割我方步兵群。 推翻条件：若对手实际以远程或重甲单位为主，则该假设被削弱。
- **Kerrigan's Swarm远程输出（low）**：对手可能以Hydralisk等远程单位为主，与我方进行射程对射。 推翻条件：若对手实际以近战单位为主，则该假设被削弱。

- **触发：对手近战单位接近并试图分割我方队形** → 保持步兵群紧凑队形，Medic居中，Marine集中火力优先清除突入的近战单位，Marauder压制重甲。
- **触发：对手远程单位与我方对射** → 利用Marine射程与数量优势集中火力逐个清除，Marauder优先攻击重甲目标，Medic维持存活。

## 阅读时需要警惕的具体问题

1. **有确定事实错误**：r3损失说明写“起始6 Supply”，规则器实际是9。两支Marine共2、Marauder large为2、三Medic共3、Goliath为2。底层审计结果正确，模型文字错误；当前不能作为最终准出计划。
2. **选择理由自相矛盾**：r3一边采用“分支9”，一边列出“拒绝分支6/7/9”。该原话在附录保留，不能把它润色成合理结论。
3. **尚未量化为何需要三Medic**：没有治疗覆盖/预期损失/替代火力的结果支撑。说明中还同时使用“重复治疗升级边际收益低”和“增加治疗冗余”的理由，需要明确条件。
4. **地图论证还薄弱**：写出了标记编号和路线意图，但未见本轮到r3之间执行路线可达、联合占点或投送合法性实验。现有计划不能冒称已验证可达。
5. **Teach建议不是已完成实验**：集中/分散、Dropship比较均未得到实测赢家；“作者保留原案”与“实验证明原案优越”必须分开。
6. **收益与代价的解释不足**：剩余90气、继续支持原路线的理由仍较概括；允许保留预算不代表解释已经充分。
7. **赛前与战中修订边界不清**：失效触发器出现“增加支援单位/调整升级”的表述。读稿保留原文，后续需区分赛前改表、战中改行动计划和下一局经验，不能把它直接当战中改军表指令。

这些是当前中间草案的发现，不是最终审核结论；未宣称策略改善或完整功能通过。

## 原文与逐步证据（可展开核对）

### r1 作者提交原文

接受审计结论（证据121/122/129/133）：候选合法、花费580矿/110气、槽位Core 3与Support 1已用、Elite容量未用、剩余1420矿不可转换。据此采用该基线并写入初步Plan：以Marine小×2+Marauder小+Medic小为核心步兵群，Barracks(Tech Lab)/Academy/Armory提供槽位与后续升级入口；获胜路线为Hold Position标记控制（第2轮起计分，中立/己方1VP、对方2VP，领先10+立即结束），目标VP时间表为条件化意图而非已获VP；对手仅知Kerrigan's Swarm阵营，反制条件化。剩余1420矿留待后续按真实成本补足到2000矿，本次不虚构花费。

[完整军表与Plan原件](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/bdde1c645cec0c3dee138d8168cffd460db758d94003c0016bf1b092060d7e33.json) · [Native审计原件](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/92703537ea0d29a0c0f7e6f0315fa23c4fc8bccc268e282333f0a79086f2efc1.json)

- 请求1：[实际prompt](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/764d690fd61a9057dae4d10cd368c0cc273c187bad518841226fa781fc170d50.json) · [实际回复](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/aa89eb4609ab044d0e59246c1ff1a0939c1590d9c0f496aca7909b135513656c.json)
- 请求2：[实际prompt](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/6f81c3c2830cbc028b7614087e9750e861c40b6b509730b5e0d104c02e3afe35.json) · [实际回复](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/2d086acc08720ad135418baea0923b0b06194163a9f7c76429dba47b46db3460.json)

### r2 作者提交原文

采用Builder分支9作为本轮结构化修订：Marauder large+Kinetic Foam、Medic+Advanced Medic Facilities、Goliath small、第二Medic small，矿花费580→1110，向2000目标推进530矿，保持Plan步兵群核心与标记控制路线。拒绝分支0/2（重复Medic升级、缺Goliath反重甲支点）、分支3/5（无Goliath或Marauder升级分散）。气花费110不变，保留90气因现有卡牌已覆盖槽位需求且未选卡牌边际收益未超过机会成本。

[完整军表与Plan原件](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/319aa373ebdcf177c347073bd0b648219e0312bbac033ac1e0857e0de4bd287c.json) · [Native审计原件](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/0edb816f7076498ae068c265b74472a3a0edb4e3e543703c2faf192f6f17b169.json)

- 请求1：[实际prompt](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/f6c3ffc70f2aea93118b1ea62422db9983e05e9c5a8a7385102dc8b45bd0f7a4.json) · [实际回复](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/a56f495521eba8cfd910b76ae9f6d79bd82521eb9722ecaee6a0fd180b010062.json)
- 请求2：[实际prompt](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/3c6c1eeda496c23bcdb2065a04c38a0fb17f0c46449d47ad7611251d9976794a.json) · [实际回复](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/78bceb56570bb9480d354be7bf5488ccf91777989ac96f899882f5cdb405a9a4.json)
- 请求3：[实际prompt](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/449cbeaf34a4a47a67b2d019b11e1bb6c24375cdc1087a30147ef6f36e2c2a7f.json) · [实际回复](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/e9814996ba1c9b698cf7225ef5c62ebbe3fcfe6a990cec6e221c7aae283d9499.json)
- 请求4：[实际prompt](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/00ef03381d1017b662cd983409de8c9ba5f0c1ed7aa382ba89e50b127a1bc17e.json) · [实际回复](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/1acc9f6a56e626994bdbe23cde97d217a1cd48242eded17e039ae00a50f1bfbc.json)

### r3 作者提交原文

采用Builder分支9（compound:2a31f1a9dd464c06de1a）作为本轮结构化修订：矿花费1110→1410，向2000矿目标推进300矿，气花费110不变。该分支保留Plan的步兵群核心与Hold Position标记控制路线，同时用Marauder反重甲升级与三Medic治疗冗余强化第2-3轮争夺中立标记(5)与己方亲和标记(1、3)的存活能力。拒绝分支0/1/3/4/5/8/10/11/12/13/14/15/16/17/18/19/20/21/22/23：这些分支重复给第二Medic加Advanced Medic Facilities（同一升级在多个Medic上重复，边际收益低于Marauder反重甲升级），或缺少Goliath反重甲支点，或把升级分散到多个单位而削弱核心输出。拒绝分支6/7/9：这些分支给Marauder叠加Laser Targeting Systems+Veteran of Tarsonis或给Medic叠加Stabilizer Medpacks，但矿花费1410与分支9相同而缺少Goliath反重甲升级，或把升级集中在单一单位上降低冗余。保留90气：当前三卡已覆盖Core/Elite/Support槽位需求，未选卡牌（含Dropship）的边际收益未超过其机会成本；Dropship的Ready For Dust-off虽提供远端投送，但需要具体地图几何验证>10"合法放置点，且当前Plan的集中控制路线不依赖分散投送。早期Teach的Dropship vs 加Core/Support步兵比较保留为optional_probe，不作为本轮release-blocking事实。剩余590矿待后续补足到2000矿目标。

[完整军表与Plan原件](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/7b371ebc54f10d67a4d2171b6b832e77c4b4b85852185fc1996f6b8e7fbeedf9.json) · [Native审计原件](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/efd27ba5e48eabecdf8aa04b501ebcd1f51c1dc339e4d8e34b467b779310a755.json)

- 请求1：[实际prompt](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/dd395a4f499e06929a46359c98f155c0549a446bf33f08e12cc44806de5ba37b.json) · [实际回复](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/c9c1c2e197f8c4650eada1cfb3c9c70e7266afe87ee34bbcf5424a7b97b77df4.json)
- 请求2：[实际prompt](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/0f0b7346e83eefc02b404fb17aea4b3d24d7023d66a43d7fd60813e2d90f655a.json) · [实际回复](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/2fbe8f297af88bfcb22415cfca1dafab86cde950d4a11d7a5049cd9de90b9ddf.json)
- 请求3：[实际prompt](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/fd8e8ac101fe1b5a8ab499372105254a5ea57228fd243192aacffb819e1461cf.json) · [实际回复](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/3229b8a92011c82786f5698f3d261f2c96ae952bea1eeddeff1a979d4f7f96b0.json)
- 请求4：[实际prompt](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/0096709948a9ad729c9fb8cbdeb0d5a198768efc5a30bc2a23cadb0f85520e45.json) · [实际回复](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/c5650caffa23c5eaa3e6acd368153477a44df22285ddd7962ae4827a66f021bc.json)

### 第1轮Teach原文

已读当前Plan的scoreRoute、deploymentConcept、两条对手假设、两条反制与VP落后触发，以及Kerrigan's Swarm阵营卡与Hold Position计分权威。当前最值得比较而尚未充分比较的取舍是：在对手Kerrigan's Swarm可经Omega Network在任意地面放置Omega Worm、且Creep可提供BUFF Speed/PRECISION的条件下，我方是否应把“紧凑步兵群集中守中线/己方亲和标记”作为默认姿态，还是采用“分散占点+局部集中火力”的默认姿态。Plan现有反制只覆盖近战分割与远程对射，未比较分散占点对标记控制收益与队形被分割风险之间的权衡；这是策略判断而非事实冲突，故以investigate提出条件化比较，不要求整场模拟，也不强制改军表。

[完整Teach结果与证据引用](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/1d8acb4caeca6f6ec8136ff83f6317b403d3e4e8ecbac8000e8c73f795f069a6.json)

建议备选：
- 默认紧凑集中：以Marine射程与Medic支援维持队形，先确保1、3、5中至少2个标记，再机会性争夺2、4。
- 默认分散占点+局部集中：以Marine×2分向1/3/5，Marauder与Medic作为机动支点，遇敌接战时局部集中火力，牺牲部分队形紧凑度换取更多每轮标记VP。

推翻/支持条件：若在固定场景（同一地图、同一初始部署区、对手为Kerrigan's Swarm且使用Omega Worm/Creep机动）中，分散占点姿态在对手近战突入时导致单位被逐个清除、实际可控标记数不高于紧凑姿态，则支持保留紧凑默认；若分散姿态在相同对手反制下仍能稳定控制更多标记且损失不显著高于紧凑姿态，则削弱“紧凑为默认”的假设。两种结果分别改变deploymentConcept与counterResponses的默认姿态选择，而非军表本身。

### 第2轮Teach原文

已读当前Plan的scoreRoute、deploymentConcept、Marauder/Medic/Goliath/第二Medic用途、两条反制，以及Barracks(Tech Lab)与Dropship的冻结规则正文和当前Builder审计。当前军表合法、矿花费1110/2000、气110/200，但Plan的获胜路线与部署概念存在一个尚未比较、决策价值最高的取舍：890矿的补强方向是继续堆Core/Support步兵以扩大标记控制人数，还是用Dropship的Ready For Dust-off把Reserves单位投送到远离敌方10"以上的Faction Indicator处，从而在对方亲和标记(2、4)或中立标记(5)上形成第二控制点。Plan的deploymentConcept明确写“后续补足890矿时优先增加Core/Support单位以扩大标记控制人数”，但scoreRoute又依赖机会性争夺对方亲和标记；这两条在“单点集中控制”与“多点分散控制”之间没有做过条件比较。Dropship的规则正文已读：40气、Core1/Support1槽位，Strap in!可把未交战地面单位退回Reserves，Ready For Dust-off可在Movement Phase设置一个距任意敌方模型>10"的Faction Indicator，回合结束时从Reserves部署一个地面单位与其底盘接触。这给出一个可检验的局部场景，而不是整场模拟。建议作者在后续总体规划中比较：(A)保留现有三卡+890矿继续加Core/Support步兵，维持单点密集控制；(B)加入Dropship（气110→150，仍在200上限内），用Reserves投送在远端标记建立第二控制点。相同条件：同一Kerrigan's Swarm对手、同一Hold Position标记布局、同一6单位军表其余部分不变；变化因素仅为是否加入Dropship及其投送使用。支持A的观察：在固定场景中，单点密集步兵群能在第2-3轮稳定控制标记1、3、5且不被近战分割；支持B的观察：在固定场景中，Dropship投送能在第2轮末前让一个地面单位在标记2或4上形成控制，且不因分散而丢失己方标记。推翻A的条件：单点密集在对手近战分割下丢失己方标记；推翻B的条件：投送单位在到达后一轮内被清除或无法在标记上保持控制。两种结果分别改变的选择：若A成立，作者可保留“优先加Core/Support”的补强方向并说明Dropship的机会成本；若B成立，作者应把Dropship纳入候选并重写deploymentConcept的补强优先级。这是作者判断，不是要求最优或强制购买；Dropship的槽位与气成本已由冻结规则与Builder菜单支持，但实际投送可行性与标记控制几何仍需在具体地图场景中验证。

[完整Teach结果与证据引用](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/66afaf9a51b2e9cc868f8b9f0a8b6b02c554b9091350644ceda32bda9cab11cb.json)

建议备选：
- A：保留现有三卡，890矿继续加Core/Support步兵，维持单点密集标记控制（Plan当前声明的方向）
- B：加入Dropship（40气），用Reserves投送在远端标记2/4/5建立第二控制点，其余军表不变

推翻/支持条件：若固定场景中单点密集步兵群能在第2-3轮稳定控制标记1、3、5且不被近战分割，则A成立、B的机会成本上升；若Dropship投送单位在到达后一轮内被清除或无法在标记上保持控制，则B被推翻。反之，若单点密集在对手近战分割下丢失己方标记，则A被推翻、B获得支持。

## 统计口径

r1/r2/r3表示正式军表＋Plan提交，不是模型请求次数。读取规则、调查规划、工具回交和来源审核会各自产生请求。纠错没有作为新的策略优化轮次计数。所有原始公开请求/回复在上面的链接中，不复制凭据或隐藏推理。

整体：P0–P6完成3/7；Ticket27完成5/6；Ticket23完成33/36；剩余Slice272、248、249、250。本文是r3中间读稿，不增加完成数。

## 补记：第4轮，1590矿与Supply纠正

第三次Teach开始直接质疑：第三Medic的170矿（模型引用的110基础＋60升级）是否应改投输出或Core模型。该170矿是Teach的来源主张，此处不另作新规则验算；完整来源可在原文查看。它提出固定局部场景比较，尚未执行。

作者仍保留三Medic，将此比较标为optional_probe，并采用Builder分支0继续升级现有部队，矿花费1410→1590、气110不变。实际新选择：Marauder增加Veteran of Tarsonis、两支Marine各加Rocket Launcher、第三Medic加Stabilizer Medpacks、Goliath加Haywire Missiles。

同时，损失说明自行修正为“当前军表起始9 Supply（Marine×2各1、Marauder 2、Medic×3各1、Goliath 2）”。这说明后续模型已经读到并纠正该事实；不能因此推断所有事实错误均已消除。

### r4作者实际提交理由

采用已读的 Builder 分支 0（compound:4e5b531e66b0a4093747）作为本轮结构化修订：矿花费 1410→1590，向 2000 矿目标推进 180 矿，气花费 110 不变。该分支保留步兵群核心与 Hold Position 标记控制路线，同时给 Marauder 加 Veteran of Tarsonis、两个 Marine 各加 Rocket Launcher、第三 Medic 加 Stabilizer Medpacks、Goliath 加 Haywire Missiles，强化对 Kerrigan's Swarm 重甲/近战突入的应对。已读分支 0 的完整 candidateInput 与当前军表一致，仅新增上述升级。拒绝分支 1/2/3/4/5/7/11/12/14/18/23（升级集中在 Goliath/Marauder 单一单位或缺少 Marine 反重甲输出）与分支 6/8/9/10/13/15/16/17/19/20/21/22（Marine Combat Shield/Bayonet 或 Medic A-13 Flash Grenade Launcher，边际收益低于反重甲输出）。保留 90 气：当前三卡已覆盖 Core/Elite/Support 槽位需求，未选卡牌（含 Dropship）的边际收益未超过其机会成本；Dropship 的 Ready For Dust-off 需 >10" 合法放置点，属地图几何前提，保留为可选探针。三 Medic vs 两 Medic 比较保留为 optional_probe，不作为本轮 release-blocking 事实。剩余 410 矿待后续补足到 2000 矿目标。

[完整r4军表与Plan](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/ff657ba51401888da824716b9de9d9c6662308e548a7962a346cd6528ca31304.json) · [Native r4审计](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/a12a946ac4114e23efc794bbf0887ec7e321529c63169c1cf6e687376b5693e5.json) · [第三次Teach原件](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/132c9ea13594e02c7af8af925da3cad5edfb168f217af4a5e88d37686479bc4c.json)

### 第三次Teach公开理由

已读当前Plan的scoreRoute、marauder/goliath/medic用途、deploymentConcept、counterResponses/0，以及Dropship与Kerrigan's Swarm规则原文。当前Plan最有决策价值而尚未充分比较的取舍是：三Medic（含三份Advanced Medic Facilities，共+180矿）的治疗冗余 vs 把第三Medic的170矿转向反重甲输出或额外Core模型以增强标记占据。Plan把三Medic写成"维持存活"的生存冗余，但scoreRoute要求第2-5轮持续控制标记(1、3、5)，控制依赖模型占据与输出而非单纯存活；counterResponses/0只写"Medic居中"，未说明第三Medic相对第二Medic的边际作用。这是可用固定局部场景检验的取舍，不要求整场模拟或未来逐轮VP。Dropship的Ready For Dust-off需>10"合法放置点，属地图几何前提，保留为可选探针而非阻塞事实。


## 补记：第5轮，槽位拒绝后自动调整卡牌

作者尝试增加第三支Marine，但超过Core槽位；产品返回Native拒绝，未保存非法组合。后续作者通过同一修订流程，将Armory换成Barracks (Proxy)，并去掉第三Medic的Stabilizer Medpacks。Native最终审计为1720矿/120气、8单位/32模型/10 Supply，r5已保存。

作者公开理由：修正 Core 槽位超限并推进矿目标：以 Barracks (Proxy) 替换 Armory 使 Core 容量 4→6，合法容纳新增 marine_3；移除第三 Medic 的 Stabilizer Medpacks 腾出 30 矿。预计 1720 矿/120 气，向 2000 矿目标推进 130 矿，并增加一个标记控制模型。

这里能证明的是：作者按明确规则拒绝修复了组合，并把表与Plan联合更新；不能据此证明加第三支Marine是最优策略。原理由中的“增加一个标记控制模型”表达不精确：实际增加的是一支6模型Marine单位，不是仅增加1个棋子。

[完整r5军表与Plan](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/e4ab22d3a2d73ba391327ecf1c7b712f43955a78d907708c83eb7585f2859fdd.json) · [Native r5审计](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/29c838251693d3a007ce14a80a44f7b7f621ab5f1a447de96ec974a58366664b.json)


## 第6轮：第一次完成2000矿军表

采用已读的 Builder 分支 0（compound:469cae95e10170f266bd）作为本轮结构化修订：矿花费 1720→2000，正好补足 280 矿缺口，气花费 120 不变。该分支保留步兵群核心与 Hold Position 标记控制路线，同时给 marine_2 加 Combat Shield、marine_3 加 Rocket Launcher、两个 Medic 加 Stabilizer Medpacks，并新增一个 Marine 小单位，强化对 Kerrigan's Swarm 近战突入的存活与反重甲输出。已读分支 0 的完整 candidateInput 与当前军表一致，仅新增上述升级与单位。拒绝分支 1/2/6/8/10/13/15/17/22/23（Marine Bayonet 或 Medic A-13 Flash Grenade Launcher，边际收益低于反重甲输出与存活强化）与分支 3/4/5/7/9/11/12/14/16/18/19/20/21（升级集中在单一单位或缺少 Marine 反重甲输出）。保留 80 气：当前三卡已覆盖 Core/Elite/Support 槽位需求，未选卡牌（含 Dropship）的边际收益未超过其机会成本；Dropship 的 Ready For Dust-off 需 >10" 合法放置点，属地图几何前提，保留为可选探针。早期 Teach 的 marine_3+Rocket Launcher 比较已由本分支实际采纳（marine_3 加 Rocket Launcher），Barracks(Proxy) 能力评估保留为可选探针。

**实际新增**：一支小Marine；Marine 2加Combat Shield；Marine 3加Rocket Launcher；两支Medic加Stabilizer Medpacks。Native审计：2000矿、120气、9单位、38模型、11 Supply。

与初版相比，得分路线仍是集中步兵群争点；主要变化是扩充Marine、增强反装甲武器和治疗冗余。当前看得到单位和配装变化，也看得到作者拒绝其他候选的理由；但多数“边际收益更低”仍是未量化的模型判断。

| 单位实例 | 模型数 | Supply | 配装 |
|---|---:|---:|---|
| Marine（marine_1） | 6 | 1 | Rocket Launcher |
| Marine（marine_2） | 6 | 1 | Rocket Launcher；Combat Shield |
| Marauder（marauder_1） | 4 | 2 | Kinetic Foam；Laser Targeting Systems；Veteran of Tarsonis |
| Medic（medic_1） | 3 | 1 | Advanced Medic Facilities；Stabilizer Medpacks |
| Goliath（player1-branch-a778b39cffc2） | 1 | 2 | Haywire Missiles |
| Medic（player1-branch-9a9a5c9c2009） | 3 | 1 | Advanced Medic Facilities；Stabilizer Medpacks |
| Medic（player1-branch-9a9a5c9c2009-2） | 3 | 1 | Advanced Medic Facilities；Stabilizer Medpacks |
| Marine（marine_3） | 6 | 1 | Rocket Launcher |
| Marine（player1-branch-1a15f2f25a04） | 6 | 1 | 无 |

卡牌：tactical_cards:barracks__tech_lab_、tactical_cards:academy、tactical_cards:barracks__proxy_。

[完整r6军表与Plan](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/2010894352b7861d372535187f56aea157d49eac3dfd2a949ba9d4f29196a540.json) · [Native r6审计](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/226c0cc408d2b69bba3f8427986c99341bd6d2a7cae533e1ea1531efebda9a4c.json)

- 作者请求1：[实际prompt](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/e988780345e27d3e0b45022f36d02258ff20546391d0ae8ebb500f77fd13992b.json) · [实际回复](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/c6cc0b621dd22eae25a0a1e31fe461a02c8b3eca48158a1f2e59aa53c40b71c4.json)
- 作者请求2：[实际prompt](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/64d26df271c1dd16fc2bfb1a869502eca4e2d805b43c707fff7fe6155597d524.json) · [实际回复](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/51aede1263935e5ea82e0f35f681be5a7dc19254ab0bdd0b3aec0a294078a701.json)

**还未完成什么**：六域终审、计划事实一致性与可执行边界检查；没有开始对局，也没有通过实战证明胜率提升。不得把“满2000矿且合法”写成“最终策略已经通过”。

## 第7–8轮：军表不变，补成可讨论的行动计划

**r7**：补缺少的单位用途与80气保留理由，军表仍2000矿/120气。该轮仍没有实测证明不用Dropship更优。

补写缺失的单位用途并补齐资源分配理由，军表与既有策略不变。资源三维度：事实——Builder 审计显示矿 2000/2000（未花 0，余量按 lost 处理）、气 120/200（余 80 气，非强制耗尽）；选择——保留 Barracks(Tech Lab)、Academy、Barracks(Proxy) 三卡与现有 9 单位/38 模型/11 Supply 步兵群；机会成本——已读 Dropship 规则（40 气，Core+1/Support+1，Strap in! 与 Ready For Dust-off 需距敌 >10" 的合法放置点），其远端投送价值依赖分散投送与地图几何，而当前 Hold Position 集中守点路线与既有卡牌已覆盖 Core/Elite/Support 容量，故不以 40 气替换现有卡；Armory/Factory 等仅增 Elite 容量，当前仅 1 个 Goliath，边际低。Teach 的 scoreRoute 2/5/8/11 节奏与「落后≥4」阈值属作者意图，保留为可选探针，不阻塞本轮。

**r8**：对Teach中“得分节奏缺少单位/标记分配”的质疑作结构化修订。新增内容如下：

Hold Position：第2轮起每控制一个中立或己方亲和标记得1VP，控制对方亲和标记得2VP；领先10+立即结束。逐轮前提：第2轮末2VP=控制己方亲和标记1、3（Marine×2与Marauder前推，Medic居中支援）；第3轮末5VP=在1、3基础上增加中立标记5（Goliath与marine_3加入）；第4轮末8VP=机会性夺取对方亲和标记2或4（Marauder+Goliath压制）；第5轮末11VP=维持1、3、5并争取第二个对方标记。条件：对手近战突入时以紧凑队形、Marine射程先手与Medic治疗维持；若第3轮末累计VP落后≥4则转保守守点。以上为作者意图与前提，非已实现VP。

回退计划：触发点：第3轮末累计VP落后≥4，或标记控制受阻。改为保守守点：Marine×2+Medic守己方亲和标记1、3，Goliath+Marauder守中立标记5，marine_3与marine_4作机动补位，确保每轮至少2VP，并以击杀敌方Supply补充VP，避免被领先10+终结。

对应部署／占点部分：与 scoreRoute 逐轮分配同步：第2轮先占己方亲和标记1、3（Marine×2+Marauder前推，Medic居中）；第3轮加入中立标记5（Goliath与marine_3）；第4轮起机会性争夺对方亲和标记2或4；若第3轮末累计VP落后≥4则转保守守点，Marine×2+Medic守1、3，Goliath+Marauder守5，marine_3与marine_4机动补位。

这次属于Plan具体化：给出了谁、何时、争哪一个点和转向条件。它仍是作者提出的条件方案，不是已经通过到达实验或实战得到的分数；是否自洽、是否误用规则正在终审。

[完整r8军表与Plan](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/465881dbac67243d9986710622fb038576fed54449770c2034e83f3578608e4b.json)

### r7实际作者请求

- 请求1：[prompt](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/c4138e5e4f0efa3b082053dd109d8e00cd6c78c949f87b6ef30cf6377106bde3.json) · [回复](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/d522ef3b2110623e50c11c8b785d06a07225dd399c9e4f95dde49c86516cc881.json)
- 请求2：[prompt](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/36a22881e587dec8f38095dd43f0f92e398598a9842c6a662c2322c2cac89166.json) · [回复](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/b30673e4fecf970b4c861e63d811f452882d3e883f4fbfe1bedd633c06eaccea.json)

### r8实际作者请求

- 请求1：[prompt](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/df732d35bdd70a8dfef650669c632aea6e7a87597e1e38dd5fa1141dae73f42a.json) · [回复](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/c18c197abc154e57aec13befb5643818fcbc733a622e1647334942d71fc820c9.json)
- 请求2：[prompt](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/5cc5adbb0da0c32f0cfc80f49b957849b41dcc0d892389b03f95b03842224138.json) · [回复](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/49123a5f3372983923435cf58fde143544160d353aa9bfb1f428df5767973e49.json)

## 截至r8的实际执行量

已有58次真实模型返回，输入5,481,078 units、输出81,174 units。包括读材料、调查/汇总、Teach、修订与纠错；不是58次策略改进。产品尚在终审，统计会随新返回增长。

## 第9轮：审核误读导致的无效修辞循环

实际原句是“共9单位——Marine小×4……”，抽取器却把其中“Marine小×4”编成了全军unitCount=4。Host随后拿它与Native全军9比较，错误要求作者改Plan。这不是军表少了单位，也不是作者不知道总数；责任在抽取主语和工程比较边界。r8→r9已经为相同问题改过一次摘要，r9仍重现，故立即暂停此循环修复。

本次修复只将明确的“单位名称＋规模×数量”按Native对应单位行计数；不会把四支单位的升级或模型数推给整组。真实错误如“全军4单位”或“Marine小×5”仍应被拒绝。修复不要求作者重新规划，也不抹去旧误拦。产品验证结果另附，不能把修复测试当策略改进。

[完整r9军表与Plan](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-X8V3LP/workspace/decision-workflows/decision-95de3c52-7ce9-4e6d-9d9e-831546234b07/artifacts/f763a970aa868dfa1b9631653bcd7ec328dbee9e0f36f3a71a6917da7af972ea.json)


## 最终生成结果与阅读建议

同一产品工作流最终停在r9、ready_for_release；六域审核已汇合，没有活动/阻塞任务。军表从r6至r9未变，Native仍为2000矿、120气、9单位、38模型、11 Supply。Supply为Builder编成汇总，不能直接代替某回合Supply Pool或可进场上限。E235修复已用实际保存回复自动本地重判并续审，未增加Plan10，也未为计数误拦重买作者回复。

正式Plan接受/开局尚未执行。六域审核准出表示当前事实审核与流程要求完成，不表示实战胜率提升。`strategyImprovementProven=false`；条件性比较以reviewed_optional_retention结束，实验未启动，不能当作“替代方案已被证明更差”。

建议讨论三件事：

1. **初始偏好是否被充分挑战**：紧凑步兵群从第一轮保留到最后；后续主要扩军与强化同一路线。
2. **三Medic与80气余额的机会成本**：有公开理由与合法性数据，但没有实测两Medic/投送等替代方案更差。不能只凭表完整就说Teach论证很强。
3. **地图计划的证据深度**：已经写出单位、标记、轮次和转向条件；本轮未完成联合到达/火力场景实验。这是可执行时进一步查证的计划意图，不是已验证到达保证。

### 最终调用量

按唯一replyRef统计119次付费返回：策略作者34、调查规划5、事实汇总1、终审63、局部Teach16。输入10,286,043 units，输出114,911，输入缓存命中3,650,560；119次请求不等于119轮战略改进。按仓库2026-09-14冻结低谷价计算约USD1.0752（非实时价、非服务商账单）。模型回执latency累计约18.1分钟，不是包含本地计算、停点修复的墙钟总时长。

这次的工程错误：未知对手源合同、输出Schema容量、精确重复候选编辑、具名子集计数误拦均单列在E233/E234/E235报告中。真实非法Core槽位候选则由Native拒绝后，作者自行换卡修正。应区分这两类修正，不能把开发修bug算成模型自主策略优化。


## 后续只读复查：准出不等于所有章节同步

详[已知/未知对照与入口分析](ticket-27-slice-272-open-vs-unknown-roster-analysis-2026-11-06.md)。r9的reinforcementPolicyText仍写“后续补足410矿”，lossConsequencesText仍写两Marine/9Supply，激活表漏新增两Marine。前两项是当前事实过时，终审漏检；尚未修改原Plan，不能直接作为已完整同步的对局计划。预算菜单仅提供加单位/升级/改规模，不能把此菜单的选择当作已比较删改换卡。
