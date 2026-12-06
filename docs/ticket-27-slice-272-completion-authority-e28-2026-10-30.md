# E28：完成操作与前置查询分离

T27/S272，P2/P3/P5；起点原D r23/e5265。B accepted/C停止不动，无对局、无清理。

## 具体失败与三个假设

真实请求765cefc6/回复675d46cb：模型认为space.solve_formation不在preliminarySpatialQueryKinds中，所以不能完成原请求。原任务本身就是该查询；返回blocked不是Native缺能力证据。

1. 完成操作只列spatial，未明确原queryKind，模型把前置列表当权限全集。
2. 编译器也可能错误拒绝原查询；需用原工作单验证，不能只修文案。
3. 旧失败说明可能覆盖现任务；需查看实际角色请求，而不是只检查帮助函数字段。

源码检查还发现编译器将任何spatial都当完成操作，导致前置spatial后再执行原查询被标为“完成后追加工作”；与真正替代结算要求同queryKind不一致。

## 接口与责任

| Producer | Consumer | 行为 |
|---|---|---|
| 原pending工具request.operation/queryKind | graph权限合同 | 明确completionOperation；不从模型理由推导、不扩实验范围 |
| 同一权限合同 | 工具展示、工作单编译 | 完成原操作与额外前置查询分列；前置不完成原任务、无关queryKind拒绝 |
| 实际Native回执 | 既有替代结算/父级回交 | 仍须同问题真实成功；权限存在不等于已运行/已证明 |
| 原blocked回交 | 既有父级与来源审核 | 保留错误/费用/原文，不将模型权限推断升Native事实，不手改Plan |

单步门使用真实保存输入：原查询可编译、前置后原查询可编译、无关query拒绝、父级与真实请求均看得到完成操作及边界、冷构造不派发；0真实Provider/Native/生产写。通过后才同产品继续D，旧已过门不重跑。不会用本工程门宣称D完成或策略优越。

## 源头修复与实证

三产品文件：graph从原request生成completionOperation并共享完成/前置/范围外分类；laboratory编译复用分类；tool-proof-scope展示同一字段、筛选查询并标completion/prerequisite。不改Native、原件、稿或费用；既有持久工作单仍按原件恢复，新工作单使用新合同。原问题/同状态/实际成功等后端完成条件不放松。

- `slice272-completion-authority-e28-rsBlA7` RED：真实原任务缺completionOperation。
- 同时只读复现：原solve_formation可编译；static→原query误判work_after_delegated_completion；无关fire_zone_exchange竟可编译。三者均未Native执行。
- `...-QZK6w7`：字段与原查询门过，前置夹具漏实际必需unitId，保留失败。
- `...-7OLi7D --remaining-only`：不重跑已过前缀，完成前置/越权/产品请求字段/冷构造门。但复核输出发现夹具未暴露querySpatial、实际菜单空，不能据此声称工具菜单已交付。
- `...-f5CCkE --delivery-only`：仅补上述实际菜单交付，原query标completion、static标prerequisite、无关query不出现，实际Product请求与冷构造通过；禁止调用工具和模型，0Provider/Native/生产写。已过编译门不重跑。

本门证明原局部权限明确送达及输入编译一致，不证明模型下一轮一定理解、部署可执行、Plan收敛或策略更优。正常原反馈/原失败/未知不删，后继仍须实际来源审核。

Harness记录：harnessLoopUsed=true；targetGames=starcraft-tmg；promptPackRoutes=roster_workflow_experiment_planner；harnessToolsCalled=本门无Native；uiTraceEvidence=本门非UI；agentDecisionEvidence=675d46cb原公开blocked理由、f5CCkE工程请求；memoryTraceEvidence=原D未改；trainingTraceCandidates=0。若真实完成操作未送达或无关query越权，停止采用新合同并定点修复；不以字段GREEN替代用户可用性。

## 真实推进与显式绑定占位修复

原D已到r23/e5322、稿ad55d4b7未变，pending空。5c4cdbd5摘要正确区分未执行和不可达；方法034f2a4de5ab899c补读原部署域，第二次重复子路径读取被原流程关闭；34e8a241提出部署→检查→有界到达，但两个目标数组不符工具输入，被编译器执行前拒绝。d3549381随后自动拆成两个单目标并补字段，真实未再部署。

新具体工程缺陷：`domainId:""`带显式依赖绑定，编译却先校验空占位。生产合同已明确绑定覆盖原值；本次让源头validator只在编译阶段推迟显式整字段绑定的值校验，真实执行绑定后仍完整校验，未知字段和错误最终值不放行。不是放松规则或代模型选域，也没有改模型原回复。

| Producer | Consumer | 必须保持 |
|---|---|---|
| 原作者明确bindings及空占位 | 新工作单编译 | 接受声明的依赖；不以占位值代替未来值，不猜值 |
| 指定前序工具的精确原件 | 既有resolveBoundArguments | 覆盖对应字段，记录priorValue与来源；缺值/错值仍失败 |
| 编译后工作单 | 同产品Run父方法/依赖队列及冷恢复 | 只排原动作，不批准Plan、不执行尚未就绪查询；错误回原参数角色 |

`debug-slice272-bound-placeholder-e28.mjs`：c7T0UK具体RED；S2WFRK原完整工作单编译过、夹具错用编译前argumentPointer导致绑定尾失败；MvQkZB仅补绑定部分GREEN。0Provider/Native/生产写。最终空值、缺源、无绑定空值、非整字段绑定掩盖错误均拒绝。只改pregame-bounded-arrival-control-v1的deferred判定，计算版本/算法未变。

`debug-slice272-bound-placeholder-product-e28.mjs`只补同Product交接：旧公开输出注入，不调用Provider/Native、不改原D。WZBNBi夹具错误套用原生产请求身份，被身份门拒绝；B9Jwzw/LIMRcV均停在正常来源补读边界，断言错误要求一步完成。保留全部失败；按用户“明确修复后可追加一次”更正为补读→确认后，只追加一次产品验收。最终状态以CURRENT顶部与该次result.json为准；未通过不能发真实请求。

此前PID25003在会话中断后已确认不存在，不能据旧CURRENT的PID10471继续。没有在途请求或重复重发。

### 追加一次产品门的实际结果（2026-10-30）

用户明确允许后，仅运行一次，输出[vyu89L](../build/slice272-bound-placeholder-product-e28-vyu89L/result.json)。当前请求身份修正已生效，原补读→确认后父方法成为evidence_ready、failedWorkOrders=[]，事件16保存子任务入队；没有Provider/Native/原生产写。

**整个产品门仍失败**：脚本遍历子树时将无`inputs.request`的非工具节点当工具读取，空字段异常发生在第56行，两个查询明细及冷恢复断言未执行。已只修脚本为筛选实际工具角色并安全读请求字段、保留length=2断言，下一记录也保存子队列供诊断。尚未再次运行，本次追加额度已用；不能用前缀通过冒称整门或真实D通过，不能恢复生产。无新的规则/产品源修复。

### 获准重建后完成产品门

用户再次明确允许一次零模型工程重建与余项验证。脚本加入实际编译后`tail-checkpoint.json`，支持仅从该本地断点完成尾部，原件绑定／artifact核对不变，防止再因断言出错重跑已通过角色回合。

一次[l0mlrs GREEN](../build/slice272-bound-placeholder-product-e28-l0mlrs/result.json)：真实Product补读→旧公开输出注入→父任务evidence_ready→部署/检查/两条有界查询依赖入队→冷构造逐值相同。Provider=0、Native=0、原生产写=0。只有最后这一项证明整门通过，之前失败均保留；`--resume-tail`路径本次未运行，不单独声称已验证。

随后同产品打开原D r23/e5322，PID91989／`runtime-e28-product-tail-1793333371755.log`。真实方法回合17b309bc与后续确认已把新工作单落盘为77243543，e5342；原草案不变。部署原字段x/y被Native参数合同拒绝，自动修复器改为xMilliInches/yMilliInches；下一原生实例化明确拒绝4.63英寸路径超过4英寸，e5360，未应用部署。这个失败已带确切距离、当前域和求解器入口交回原修复器，不是工程手改坐标或以失败推不可达。后续状态见CURRENT，不把私有步骤当真实对局。
