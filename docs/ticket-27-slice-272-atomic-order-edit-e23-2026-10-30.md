# E23：增量工作单的原子定位合同

T27/S272，P1/P2/P5。本项只处理新流程真实回复0baf8dab的编辑事务拒绝，不批准其实验结论，不启动新局。

## 事实与设计

原D r23/e5089：回复显式删除旧deploy并把新inspect插在该旧deploy前。输入协议只说“named existing step”，原列表确有该ID；实现却先删除所有目标，再解析插入位置。定位合同没有声明这个隐含顺序。另一怀疑已排除：`/stateRef`是现有工具允许动态提供的顶层字段，空arguments对象可接受其显式绑定，不需修改。

采用确定性原子编辑：先验证全部remove（必须是原步骤且不重复），在局部副本中保留这些步骤作为定位锚点，按原有upsert顺序处理插入/替换，最后统一移除显式删除项。保留、插入和删除均来自模型命令，Host不选方法、不补参数。不存在的锚点、自锚的新步骤、重复ID、删除又改同一ID仍拒绝；后继编译器继续检查依赖、范围、来源和Native合法性。

| Producer | Consumer | 输出与边界 |
|---|---|---|
| 原步骤列表＋模型显式patch | 共享edit mapper | 一个确定性合并proposal及定位投影；不修改原回复 |
| 合并proposal | 原Read Role／编译器 | 保留原scope/问题，旧未改步骤不丢；读取并确认后才能提交 |
| 合并后步骤及真实来源 | 原实验执行/来源审核 | 修改顺序不等于满足原问题。“部署后观察”不能因只剩inspect就算完成 |
| 持久proposal/原调用 | 同Product冷构造 | 保留未确认状态和原账，不执行Native、不清计数 |

新请求标识positionContractVersion=3。历史已有效patch结果不变；本次原回复仅作为明确的工程注入验收，不伪装新模型输出或改写历史版本。

## 单步门

先用同一原付费请求/公开回复复现定位失败，再一次验：原始参数逐值保持、三个显式删除生效、原scope保持，未知锚点/冲突仍拒绝；通过同Product Run注入这一回复，观察真正的编译/补读/保留proposal与冷恢复，不调用Provider或Native。若出现新的确定性失败，停在该边界处理，不用新付费请求找下一个工程错误。

真实效果与完整策略收敛单独报告；不重跑E22及无关门，不清理磁盘。

## 已完成与重验接缝

qUcvuQ真实RED；B7f2OQ定位/冲突已过，同Product实际已保存evidence_ready工作单，脚本误以为必然补读而失败。只修该断言，uDi9PX仅Product后段GREEN：原stateRef绑定有效，子inspect入队但未执行，原scope/草案/调用和冷构造保留。它不证明原问题已完成，无真实Provider/Native/生产写。

现有`revalidateRoleReply`只允许needs_repair，当前已付费、待局部纠错的needs_model_choice不能重验。新增的只是同一控制入口的严格状态分支：当前、无pending、最后一次已存reply正是correction.originalReplyRef、有显式工程原因；保存原纠错/计数历史后设置原reply重验。**不清consecutiveCorrections，不增额度，不发Provider**；运行仍是原Read Role、原请求schema、同mapper和编译器。成功后子工作单仍须执行与独立核对；失败沿原纠错上限停止。不放行状态未知、旧reply或已完成的工作。

先对这一实际入口拒绝做RED，再验证无付费重验、原计数/调用保持、子步骤未执行与冷恢复；通过后原D调用同一产品API，不手改checkpoint或复造原回复。

## 工程结果

- 原子编辑：qUcvuQ RED；B7f2OQ源头定位/冲突和实际角色编译通过，尾断言错把方法入队当等待读取；uDi9PX仅产品后段一次GREEN，没重跑定位检查。实际捕获请求和持久步骤在各目录`request.json`、`step-result.json`；uDi9PX另保存完整隔离checkpoint及派生artifact，不是原生产状态。
- 重验入口：pMomN9 RED，`ROSTER_WORKFLOW_CORRECTION_RESUME_INVALID`；只改既有core同命令状态分支，R4a2E3一次GREEN，原已付费0baf8dab经原request/schema及当前mapper、编译得到方法，调用数仍原2；冷恢复不重发，已完成方法拒绝重复重验。原稿/原件/计数/旧错误保留，0Provider、0Native、0生产写。
- 两产品文件：`roster-work-order-edit-command-v1.mjs`与`roster-decision-workflow-v1.mjs`。没有改Native、事实规则、Plan、回执，`stateRef`绑定沿用已有实现，没有为该字段再写修补。
- PID17861正在打开原D产品单步入口，日志`build/slice272-product-generation-v645-SHfF8N/runtime-e23-atomic-edit-1793313126627.log`。仅打开不自动执行；ready核原r23/e5089后，以同API无付费重验0baf8dab。

`harnessLoopUsed=true`；StarCraft方法纠错路由及原工具/来源合同。原公开回复是本次工程注入素材，不是新增模型行为；UI未测、策略收益未证；无本局记忆/训练写入，`trainingTruth=false`。若重验触发新Provider或改原范围/参数则停止，不能以方法编译成功批准原实验结论。

## 原D实际推进（无新增Provider）

1. 同产品`revalidateRoleReply → advance`实际把0baf8dab重验成功，r23/e5089→e5096，方法result `d6f37e5c…`；原调用数2不变，原schema/回复保持。没有手改checkpoint。
2. 原模型选定的`inspect-successor-0100d6e0`只读完成，e5102，result `c10ddfe9…`。实际phase=movement、父态0100d6e0，8个deploy＋7个relocation域；并非1472的setup空菜单。没有执行部署或其它原生动作。
3. 原件比较确认与已保存`1fd02ba1…`相同，`queryReuse.newObservation=false`。现有防循环门在事实汇总发出之前保存`repeated_inspection_only_batch`，e5105，汇总calls=0。原部署后问题没有回答，不能用纯inspect抵销它。
4. PID17861已closed/exit0。PID22588正打开同产品回交控制器，日志`runtime-e23-owner-handoff-1793313445243.log`；先ready核e5105，然后通过既有`handoffRepeatedInspection`回交策略作者。原菜单/新重复记录/必要问题/历史/稿都保留，不放宽工具范围或删除未知。

以上不是策略验收或新游戏：T27 5/6、余4片、正式2/6、新局0/12。下一不再购买重复菜单汇总，先完成明确责任回交。

## 重复调查回交与真实自动纠错

既有`handoffRepeatedInspection`已在e5106保存报告`68d7781d…`，保留原问题、原观察与重复观察，未批准事实/Plan。作者真实回复`a0c8c889…`识别出只读检查重复且没有部署，拒绝重做相同方法；但同时提交retain与nextInvestigation，原语义门在e5125拒绝这一矛盾，并自动交付11项被引用的已有证据。

没有人工补字段或改决策。下一次同产品局部纠错回复`25e3fde2…`选择investigate，保留原军表/Plan，e5136保存作者结果`5a60eb1f…`并进入局部方法角色。两次作者请求分别324584/357800 units、Provider 19458/13721ms；旧账不重置。这证明该处自动纠错与职责交接可用，不证明新实验能解决整队控点，亦不证明D最终收敛。

新授权只要求在已保存0100d6e0后态上查询单Marine的bounded_arrival_control，明确不能声称整军、未来回合控制或VP。其父级问题仍是双点整队控制，后继必须保留量词及时间范围；更弱的当前动作观测不得冒充第2回合整体可行性证明。PID22588正在同一Product Run单步形成该方法，尚未执行新原生动作。
