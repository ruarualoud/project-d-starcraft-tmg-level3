# T27/S272 E194 源参数接口迁移

所属P2/P3/P5。正式P0–P6仍3/7；不是完整工具接口准出。K3暂停，C/D未恢复。

## 实际改动

- 新增共享semantic-parameters模块：从源Schema生成模型语义字段，工程去除明确省略的可选字段、序列化并装配原工具调用；不猜场景、目标、顺序或结果。
- 首次方法与增量编辑/纠错都调用同一个编译器。新合同首次1.9.0、编辑3.8.0；保存的旧回复继续按原请求版本解释。
- Native源端补充队形目标Schema、inspect参数Schema和逐武器目标/伤亡顺序的语义Schema。当前场景仍有模型地形元数据未完整表达，射击接口仅覆盖显式target-only武器序列；不把它们算全域完成。
- 注册器旧深度12无法容纳直接参数对象，定点失败后提升到32；字段类型、封闭对象、角色权限和Native判定未放松。

## 实际验证

1. build/e194-red.log：真实D请求重新准备，明确复现模型仍被要求使用argumentsJson，缺少semanticParameterVersion。
2. build/e194-green-1.log：新接口被旧Schema深度拦截；是源Schema容量问题。
3. build/e194-green-2.log：两个入口Schema已通过；新增编译器变量引用错误，属于本次实现失误。
4. build/e194-green-3.log：仅续未过项；实际场景/坐标/武器/目标/抽样/政策逐值保持、首次与编辑一致、内部字段拒绝、旧付费wire保持原语义。0真实Provider/Native。
5. 同Product验证已通过 slice272-semantic-product-e194-8ugSzQ：使用明确标注注入回复，不调用真实模型、不执行Native测量，不把它算策略或测量结果。2/2：同产品方法编译生成scenario/spatial工具任务，射击参数与原语义逐值相同；父级准确等待这些依赖，冷恢复保持工作/依赖/草案及原生产字节。2次明确注入回复、0真实Provider、0Native。仅证明执行前交接，不证明新Native测量/父级事实汇总/最终Plan通过。结果见 ../build/slice272-semantic-product-e194-8ugSzQ/result.json。

本次单步使用D原方法语义作注入，不是实际DS再次返回。原第三答重复提供sceneSource和/stateRef binding，历史继续保留原拒绝；新接口只由Host生成一次绑定。未重新计算K3/DS测量。

## 尚未完成

31操作实际清单见 ../build/e194-parameter-coverage.json。其余操作参数、空间查询、Native选择parametersJson/outcomeJson、guard与证据字段引用尚未全部迁移。不能以本轮局部通过恢复全量生产；下一按此清单补源合同/消费端，保留已过证据。最终仍需同产品真实C/D产物与A2/B2稳定性。

## 第二批：地图/数学/Builder参数（P2/P3/P5）

约定与交付物：补齐源Schema，并通过同一编译器接首次/增量/纠错；候选上下文采用显式选择，不由模型填contextRef/hash。存量请求依保存版本。地图、数学、Builder所有新增字段来自其实际消费者；不复制规则计算或假定策略更优。

验收：当前真实方法请求的新接口缺少这些操作先复现；正常语义值到原工具参数无损、显式来源编成唯一绑定；不吞冲突/不造默认候选。复用E194已过场景/射击与冷恢复证据，不重跑。新增通路的产品证据独立记录，未通过前C/D仍暂停。

### E195 已实现与局部证据

新增16种语义入口覆盖13个操作（generic math的4种变体共属1个操作）。地图/算术/Builder读取既有源合同生成字段；map与math用formal_draft、saved_candidate、prior_candidate显式选择候选来源，由Host写contextRef或绑定。首次1.10.0、编辑3.9.0共用编译器；旧保存请求按原版本。源工具描述同步暴露同一inputSchema，避免只有模型接口更新而工具说明落后。

E195 RED复现map_summary参数入口缺失；e195-green-1.log一次通过16种新入口的首次/编辑转换、原语义值保持、错误内部字段拒绝、缺少路线语义选择拒绝。source允许的256项算术数组与安全整数范围保留，没有截断为注册器原128项/十亿边界。此为参数传递测试，使用明确标注的注入候选，不冒称Native合法军表、策略或模型产出。

同Product验证完成：/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-semantic-product-e195-FXqdIJ/result.json，3/3、exit0。只补新地图通道、真实工具结果和冷恢复；不重跑E194场景/射击已过断言，不执行测量或对局。C/D和K3仍不恢复。

E195产品首轮：夹具把新增map步骤放在同批尚未创建的candidate之前，触发work_order_edit_invalid_before；是测试构造顺序错误，不是产品缺陷。仅将插入安排到candidate创建之后，原失败/1次注入保留，原目录续验；真实Provider/Native均0。

最终证据：3次明确注入（含1次夹具错误）、0真实Provider、1次地图工具读取。map_summary返回certified_map_summary、unknownReason=null，地图standard-d6-1、原冻结源09cd8aa5，mutatesRoomState=false；工具结果/父级依赖/草案在冷恢复后相同，原D持久字节未变。其余15种新参数变体仅声明局部首次/编辑编译通过，不冒称逐操作Native执行、保存旧付费答恢复或策略准出。

本轮仍未完成：其余空间/Native动作参数、guard/动态证据值引用、通用candidate_context、未迁移操作，以及E193旧付费答恢复验收。14操作具备完整源参数字段、math/spatial为部分族、candidate_context仅已有比较选择子集；这不是14操作全功能验收。下一按覆盖清单合并修改，不按字段再拆无谓审核。

## E196 候选与比较接口验收卡（P2/P3/P5）

用户约定：模型填语义值，Host装参数和来源。具体缺口：普通candidate_context、project_scene、compare_scenes、compare_observations、compare_armies及reference/mission读取仍要求argumentsJson；参考场景需手填引用。

生产者为各Native/source参数合同，消费者为首次方法、编辑/纠错共用编译器，再进入原Product工具与父级。新增候选输入/增量、参考场景选择、观测来源选择；工程只映射，不选择替代单位/场景/阈值，不替模型批准策略。旧paid请求原版本不变。guard和Native选择参数属于下一组，仍明示未完成。

先用当前真实方法重新准备复现缺kind；之后仅验证本组新增映射/来源以及一个同Product场景比较→父级→冷恢复。沿用既有数据，不调用真实模型，不重跑E194/E195。

### E196 结果与停止边界（2026-11-05）

- 源合同/共享编译已增加reference_rosters、mission_scoring、compare_armies、compare_observations、project_scene、compare_scenes、普通candidate_context；首次1.11.0、编辑3.10.0、semanticParameterVersion3。固定比较候选仍只能选择已委派配置，未扩张改表权限。旧保存请求继续原合同。
- build/e196-local-result.json：10种语义映射首次/编辑通过，0真实Provider/Native；schema117588字节，未放宽128KiB上限。最初RED误把固定比较候选禁止任意修改当缺口，已纠正为真正缺失的compare_scenes；记录保留，不算产品缺陷。
- 产品首试Gcphs2发现真实接线错误：read_source_scene_identity在Schema准备之后才追加，导致已读来源没有进入可选列表。已将readContext.sourceStateIdentities显式传给首次/编辑/纠错的Schema准备器；只提供选择身份，未赋予正文已读资格。
- 产品MebiRP已通过“实际请求→语义选择→Host编译→任务/父级依赖入库”1项；两次明确注入、0真实Provider、0Native。其余工具执行、冷恢复未通过，不能报3/3。
- 第二次失败是夹具将源场景自比较放入尚不存在的第五Marine比较臂；工具正确拒绝ROSTER_EXPERIMENT_PARTICIPANT_UNKNOWN，拒绝与原回执保留。
- 第三次失败仍是夹具：拆出独立比较时手写request漏掉bindings/guards，消费者roster-workflow-laboratory-v1.mjs:196的selected.bindings.map因此失败。此为我新增的夹具错误，不是模型异常。夹具现改为复制已编译请求、仅移除不适用的实验范围；未补跑，不能声称修复已验证。已有失败任务不能直接作为新请求复用。
- 三轮失败后已停止本轮验证，未绕过产品约束；已有参数交接不重跑。下次仅从保存边界使用完整已编译请求进行独立比较，再验冷恢复；保留失败任务与来源自比较不证明替代臂的边界。

覆盖清单：../build/e194-parameter-coverage.json；产品记录：../build/slice272-semantic-product-e196-MebiRP/result.json。E193旧付费回复恢复、其余Native/guard/空间接口尚未验收。C/D生产、K3和对局未启动。正式P0–P6仍3/7，不能用新增接口或绿色局部测试折算进度。

### E196 定点余项完成（2026-11-05）

使用用户既有“明确修复后允许追加一次”授权，仅续未过边界，未重跑参数交接。MebiRP最终3/3、exit0；2次旧注入未增加、0真实Provider、1次只读Native compare_scenes。独立比较使用完整Host已编译请求，仅去除不适用的替代臂范围；原范围拒绝与漏字段失败任务均保留。比较的是同一个冻结源，complete=true/stateEqual=true/differences=[]；不证明替代臂、战术价值或Plan准出。冷恢复核对真实已存任务/父级依赖/草案，原D字节不变。首次尝试真实接线错误已修且参数交接证明；不再跑本组已过检查。

## 2026-11-05 约定落实清单与下一边界

此处列实现位置，验证范围引用原结果；不再重跑E194–E197已过项。31操作中21个具有源参数接口，spatial只迁移target-only整次射击，math旧通用入口转为规范操作，另8个未迁移。这里统计字段接口，不代表21工具全功能已验收。

| 消费端 | 实际实现位置 | 已证明与未证明 |
|---|---|---|
| 参数Schema与Host编译 | packages/roster-strategist/roster-semantic-parameters-v1.mjs：rosterSemanticParameterStepSchemaV1、projectRosterSemanticParameterStepV1 | E194–E196所列变体；其余空间/Native/guard仍未完成 |
| 首次方法 | roster-experiment-operation-command-v1.mjs：prepare/projectRosterExperimentOperationCommandV1 | 使用共享编译器；源身份必须在Schema准备前提供 |
| 编辑与纠错 | roster-work-order-edit-command-v1.mjs：prepare/projectRosterWorkOrderEditCommandV1 | 使用共享编译器；按实际操作覆盖，非全操作准出 |
| 实际请求拼接 | roster-workflow-read-role-v1.mjs：来源读取后的首次/编辑准备调用 | E196证明readContext.sourceStateIdentities及时送达，未赋予未读正文资格 |
| 保存旧答恢复 | roster-work-order-edit-command-v1.mjs：projectRosterEmptyCandidateRecoveryV1；workspace-run.revalidateRoleReply | E197原D回复本地消费与冷恢复3/3；未证明Journey自动恢复或真实续产 |
| 正式调度与下一角色 | packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs、roster-decision-workspace-run-v1.mjs | C仍NO_READY_WORK；外层是否漏调用已有收尾是待修边界，内部关闭函数通过不能替代此证据 |

下一项的验收目标是修正式外层调度的确定性缺口，使它从现有合法停点进入正确后继；不清审核问题、不增加审核、不重跑旧实验。新真实调用仅等待它直接依赖的未过工程边界，不因其它未使用工具尚未迁移而扩大阻塞范围。完整接口覆盖仍是未完成工作，不能省略；C/D产物和A2/B2稳定性另外验收。

## E201：步骤标签改由 Host 派生（2026-11-05，施工卡）

- 用户约定／P2、P3、P5：模型只选择操作与语义参数；内部传输标签由工程填写，首次、编辑、纠错、保存答恢复采用同一编译。
- 实际 RED：原 D r31 的 repair-choice，付费回复 207d9357…已明确选择来源2818的队形0及保位复查；却把 formation_scene/scenario 的 step.kind 都写成 scene_tool。原结果 fe6e0b0a…报6条Schema错误，三次纠错后停止。Native4cebe402…已给出6个合法静态队形，不能把格式失败归因于无队形。
- 字段归属：operation、选项0、来源2818、prior_step关系与参数为模型选择；step.kind由Host按本请求Schema唯一匹配。只移除顶层步骤标签参与匹配，不能丢其它字段、补场景或改参数；歧义/冲突仍拒绝。
- 消费端：首次prepare/projectRosterExperimentOperationCommandV1；编辑prepare/projectRosterWorkOrderEditCommandV1（含其递归内部格式）；同read-role消费；正式Journey保存答恢复和Run.revalidateRoleReply；父级工作单及冷恢复。
- 交付：新请求不要求step.kind；保存旧请求按原Schema确定性归位、保留原字节；共享恢复一次消费最后已付费答，不重置旧调用/费用，不重算已完成队形。
- 唯一工程验证：具体D停点隔离副本，从产品Journey自动恢复到真实编译后继，再冷读；同时检查当前首次/编辑真实Schema与错误参数仍拒绝。不调用真实Provider，不重跑E199/E200。
- 当前实现／产品证据／真实产物：均待；C已请求安全排空，D已退出；K3暂停，原B不动。只在受影响产品路径通过后同版续行。

### E201 当前结果（未准出）

共享步骤标签已由工程派生：首次合同1.12.0、编辑3.11.0的新Schema不要求step.kind；保存旧答按其原Schema唯一匹配，来源、选项、顺序与其它字段不变。注册器和值校验统一支持可证明互斥的闭合语义分支，仍拒绝重叠/歧义。正式Journey和Run共用保存答恢复策略，原计数/费用不清零。

施工中已发现并修正三个来源问题：新直接依赖造成ESM循环；旧注册器只允许kind标签分支；匹配器把可空子Schema当作对象根Schema校验。这些是本次工程问题，不是DS或Native规则失败。

KFbz2N第四次执行已越过原D付费回复归位、语义值保持、错误参数拒绝、新首次无step.kind、歧义Schema拒绝、新编辑Schema生成。随后测试夹具仍带旧candidate的bindings:[]导致编辑断言失败。已改用现有projectRosterEmptyCandidateFieldsV1投影，保存此前已过边界；没有继续重跑。编辑编译等价、正式外层恢复/后继及冷恢复仍待一次补验确认。全部0真实Provider/Native。

C/DS已安全排空在r25；只修deploymentConcept，增加“第二回合未控点则修订路线”的明确触发，军表仍2000矿195气，未批准全军未来到达。D/DS r31的静态工具4cebe402…已产出6队形，选择0已付费返回，但后续方法未完成编译。

用户已解除K3暂停：原C/K3 r22（作者待选择）、D/K3 r32均paused且pending为空，原目录恢复准备见build/e201-k3-resume-preparation.json。先完成受影响工程余项后原DS/K3同版继续，不新建A2/B2、不启动对局。

### E201 获准余项执行记录（2026-11-05）

PID96552只续未过项，编辑入口通过；正式外层自动入队及旧calls/失败保留断言通过。最后trace断言失败：事件对象 `{kind: queueEvent, ...record}` 被record.kind覆盖为host_step_kind_v1。实际入队未失败，0Provider/Native。已将恢复子类型另存recoveryKind、事件kind最后设置；此为Medium可观测性缺陷，旧trace不改。夹具恢复时复用既有已入队状态，接受明确旧事件名并保留记录，不重放外层。

尚未执行：保存答消费后两个真实后继任务、冷恢复与原D字节不变。此次单次许可已消耗，未再运行；等待仅这两个余项的追加许可。首次/编辑已过项不重跑；真实DS/K3仍未恢复。

### E201 原保存答消费与冷恢复完成（2026-11-05）

用户批准继续剩余消费/冷恢复。PID16036实际消费paid207d9357，原3次调用列表保留、correction=null，正常读取8处来源（含所选formationOptions/0），返回evidence_reads_pending_recheck/needs_model_choice。夹具误以为应直接产生Native执行子任务，断言失败；产品并未失败，不能跳过来源确认。按既有源码修正预期，PID21008只读取已经消费的结果、完成首次冷恢复，未重放消费/编辑/首次/入队；exit0，KFbz2N最终5/5。原D字节/草案/旧费用保持，0真实Provider/Native。

恢复原四支同产品：C/DS24009、C/K324010、D/DS24011、D/K324012；目录/原id/命令见build/e201-live-current.json，各目录e201-live.log。这是工程验收及进程启动，不代表C/D最终策略已准出；下一观察真实后继，已过门不重跑。

### E202 待验收：来源交接不得诱导模型重写内部格式（2026-11-05）

实际D/DS a95556af回复完全复述evidence_delivery_handoff.pendingProposal，却因场景canonical argumentsJson不属于当前语义wire再次被拒。RED e202-red.log已复现。生产者为read-role的原请求mapper；消费者为首次command准备/解析和外层保存回复恢复。编辑入口已有preparation/confirm原机制，本项不改、不声称覆盖新的编辑能力。

实现：首次1.13增加来源补读后的submit_retained_work_orders选择，Host保留原参数/绑定/顺序/未解项；新prompt只展示只读参数摘要而非可复制内部调用。已付费canonical回显仅在整份orders完全相同、当前委派scope一致时归位；实质变化/额外字段不接受。共享同Product恢复记录hostProposalRecoveryHistory，一次消费，计数/费用/失败保留。

唯一GREEN入口scripts/debug-slice272-saved-proposal-e202.mjs，读取原D真实请求/回复；范围为实际旧答/新确认合同、拒绝改变的参数、正式外层自动恢复、原答消费后真实后继、冷恢复及原D不变。0真实Provider/Native；来源/原编译器/规则门不跳过。四支现已排空停止；通过后同版继续，C/K3原超时无完整答、费用未知另保留。

### E202 工程验收与真实续行（2026-11-05）

具体复现e202-red.log exit1；同Product pq0fDT一次GREEN，四项通过/exit0。原a95556af只在与Host交接的canonical orders精确相同且scope一致时恢复；任意更改参数的反例拒绝。新显式确认保持所有源参数/依赖/未知；实际正式外层自动排恢复，原paid答消费后产生apply-formation-option-0与alternative-scene-preserved两个真实工具后继（未执行Native），冷恢复一致/恢复不重复/原D字节不变。0真实Provider/Native，不外推策略/对抗结果。

四条原流程同版续行，PID69213/69214/69215/69216、build/e202-live-current.json。C/K3原请求超时10分钟，公开部分9231字节不能解析为整份JSON，未伪造成功，未知费用保留；一次既有产品受控恢复使用--recover-provider-once，非重置整个循环。C/DS已r26，其余修订号保持，实际生产结果待观察。
