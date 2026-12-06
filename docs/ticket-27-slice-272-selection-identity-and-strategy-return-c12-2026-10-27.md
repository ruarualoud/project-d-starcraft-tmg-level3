# T27 / S272：消除配置假冲突，实验先回答策略选择

## 范围与结论

本项属于新流程 P1/P3 身份合同、P2/P5 责任回交。原 A/B 和 B r23/event12227 保持暂停；不启动对局、不更新官方数据、不修改旧模型回复。隔离证明目录为 `build/slice272-native-design-owner-c12-FgFdWQ`，沿用原 r2 军表/Plan 输入，不把它当作新正式生成。

已经完成：真实132的配置误拒复现、来源修复、一次对应验证；132原付费回复经产品 `revalidateRoleReply` 被接受为设计；133–135真实前审未放行实验。尚未完成：合格策略实验、量化比较、据此提交最终军表/Plan与P6验收。审核拒绝本身不算策略改善。

## 129–132为什么重复

129请求实际携带 grounding v5、三个实际Plan目标与当前设计要求；作者读取来源。130提交r18，131/132是在纠错反馈后的再次提交，不是单纯来源确认。132请求确实包含 `local_contract_feedback`，不存在本次纠错漏传。

确定性比较器把下列两种输入判成不同购买：

```json
{"purchasableUpgradeProfileId":"army_units:marine:purchasable:2","upgradeName":"Combat Shield"}
{"upgradeName":"Combat Shield"}
```

它们在冻结Builder目录中指向同一升级。Marine、Marauder、Goliath、Medic的五项升级均触发同样的表示差异。模型又把反馈中的预期/实际看反，反复声称需要补ID。不是单位真的换了升级，也不是错误的18模型/Supply被放行。132达到原纠错保护后停止，PID78128 exit1，无在途请求。

## 修复与定点证据

- RED：`build/slice272-selection-identity-c12-yoh4fU/result.json`，真实132误判mismatch。
- GREEN：`build/slice272-selection-identity-c12-lsAxoT/result.json`，一次exit0；0Provider、0Native动作、0原生产写。以前通过的门未重复。
- 两臂实际选择通过；同冻结来源的名称/ID地址可解析；错误升级、矛盾ID/名称、未知ID、改变模型指派、改变敌方规模、歧义/缺失别名来源仍拒绝。
- 不改原输入或原回执。比较时只规范化可由Native目录唯一解析的升级地址，保留其余字段。没有该单位目录时仍作严格比较，不跨势力猜别名。
- 产品实验室从冻结Bundle投影同一升级身份来源，实际执行检查与前审使用同一解析器。此门证明投影和共享检查，不冒充完整真实战斗执行。

改动：

1. `packages/roster-strategist/roster-participant-configuration-v1.mjs`：同源地址解析与身份比较；原始选择仍保留。
2. `packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs`：前审传入已绑定的冻结Builder目录。
3. `packages/product-composition/roster-planning-product-module-v1.mjs`：实际实验室投影同一身份来源。
4. `scripts/verify-slice272-selection-identity-c12.mjs`：只复现该具体误拒和相关异常。
5. `scripts/run-slice272-native-design-owner-c12.mjs`：隔离观察器以原回复重验及正常战略回交入口继续；不清计数、不自行批准实验。

## 真实产品推进133–135

PID87351 exit0。产品复用132，没有重买设计：设计结果 `4a84513ec2441ce7aeb1d3e137e55029c951f66099b7985473ba09942de7fcb3`。133读取前审来源；134提出逐项审核；135在额外引用原件送达后确认，无新的格式纠错。

保存审核 `e3de026009a3c7e5976f01446446e63bc9fbec866b5a0c90308143d614451708`，`result-135.json`为 `preflight_not_accepted`。无Creep实验不能直接支撑原Plan的Creep反制条目，实际Plan逐项检查终于阻止了外推。没有执行任何场景或测量。

审核仍不充分：它仍以“作者接受1CP”支持零阈值；还把部分“8寸以内”误读为“固定8寸”，并混同初始距离约束与后续冲锋声明。它的这些意见不是规则事实，不能不加辨别地交给方法角色改坐标。实验是否值得执行仍须战略作者说明具体目标、代价和结果到选择的映射。

## 本轮用户准则，不能降格成保存未知

实验必须服务一个实际选择：先确定选择与共同目标，再提出可证伪假设、控制条件、可测终点，以及支持/反驳/无实质差异时各自如何改变或保留选择。前审与后审使用同一设计，不事后扩大标准。

机制有效不自动等于值得支付；工具可执行不自动等于有策略价值。有效的负结果或无差异能回答比较问题，但无效场景、缺观测、没有判别价值不能算完成Teach。它们可以保留为错误记录，不能替代用户要求的策略产物。

原始脱敏prompt、公开回复、工具与费用引用均在隔离目录，129–135逐份保留。不导出隐藏思维链。当前无新的经验晋级或训练真值。

## 136–139：回交能运行，但战略理由仍未解决

正常 `progressRosterProductComparisonV1` 将135未解项交给战略作者，没有由Host替选。PID89930 exit0，作者结果`78dc6e24ff45ab3420dd72bebe106691438472dcd9f5146a9b84b221b3731650`。136漏结构化字段，137自动补齐但只是retain并把责任再交给“作者”；138在语义反馈后选择显式重设计，139来源送达后确认。它确实缩小了无Creep结论的用途，但仍重述“任何下降值得1CP”，并继承了审核对within/exact的误读。未创建第19版设计、未测量、军表/Plan仍r2不变。

这不是“作者问题已收敛”。现有大项把目标、代价和结果分支放在同一审核问题里，实际135/139用偏好替代论证；回交虽然发生，却没有产生合格比较依据。

## P1/P4/P5：价值审核拆成独立义务

共享grounding v6用原设计与实际Plan投影，替换原合并项为：

- `decision_objective_consequence`：实际受益对象、目标、观测能支持的后果及不能外推的后果。
- `decision_opportunity_cost`：资源归属/时机、可行或假设的其他用途、为何在此场景接受代价；偏好声明不自证合理。
- `decision_result_discrimination`：支持/反驳/无实质差异分别如何改变或保留选择；无效/缺测不是已完成比较。

不新增一份让作者重复填写的设计，不硬编码战术分数或要求全场模拟。现有准入逐项检查，未解价值项回战略作者而非方法作者。场景检查改为逐单位对核对原句/上下界，并明确within不是exact、后续声明动作不是初始距离谓词，避免沿用135错误解释。

- RED：`build/slice272-decision-value-dimensions-c12-haSLSh/result.json`。
- GREEN：`build/slice272-decision-value-dimensions-c12-KYAgMB/result.json`，一次exit0；旧单测不重跑。
- 公开前审构造器携带三项；分别漏项/保留必要作者问题均不准入并回交战略作者。全支持的注入只作工程正控，不是模型真的论证通过。
- 代码：`packages/roster-strategist/roster-comparison-grounding-v1.mjs`；对应定点脚本`verify-slice272-decision-value-dimensions-c12.mjs`。
- 真实140–143：同一隔离目录`--decision-value-review`，PID96423 exit1，三次保护停止。141/143仍把目标价值和机会成本标为conditional，却用authored_choice说明“作者愿付”。实际停因是两条`authored_choice_requires_assigned_design_source`：模型引用原战略作者而非指定设计；不能称这轮前审通过。

## P5：已选择不等于已论证，纠错不能只要求换引用

真实141/143暴露第二层缺口：通用审核谓词把conditional＋authored_choice视为无未解项，换对引用后仍可能绕过必要价值论证。新共享grounding v7使目标、代价、判别三项与场景一致性一样，必须supported；supported允许明确限定的本地策略，并不要求全局最优。其他一般事实的合法conditional不变。未解价值回战略作者；不由Host生成战术理由。

纠错反馈按实际检查项身份区分“已声明的选择”和“选择的理由”。价值项不再只要求改引文；明确允许以requires_revision＋author_decision完成一份有效的负面审核。否定审核是完成审核，不是实验失败、自动换策略或自动改绿。

- 首次夹具`oIlNOC`误把143的q短ID当作原检查ID，未有效复现；改用语义相同、保留原ID的真实141。
- 有效RED：`build/slice272-value-conditional-c12-XFaWpM/result.json`，两个价值项会被通用谓词判通过。
- 一次GREEN：`build/slice272-value-conditional-c12-j0hI0J/result.json`。0Provider/Native/原生产写；仅证明共享判断和反馈，未把注入当真实模型修复。
- 接线：`roster-comparison-grounding-v1.mjs`、`roster-comparison-purpose-v1.mjs`、`roster-workflow-read-role-v1.mjs`。对应脚本`verify-slice272-value-conditional-c12.mjs`。
- 根据明确修复后的追加一次约定，`--decision-value-review-v7`在原隔离目录启动，PID2720；保留v6停止、全部原回复/费用，不重置旧计数，不执行Native。需要读取其终态再评价语义效果。

## 144–145：价值缺口被正确退回，但还没有合格实验

PID2720 exit0，已停在审核边界，不再运行。144读取证据，145完成一份有效的负面审核，没有再次陷入引用纠错。保存审核`4eabf56945a1c8fd89c438634524ed8d364121122ea681c5b72bc9067214a7d8`；`result-145.json`为`preflight_not_accepted`，`acceptanceGranted:false`。原军表/Plan仍r2，0新Native动作、0新对局；原A/B及B r23/event12227不动。

本次实际效果：目标后果与机会成本分别为requires_revision，不再用“作者选择了”替代论证；结果分支本身supported；within8与exact8不再混淆；无Creep实验仍不得外推到原Plan的Creep反制。能够完成负面审核只证明该审核环节前进，不证明实验合理、策略改善或流程整体收敛。

审核仍不是规则事实：它将支付反应1CP与Marauder反装甲射击角色作对照，但这不证明两者互斥，也不证明射击消耗同一资源。不能把这句话直接作为下一设计的约束；应只保留确实未解释的局部保护目标、真实机会成本与适用范围问题。

用户本轮再次明确的准入要求：先有实际策略比较点，再有能够区分选项的假设与实验。执行前应能回答“哪个结果会改变哪个选择，或者排除哪个选项”。若所有结果都不影响选择、只重复已知规则机制，不能以研究/保存未知名义执行。支持、反驳、无实质差异可以完成比较；无效场景/缺测只能是未完成，不能伪造结论。前后审使用同一预先声明的目标、条件、指标和分支，不事后扩张标准。

下一不是第19轮盲审，也不是修坐标后强行测量。先由战略作者重新明确实际取舍及结果用途；若这道问题本身没有决策价值，就取消该实验而保留原方案与取消原因，不把“取消”记为策略升级。模型对优先级可以作有依据的选择，但工具负责规则与计算，审查不能替作者发明额外目标或成本。尚未执行这一步，不声称已产出新的合格设计。

144–145新增137,872 units，已有价格快照估USD0.014062434。至145本隔离证明累计11,303,147 units，已知估USD1.246610292＋旧未知费用；不是全项目费用或实际账单。以下143费用为历史小计。agentDecisionEvidence扩展至129–145实际原件；无经验晋级、无隐藏思维链导出。当前T27 5/6、T23 33/36、余4片、工程11/12、正式Plan0/6、新局0/12不增。

## 费用与进度

129–132：460,328 units，按已有快照估USD0.037324356。133–135：213,121 units，估USD0.019605750。136–139：543,712 units，估USD0.060309720。140–143：308,463 units，估USD0.030183726。至143本隔离证明累计11,165,275 units，已知估USD1.232547858，另保留旧未知费用；不是全项目费用或服务商账单。后续实际调用追加，不清零。

T27 5/6，T23 33/36；相关剩余S272/S248/S249/S250共4片，工程11/12、正式Plan0/6、新局0/12不增。实际军表/Plan未改变。下一由正常产品进度器把未解的策略目标/适用范围交回原战略作者，不盲开第19版设计或复跑几何。

harnessLoopUsed: true；targetGames: StarCraft TMG；promptPackRoutes: local_teach→final_review→strategy_decision；harnessToolsCalled: 原回复重验、证据读取、正常责任回交；uiTraceEvidence: 无；agentDecisionEvidence: 129–135原件；memoryTraceEvidence: 原件及费用保留，非真实战史；trainingTraceCandidates: 无；rollbackOrDemotionRules: 身份解析不能放宽真实配置，前审不批准则不执行；userVisibleChecks: 尚无新正式策略产物。
