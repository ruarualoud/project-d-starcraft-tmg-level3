# T27 / S272 P3：有限联合到达验证的工程合同（E109，设计待实施）

## 具体需求与现有证据

原D r25/draft `2845eed187ce3b2a5db49fcf14d66cc072200723cd87bffaeb588b188fa11fe1` 的作者结果 `71d2e7ce…` 保留“四支Marine在第二回合同时到达并控制marker1/3”为必要未证前提。地图复审 `8229805e…` 和连续性复审 `c55e5c4b…` 均指出联合状态缺口。当前军表合法并不证明此计划空间可行。

已完成的单单位查询可作独立路线参考，不重跑：它们来自各自假设分支，不能拼接成一个联合状态。现有 `mission_marker_control` 支持同快照多单位控制查询，但不证明到达这个快照的历史。普通 `native_action` 不得跨当前回合，不能用它偷偷代替新增时序能力。

这是新流程的P3能力缺口，不恢复旧大上下文调查。本文件仅为设计，没有新增工具、原生回执或授权事实，也不改变D的通过状态。

## 要验证的主张先由作者确定

- 作者确定哪些具体单位必须去哪一点，以及检查控制权的准确时点；“两点有人控制”不能由审核擅自扩大成“四支全部到位”。
- 当前作者明确保留了四支联合前提，不能由Host替它改成两支以便通过。
- 行动顺序、目标分配和用于队形搜索的意图属于提案。规则、花费、可用动作和最终控制结果属于工具事实。
- 无对手干预条件必须显式，不能把可行性证明解释成实战能守住、必然得分或优于另一军表。

## 接口与职责

|生产方 → 消费方|交付内容|边界|
|---|---|---|
|策略作者 → 方法规划|当前候选与地图身份；有限单位集合；单位到目标点的分配；检查时点；行动安排/可选次序；条件与决策用途|缺分配或时点就返回作者，方法角色不能替选主力或得分路线|
|工具注册源 → 方法规划/参数修复|统一的参数、事实范围、有限资源界限和Native前置要求|登记、实际执行、来源解释、冷恢复均用同一合同；不能只增加prompt描述|
|方法规划 → 确定性执行器|已有来源绑定、明确单位/目标/意图、有限时序和搜索界限、对手只合法pass/阶段选择的假设|禁止整场自由模拟、攻击/伤亡实验、调整军表、瞬移、替换起点、修改地图或凭空补资源|
|执行器 → 事实存储|同一共同分支的逐步Native动作、资源/阶段、队形和最终控点原件；所有失败与未探索情况|不合并独立分支位置；其他单位位置/生命状态不变；资源/激活重置仍服从Native|
|事实存储 → 汇总/来源审核|限定条件下找到的行动序列，或具体非法步骤/有限搜索未找到；完整来源与范围|未找到不是不可行；到达不是控制；控制不是已经结算得分|
|结论 → 原作者/父级审核|原必要问题的回答范围及剩余缺口|作者改Plan/改表/保留并说明条件；Host不代做策略、不自动发布|

## 必须共用的实现

现有落点为 `pregame-single-unit-temporal-v1.mjs`、`pregame-scene-laboratory-v1.mjs`、`roster-workflow-laboratory-v1.mjs`、`roster-tool-proof-scope-v1.mjs`。需要抽取可共用的时序执行内核，保留旧单单位入口的语义，不另造Rules或以合成单单位冒充群组。

新增联合入口必须覆盖：产品端口/能力目录、参数验证与绑定、合法动作筛选、共同状态目标检查、结果范围、读取投影、失败归属、缓存键和冷恢复。现有单单位批次准备复用不能直接当作联合结果缓存。

Native负责进场资源、阶段许可、底盘与路径、连续性、单位Supply和控制权。确定性编排仅探索作者指定的有限参与者/行动安排；不加策略评分或强行规定两支一组。

r26已声明卡牌移动/部署能力用途。若实验依赖这些能力，必须由作者明确选定，再按Native真实能力、时机、支付与次数检查；不能因旧单单位工具只枚举deploy/move/run而静默漏掉，也不能因Plan新增描述就宣称已测试。无对应执行能力时单独返回该缺口，不进行无限自由能力组合搜索。

检查时点必须绑定当前任务的原生生命周期。仅在第二回合某时刻进入控制范围，不等于第二回合结算时占点；接口必须区分二者，不能靠模型自行补推论。具体字段应由实际Native契约导出后定稿，不猜阶段名。

先后手沿已有概率分支机制处理，不随机抽骰。不同先手分支各有完整共同历史；不能把不同分支的有利结果拼成一份“必然成功”。

## 四个最小交付物与定点验收

1. **能力和参数合同**：同产品明确接受有限联合问题；单单位入口仍明确不能证明联合；非法范围在调用前返回原负责角色。用当前D主张复现缺能力，不发模型。
2. **真实共同状态执行**：同Native冻结材料下验证一个由作者/明确标注的工程夹具提供的行动安排。记录每步合法性与最终同状态控制；检测独立分支拼接、底盘重叠、资源争用、其他单位被改变、时点错误。工程夹具不冒充模型决策。
3. **产品回交及冷恢复**：实际工具原件→来源读取→限定结论→原作者输入→父级必要问题。保存/重开不重放已完成Native；失败仍为失败，部分结果不被标完整。
4. **真实D采用**：工程门通过后，原作者/方法角色沿同产品选择具体安排并调用；最后实际修改或有依据保留Plan。记录脱敏prompt、工具原件、改动原因；不以工具GREEN代替D准出。

以上是S272内工作单，不增加Ticket/Slice分母。已通过旧门复用；只跑因本次共用内核/接口改动实际受影响的门一次。若没有具体实验输入或确证共享能力需求，先停在作者/接口设计边界，不凭手写目标强行演示成功。

## 本次状态

设计已记录；四项均未实施/验收。原D r25继续完成已派发的当前审核，不新增联合实验。正式产物3/7，T27 5/6，T23 33/36，相关剩余Slice 272/248/249/250，新对局0/12。

## 源码核对后的具体接线边界（2026-11-02，只读调查）

本节记录实际源码与原D r26草案核对结果，不是工具实施、运行验收或联合可行性证明。未调用Provider、未执行Native、未改D。

### 真实需求仍需作者补齐

r26草案原件：`build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/2a541123e641bda3429da87782131f6e16703d30c4d3bb0d4bd094209ad7eee4.json`。

- `openingDeploymentSchedule`为null；`deploymentConcept.activationOrder`仅列Marine1、Medic的movement，没有四队分配、完整次序或控点检查时点。不能由Host补成“两队去1、两队去3”。
- `scoreRoute`明确目标是R2起控制marker1/3，并披露单单位见证不证明联合控制。`deploymentConcept`提及四支small Marine和两支small Marauder集中两点，但哪些必须参与可行性证明仍需作者明确。
- 已选三张卡：Barracks、Barracks (Proxy)、Barracks (Tech Lab)。r26新增Go! Go! Go!和Armed and Ready用途，只是模型提案，不是已执行证明。

### 可以复用的原生能力

|需求|实际实现与位置|实施要求|
|---|---|---|
|同状态控点|`packages/online-agent-session/room-backed-spatial-rules-query-adapter-v1.mjs:322`调用inspectOfficialMissionMarkerControlV2；unitIds只是focusedUnitIds，allCompetingUnitsIncluded=true|一次查询所有目标点，保留完整双方单位；不能过滤掉非目标竞争者|
|争夺资格与控制权分离|`packages/rule-atoms/official-mission-marker-control-kernel-v1.mjs:372`产出contestingUnitsBySide、supplyTotals、nextControlSideKey及原因|每个指定单位是否符合条件，与每个目标点谁控制分别记录；两者不可混用|
|原生回合控点时点|`packages/product-composition/official-current-product-match-runtime-v1.mjs:498`在cleanup先生成determine_current_product_mission_marker_control，随后开放任务结算|若作者要求R2结算时控制，观察边界为R2上述原生控点动作执行后、同回合score动作执行前；不能在R2 movement首次靠近时提前成功|
|任务计分|`packages/rule-atoms/official-standard-mission-runtime-v1.mjs:872`按真实roundProgress开放score；applyScore在:970更新分数/任务标记|到达工具不额外预测未来VP；R1为跨轮必须执行的原生任务生命周期仍须保留，不能手填得分或跳过生命周期|
|额外移动|`packages/product-composition/official-relocation-family-adapter-v1.mjs:173`编译Go! Go! Go!为extra_move；domainFor在:477提供resolve_relocation_ability及真实参数域|只接作者明确允许的卡/能力，使用实际domainId、definitionId、sourceInstanceId和Native几何参数|
|侧边进场|同模块:192将Armed and Ready编译为non_entry_edge_deploy；:470提供合法edgeSide；:1289重新验证当下domain及参数|不得拿普通entrySegmentId代替侧边，也不能忽略敌方距离、激活与本轮使用限制|
|能力队形求解|`packages/online-agent-session/legal-formation-search-v1.mjs:3515`已有relocationAbilityCandidates；:2814组装真实placements和extra_move路径|复用space.solve_formation，返回参数再经Native instantiate/apply，不添加第二套摆放规则|
|共享卡牌次数|`packages/product-composition/official-relocation-family-adapter-v1.mjs:1307`核source card ready后改为exhausted；:1360记录activeAbilityUseHistory|联合分支共享卡牌状态。同一张卡不能在四个独立子分支里各用一次后拼成共同结果|
|阶段及先手|`packages/product-composition/official-current-product-match-runtime-v1.mjs:675`起按原生end-round/refresh/initiative推进；已有单单位工具枚举initiative分支|复用概率分支内核；分支各自完整，不随机抽一次，不把不同先手路径的有利片段合并|

上述是当前实现事实，不是本轮重新核对官方规则或声明这些整条链已通过新验收。

### 现有单单位工具为何不能直接换一个units数组

`pregame-single-unit-temporal-v1.mjs`目前只允许指定unitId的deploy/move/run/hold/finish_activation及原生生命周期；它不放行resolve_relocation_ability。查询在该单位出现在contestingUnitsBySide时保存到达见证，另以sideControls记录是否真的控点。故原witness_found不能解释成已控制，更不能解释成四队在同一时点控制两点。

其搜索按“找到单个目标见证”提前终止。联合工具须另定义同一个终点谓词，不得把旧成功条件套到多个单位上或从独立结果汇总为共同成功。搜索边界与未知状态保持原义。

### 参数草案与交回规则

以下为待实施合同，未登记为模型可用工具：

1. 来源：原有base/stateRef/contextRef绑定；同一军表、地图、任务和初始Native状态。
2. 作者提案：有限participants，逐unitId绑定目标markerId与起点；明确activationOrder/允许的先后分支、各单位formationIntent；明确允许的源卡/能力。不得默认全体单位、自动使用全部能力或自动选择卡。
3. 观察目标：`arrival_snapshot`（明确回合/阶段的共同位置及控点查询）或`native_control_checkpoint`（指定回合原生mission_marker_control_determined事件后的状态）；两者不可互相当成功证据。具体公开字段实现时须从注册合同统一产生。
4. 有界条件：throughRound、maximumStates及动作/候选界限；对手只执行已声明的合法pass/phase选择；只保留原声明单位的运动，不模拟攻击和整场对局。
5. 结果：共同终点、逐单位目标资格、逐点控制、完整同分支动作及共享资源变化；initiative条件分开。找到路径、有界未找到、原生错误、缺能力、被中断分开返回。
6. 参数缺失→方法/作者；不支持能力→具体工程缺口；Native拒绝→保留该路径失败并按已有有限提案继续；无见证→带搜索范围交作者，禁止改写为不可能；谓词成功→来源审核及作者选择，不能自动批准Plan或战略更优。

### 对工程验收的具体影响

在原四项交付物内补充三个实际失败注入：同卡在第二单位已耗竭、早到但R2控制检查未满足、资格存在但控制权仍不属于己方。均应从同Product接口执行并验证保存/冷恢复，不伪造Native结果。单单位旧门不因设计文档更新而重跑；新实现若抽取共用内核，再明确列实际受影响部分。当前尚未运行这些新门。

后续实施可直接复用既有能力执行和队形求解；新增工作集中在有限共同时间线、精确完成谓词、合同注册与回交。新增范围确认未收到答复前，不注册新工具或执行联合实验。


## 2026-11-02 授权后状态更新

用户已明确批准新增有限联合工具。历史“待授权/未实施”仅代表此前状态。当前实施、逐门证据、原生结果、停止边界和余项统一见 ticket-27-slice-272-bounded-joint-arrival-implementation-e109-2026-11-02.md；完整交付1/4，Native及若干局部门通过，产品父覆盖余门停止，未调真实D。
