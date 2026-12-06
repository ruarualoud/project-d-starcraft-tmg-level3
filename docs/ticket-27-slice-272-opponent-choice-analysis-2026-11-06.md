# C的三Medic、D的四Marine，以及Goliath取舍

2026-11-06。只读核对实际提交历史与最终Plan，未重新调用模型。以下区分“模型公开理由”和“这些理由能证明什么”。

**核心发现：对手分析出现得较晚。C在r8完成主军表、r19才把泛化对手改成具体Zerg参考军表；D在r20完成2000矿、r25才补完整的Protoss假设和反制。因此，有真实选择差异，但不能把差异全部解释成针对对手优化的结果。** 这不等于证明模型之前从未读过对手；它说明实际提交理由与Plan没有形成充分、可追踪的对手→需求→候选比较→选择链。

## C：为什么三队Medic

模型最终逻辑是：Zerg轻型单位多，争点与连续伤害会消耗Marine模型；治疗可以保持模型数量、火力和标记争夺能力，第三队提供覆盖与冗余，避免第一队Medic损失后支援断档。最终部署写三队Marine分别受Medic支援。

但过程不完全是“三条战线→计算需要三队Medic”：
- r4明确因“单Medic是单点故障”增加第二队。
- r5、r6继续以强化持续作战、反虫海和冗余治疗为理由补齐所选Medic分支。
- r7已经承认“三队满配Medic支援两队Marine”的冗余没有比较过；随后缩一队Marine。
- r8才增加第三队Marine并达到2000矿，最终形成三Marine/三Medic。
- r19才把泛化的车辆/虫海假设改成当前参考军表的Roach、Queen和轻型虫群，未同时改变该军表。

**评价：有可理解的治疗策略，但第三队的边际价值没有论证充分。** 没有证明第三队能多覆盖哪些有效治疗窗口、实际CP能否支持、能保存多少有效火力/控点能力，以及这些收益是否优于换一队进攻/占点单位。不能替它补成“精确计算后选择三队”。

## D：为什么四队小Marine

模型公开理由主要是增加独立争点单位，而非继续扩大一队：
- r10明确比较“小队新增”和“扩大已有队伍”，认为新增小队带来更多模型及一个独立争点体；这是一次真实的选择论述。
- r13经历Core容量约束，先加Barracks与Marauder。
- r16选合法复合候选，同时增加第四队Marine与第二队Marauder，用于争点与反装甲。
- 最终Plan把四Marine集中在点1、3，保留第二路线的条件；没有给四队分别设置完整角色。
- r25才补Stalker的Blink/Path of Shadows、Zealot接近、Adept射击、Sentry护盾/力场等对手假设，军表不变。

**评价：小队化的通用占点逻辑比纯“填满分数”多一步，但针对Protoss的选兵依据仍偏弱。** 没有证明四个小队相比大队，在面对力场切割、Blink转点或Adept压力时净收益更高。不能把“四小队善于绕力场/牵制Blink”当成它已经提出并验证的理由。它最终集中守两点，也没有充分兑现四个独立单位的多点机动价值。

## 两组如何取舍Goliath

|比较点|C：两台Goliath|D：一台Goliath|
|---|---|---|
|最终用途|对付Roach/Queen等装甲、多伤威胁，避免它们赶走Marine|支援Marine，提供额外反装甲；反空只作未来条件|
|其他反装甲单位|没有Marauder，双Goliath承担较多专职责任|已有两队Marauder，Goliath是补充|
|保留第二台的理由|反装甲冗余，损失一台后仍保留答案；代价是第二台占矿、Supply、Elite容量|没有选择第二台；优先保留四Marine与双Marauder|
|实际生成过程|双Goliath在早期初表就已存在；针对具体Roach/Queen的表述后来补入|r19加Tech Lab与Goliath；r20配升级恰好补到2000矿|
|有效替代比较|Marine/Marauder替代被提出，但最终保留/延期，没有证明双Goliath更优|当时局部候选中Marine/Marauder追加受槽位限制，Goliath升级分支可补满；这不是全局替换比较|
|能否据此判胜|不能|不能|

D在r20明确说，该Goliath升级方案是“当前有限候选页唯一补足2000的合法分支”；这是局部建设约束，不是“针对Protoss最优”。C说第二台保留了对装甲答案，这个机制有意义，但没有把第二台换成Marine/Marauder后失去和获得多少能力比较清楚。

## 归纳

- **实际偏好不同：** C选择治疗与反装甲冗余；D选择独立计分体数量与Marauder反装甲，Goliath作补充。
- **有战略理由，但有强弱之分：** “别让唯一治疗/反装甲单位损失后能力归零”“新增一个独立争点体”是有内容的；“没有证据证明别的更好，所以保留”“正好能补满”不能单独证明针对性。
- **目前更像先构建通用方案、后补对抗论述，尚不足以证明围绕不同对手进行了强策略优化。**
- 准出允许模型作不够优秀但事实诚实的选择；不应重新让事实审核器逼迫选优。若后续要改，应增强建设时的对手需求与替代比较，并在复盘中验证，而不是增加无限审核。

最值得观察的三个具体问题：C第三Medic是否有独立且经常可兑现的支援用途；C第二Goliath的专职冗余是否值得其机会成本；D四小Marine是否实际获得多点/调度优势，还是最后堆在两点。

## 原件

- [C完整军表与Plan及提交历史](../build/slice272-four-plans-readable-t1RiwV/C-public.json)
- [D完整军表与Plan及提交历史](../build/slice272-four-plans-readable-t1RiwV/D-public.json)
- [四组可读版与总体对照](ticket-27-slice-272-four-ready-plans-comparison-2026-11-06.md)

## 补充核对：首轮已经知道对手，后续没有持续使用

2026-11-06，按用户追问只读核对首轮输入、公开回复、首次提交输入和最终Plan；0模型/测试/对局。

- C与D首轮 question 均明确指定对手；frozenParticipantSource 为 status=read，value包含对方具体单位、规模和选定升级，并非只有检索目录。
- C首轮实际回复准确列出 Zerg Swarm 的 Kerrigan、Queen、Hydralisk、Roach/Zergling变体；D首轮实际回复准确列出 Daelaam 的 Artanis、2 Stalker、2 Zealot、3 Adept、2 Sentry。
- 因此不能称为“到r19/r25才知道对手”。这些版本是终审指出缺口后，才把具体对手写入/修正到Plan。
- 首次实际提交r1的后继作者输入主要为Builder事实、局部调查、前次决策和草稿，没有继续以 frozenParticipantSource 直接携带对手正文。原证据仍在目录可查，不是存储丢失；也不能仅凭这个输入摘要断言所有后续请求都没读过对手。D r2已出现“没有已送达证据支持具体对手类型”的公开理由，与首轮已知事实脱节。
- 初始两组均以3大Marine、2Goliath、Raynor、Medic作为待审骨架，恰与同一己方实验参考表一致。说明开局选择没有显示明显的对手差异；参考表造成锚定是可疑因素，尚未做因果对照，不能直接判定为唯一原因。

**结论：初始信息没有漏给；可确认的工程缺口是角色交接没有稳定携带已知对手上下文，策略流程又把针对性落实推迟到了终审。** 模型在局部审表/预算处理中没有充分利用已知对手，不能全归因于模型能力，也不能把审核后补写算成最初针对性选兵。后续若修，应让战略决策角色持续收到紧凑的已知对手事实，并在构建时把具体威胁/得分需求与选兵依据连接起来；不要求每个工具角色塞入完整历史，不新增无限优劣审核。

### 本次核对原件

C artifacts目录：../build/slice272-resource-author-c28-hRrUeR/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/
- 初始实收输入：0c1cbacaf37f17362071913287242ed0abb0ffa2576d3258ddf98740602fce32.json
- 初始公开决策：07ad98d102b8ec1eabdbfb2eaa00c689c817e280230e36cca07193c406a4566e.json
- r1提交者输入：7a4c22cb4af1cbf5cd74485d1b489b2047ccd71623435f8182374d4363f4e802.json

D artifacts目录：../build/slice272-provider-convergence-e158-zB9Dje/deepseek/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/
- 初始实收输入：04200f2d8e67fb7e16c5683209643898763f81986917160ccbd4e69b35a44fdf.json
- 初始公开决策：414f5219b48be6010f62d6f8d5006923e60414edc45a90bc3276e6e223b86123.json
- r1提交者输入：514832f2f22e8163944ddd7c994b29ffe9f86446610fc63a0a6ed165b3a7fb1b.json
- r2提交者输入：8881a780363989fa7089a8ac0ac0610f1a75bbd0945924880b2cb241420efb20.json

### 最终计划的实际区别

|组别|主线|对手应对|受阻后|理由与不足|
|---|---|---|---|---|
|A2 Plan3，固定表对Kerrigan’s Swarm|Marauder前推中立点，Marine/Medic守己方，安全时争敌方|占位限制Worm落点、落地当轮清除、清Creep源|缩至己方并集中击杀|在固定表内用治疗和机动维持计分；地图几何未读，路线是条件意图|
|B2 Plan8，自写表对Kerrigan’s Swarm|大Marine借Proxy侧边进场争己方点，其他部队推进，敌点机会性争夺|Marine/Goliath火力网应付伏击，Medic维持交换|保己方点，增加击杀Supply收入|侧边部署、双反装甲和支援有分工，但行动列表只列5/8单位，未完整说明多线配合|
|C Plan27，自写表对Zerg Swarm|三Marine争1/3/5，三Medic支援，双Goliath清重目标|轻型虫群交Marine，Roach/Queen交Goliath|集中Marine/Medic，先取得局部火力优势再争点|持续作战偏好明确；第三Medic、第二Goliath机会成本未证明，联合控点仍未证|
|D Plan31，自写表对Daelaam|四小Marine与双Marauder集中己方1/3点|Marauder应付装甲，Goliath补火力，Medic维持|两点不能到/守时转击杀；有第二路线证据再分兵|强调独立计分体，但因第二路线未证选择集中，四小队多线优势未充分落地|

A2/B2/C第2至5轮累计目标分别为2/5/9/13、2/5/8/11、2/5/8/11；D为2/4/6/8。全是作者目标，不是概率预测或已实现VP。四份均未充分量化对手同期得分与拒分方式，不能仅凭自身累计分数断言胜利。
