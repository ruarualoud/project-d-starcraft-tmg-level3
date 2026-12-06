# E129：局部来源纠错角色的输入与执行权限

T27/S272，P2/P5，2026-11-03；承接用户要求的逐角色职责核对。不是新策略实验。

## 已复现问题
E128实际同Product作者请求为source_claim_correction，必要事实清单为空，但沿用实验方法请求：
- 同时内联约61k字符的全军表authoritativeDecisionFacts及其重复节点；
- 仍有写表菜单、全局Teach循环和实验执行提示；
- 输出合同仍允许submit_work_orders。文字说“不要开新实验”，Schema却提供开实验的选项。
这会把一条事实归因修订诱导为重新证明整个问题；是输入/权限混用，不能归咎于模型策略。

## 生产者→消费者合同
- 生产者：当前实际sourceRepairStage，不凭任务名称/关键词猜测。
- 适用：experiment_planner且phase=source_claim_correction，necessaryQuestions及authorDecisions为空、无分类冲突。真正missing_fact_investigation、普通方法规划、策略作者不收窄。
- 当前工作：原结论、具体原子审核、已有原生事实、适用条件、原委托边界。
- 非当前工作：重新选军表/Plan、重新设计实验、证明未来整场。全军表事实、菜单及历史研究指令放入同一产品证据读取通道，原字节不改，不当作不存在。
- 输出：只读既有证据/目录，或conclude。Schema与接收校验一致；禁止提交新工作单。缺少事实或有审核争议则准确回交，不自动扩题/抹掉未知。
- 只做权限与运输投影，不预设纠错内容或approved结论。原始工作、旧回复、计数、费用和草案均不改。

## 验收
1. 用已保存的真实产品请求复现多余输入和可提交实验。
2. 相关投影/Schema负例：普通方法与缺事实分支不受影响；纠错原件仍可按精确地址恢复。
3. 同Product新作者请求和输出映射：单一原句、零新实验权限，合法纠错结论可走原回交；恶意实验提交拒绝且零Native。
4. 从保存边界冷恢复验证同职责/同事实，不把证据登记增长误认策略变化。
以上完成前不调用真实模型。已过门不重跑；必要时从保存断点完成余项。

首个工程tWvpm7：角色范围门通过；实际产品请求的权限/原件可恢复/输入不变/越权命令拒绝断言已执行通过，测试构造的合法conclude缺少现有必填nativeFacts导致映射断言失败，未触发Provider或Native。只补空nativeFacts作为无事实断言的测试返回，从保存failure继续映射余项与冷恢复，不重跑已经执行的产品请求。

## 工程结果
tWvpm7角色范围门＋YCwJLl保存请求映射/冷恢复余两门合计3/3；合法局部结论可映射、越权工作单无输出、背景原字节可取、同作者/同原件/同权限冷恢复和原D未写均通过。只修测试nativeFacts缺项，没有重跑前面产品请求。请求节点字符525519→339314（减少35.43%，不是token/整体性能测量）。

末端旧窗口提示仍沿用“选择工作单”，已仅对source_claim_correction标记原调查授权为背景，改为读既有证据后局部回交；e129-role-instruction-consistency.json对保存产品末端步骤定点通过，数据/Schema/原问题全部保留，已过产品门不重复。以上仍不是D真实通过或策略改善。

## 原D真实第一次返回
原D r26，2bf484bf请求→9226cfab回复，Flash 98561输入/1244输出/99805总units，Provider9.133秒。选择conclude，未申请新实验；明确撤回“起点预备队意味着本方法不能部署”，撤回依据为实际deploy转换，而非起点菜单。保留2000状态/31frontier/未得联合见证，不能据此声称不可达或控制两点；父策略问题仍由策略作者负责。

452506c2是evidence_reads_pending_recheck，不是已通过：Host补读15处存量原件（6个Native字段＋9条引用），remainingErrors为空、无纠错/新Native。已仅续一次旧证据确认，导航build/e129-current.json保留原请求/回复/费用与唯一命令。该补读是现存事实送达，不是新反证实验；尚不得宣称D或该结论已通过来源审核。

## 本轮生产变更
- roster-role-responsibility-v1.mjs：区分局部来源修订与实验方法；旧窗口说明改为原调查背景。
- roster-workflow-read-role-v1.mjs：在原始Schema层限制来源纠错操作，接收校验同样限制。
- roster-workflow-correction-context-v1.mjs：非本职全军表/菜单材料移入同产品精确可检索背景。
- roster-experiment-operation-command-v1.mjs：无工作单权限时不再注入Native摆放/工作单操作指导。
报告与TASKS记录工程和真实阶段，不能将历史工作树大diff当成本轮改动量。

## 真实局部回交完成
112ab87d请求→7ad27d12回复→ce3cd2df结果，原作者正式evidence_ready，r26/event10149/草案2a541123未变。两次均conclude/answered、workOrders=0、无新问题，六项Native事实已Host绑定，correction=null。第二次252710输入/1244输出/253954总units，Provider9.882秒；本轮合计353759units，旧账保留。15处旧原件补读导致请求容量回升，是另一个运输效率项，不能把第一次请求收窄35%宣称总体费用下降。

这里answered指原授权允许的“有限无见证结果已返回”和原句已纠正，不是联合控点已证明。原D整份Plan未过，下一仍是原有来源/覆盖和父级战略回交；不重开同搜索、不向来源纠错者追加未来义务。49018已要求在保存边界close，无下一模型/Native派发。

## 同产品来源及父级覆盖闭环（后续实际执行）
四个任务覆盖六条断言：c5a8ac71（三条）、2b2b137f、8c70086f、53e38bf0全部supported，dataQuestions/requiredData均为空。父级e55375d4也supported，明确接受原授权的第二种结果：带边界的无见证/unknown；没有把联合控点或不可达当作已证明事实，也没有增加实验义务。

这七次来源/覆盖调用共695610units，0新Native/0对局；与前两次局部作者合计1049369units，旧账不清。控制器sync通过正式调度生成普通strategyContinuationOf任务，当前r26完整wholeDraft与已接受结论/来源审均绑定；这不是失败恢复分支。已派该策略任务，等待取舍/Plan处理。正式接受仍3/7、D整份Plan未通过。

另记录P2 Medium：父级覆盖请求仍携约60k字符自动军表事实节点，并在补读原件后容量增大；当前没有因此新增调查，不能阻断已通过局部回交。后续需评估该角色的精确背景投影；本轮不在真实请求中热改或重买已经通过的检查。

## 战略作者真实回交
普通strategyContinuationOf收到当前r26完整Plan及已接受局部结论后，两次Flash均finish/revise，nextInvestigation=null；第二次结果e62094a9已evidence_ready，无correction，0新Native。第一次补读17份已有原件，remainingErrors为空；第二次确认不再读新来源。请求316ad2e1→回复84717b35，随后c3ecd1a5→fcfef909；共874782units（273935＋600847），与本E129作者/来源/覆盖合计1924151units，旧账保留。第二次Provider24.308秒；派发前本机准备约132秒，不能把全程耗时归因于模型。

作者保留2000/2000军表，单位增删均为0，仅改scoreRoute.routeText与deploymentConcept.objectiveControlText，将未测/无方法描述更正为有限搜索无见证；不把unknown当不可达，不触发否定式备选。这里是事实状态修订，不是已证策略提高。联合控点原问题仍标necessary_fact且不再授权同查询；最终准出仍须由产品处理其未解状态，不能人工改分类或视为已完成。

本次没有代码变更、新测试、重复旧门或新实验。已发唯一sync，只做正式调度与草案处理并停在下一派发前；下一检查是否确实回归原Plan处理，若重复同问题且无新证据，立即停止该循环诊断。

## r27已正常提交
22:42:45Z同步完成，草案d243f387、r27/event10297，未新派实验。产品mechanicalBlockers/workflowBlockers均空；六领域最终审核尚未完成，非正式准出。旧审核基线实际r25，期间三张卡用途已加入额外移动、侧翼进场及射击增益；不能把它们说成与当前六领域完全无关。r26→r27自身仅改scoreRoute/deploymentConcept。
六领域已排队但未调用；检查输入发现非原子领域仍内联38条全局历史问题，转同任务E130输入交接修复。61252已正常closed；原D r27不再写入，工程完成后再恢复。
