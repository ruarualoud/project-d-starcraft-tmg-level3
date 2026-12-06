# E96：参与者前态与操作后态的事实归属

T27/S272，P1/P3/P5。E95真实方法已由重复摆放转为有界攻击，场景10b3f892、inspect abfa7f15；原D r24，军表/Plan未改。

## 具体缺陷

participantConfigurationCheck在Native操作之前读取，baseStateHash=9c0c775b、Adept在场数0；scenario结果和inspect在576537da、Adept在场数4。源字段本身未算错。展示把前态检查附于后态回执且没有明确阶段；controlDiagnosticSource进一步用body.stateRef（后态）绑定前态的onTable值，是真实工程误绑定。汇总fcbd1794引用了0，但未分清前态。

## 最小修复合同

1. Host统一投影配置检查的操作前态身份：仅用检查自身sourceStateHash/baseStateHash/contextRef；缺失保持未知，禁止借用后态身份。
2. 原生生产器明确场景数值属于操作输入；新视图、历史视图当前读取、事实包共用同一投影，明确前态数值不证明后态。原数值和不可变原件不改写。
3. 控制诊断引用sceneParticipants时绑定前态，后态菜单仍绑定后态；不更改原生合法性、选择目标或策略判定。
4. 用本次真实原件RED→状态绑定和显示→同Product真实读路径/注入结论/父级交接→冷恢复；零真实Provider/Native，原D不动。已过的E91–E95门不重跑。通过后才恢复具名原方法。

## 验证记录

- k4umBC RED：实际前态9c0c775b的onTable=false被确定性解析器绑定到后态576537da。零模型/Native/生产写。
- 5个生产模块已修：state-reference共享前态投影；participant-configuration生产标注；receipt-view新/旧当前视图；experiment-source-facts v9；native-fact-claims诊断精确绑定。数值、原件与规则不变。
- 定点GREEN运行中，PID53159，build/e96-green.log；不重跑E91–E95。原D控制器30212正常close/exit0，无在途请求。下一原D方法为…:repair-policy-owner:v1:investigation:method:f1fde130c697c84d，工程未过不得调用。

A7k5tZ已通过input-state-binding-and-views；随后夹具把工作结果hash当注册工具body引用，在number查询处失败，未调用注入Provider/Native。已改按tool:workId定位并核对body等值；54041仅续未过产品项，前门不重跑。

第二段实际读取门已过，不重跑；注入strategy_required夹具遗漏unresolvedQuestions，被现有合同正确拒绝。检查保存的真实请求又定位到另一个受影响接线：叶子字段读取没有带前态归属。新增第6个源文件read-context，让同源事实包也附到局部字段读取；不更改实际值/读权限。按既有明确修复后追加一次授权，只续最后结果/冷恢复，跳过前态视图和已通过读取。

## 最终工程结果

A7k5tZ四门全部passed：input-state-binding-and-views、product-read、product-control-handoff、cold-recovery。各已过部分均未重跑；末次PID59458 exit0。累计3次明确标记的离线注入，0真实Provider/Native/原D写。已保存原C/D与费用不动。实际产品请求包含operation_input，绑定的false只属于9c0c775b，不属于576537da；原始数值未修改。

改动6生产文件：roster-workflow-state-reference-v1.mjs、roster-participant-configuration-v1.mjs、roster-workflow-receipt-view-v1.mjs、roster-experiment-source-facts-v1.mjs、roster-native-fact-claims-v1.mjs、roster-workflow-read-context-v1.mjs。不是更改Native合法性或替模型选策略；真实后续决策仍需观察。

## 原D真实复用观察

原62463调用af4a8df7（126667输入+2874输出=129541units，14664ms），已不把Adept前态不在场解释成后态不能射击；它选择实际菜单允许的另一支Marine目标，明确作为条件场景选择。没有重新摆放/重建房间。原生动作原件尚未完整送达，产品正常补读1条→8c8c04b0，待同一方法确认，尚无攻击执行。目标改变不能冒充原Marine1特定结论；骰子尚未选定，Native合同仍需显式值。

## 真实继续：参数合同仍由来源给出

同方法第二次请求169201units（166376输入+2825输出，13436ms），result86eb0071完成已送达来源确认。两次共298742units；与E95本轮5次850576合计7次1149318units，金额沿原账，不估造。原D到r24/event7499/draft534b13ba，攻击工作207fa831 returned_to_model，code=PREGAME_LAB_NATIVE_ACTION_CHANCE_OUTCOME_REQUIRED。Native要求25个d6：hit8/surge1/armour8/evade8，由原生合同返回，不由模型决定数量。未提供结果时没有掷骰/伤亡执行，原模型的“explicit dice”文字不算真实参数。源修复任务已ready并通过原控制器具名继续；后续占点和Supply依赖仍等待，不将未发生攻击写成结论。

自动纠错已通过：91387f6d接受源合同并补入25个显式条件骰，failedWorkOrders=[]，只替换原失败native_action，未重建场景/军表。257563units（255054+2509），15609ms；本轮累计8次Flash1406881units。原D r24/event7507。下一执行…:attack-marine:input-repair:order0:attack-marine-repaired，后继依赖保持原链路。

原生修订攻击9cc71955实际ok，25个条件骰一次Native转换，后态e123b85e。事件ranged_attack_roll_resolved_pending_defender_casualty：casualtyCount=1，4种合法移除选择；待防守方分伤，尚未实际移除模型。原失败依赖已自动接到修订结果，原marker-control和supply-projection恢复ready；r24/event7514，军表/Plan不变。不能把攻击完成等同损耗传播已证明。下一沿原查询/汇总反映待分伤状态，由现有方法角色选择后续合法分伤，不由Host代选。

## 本轮真实观察终点

原D r24/event7544/draft534b13ba；marker c13e236c与Supply c0d67e51均ok并绑定攻击后态e123b85e。汇总先准确读取两份查询，再产出1304755f：明确1个待分伤、4个合法选项，所有Marine仍6模型/Supply1；没有把待移除说成已损失，没有宣称VP或未来控制，也没有把实验成功等同方案更优。下一方法为review-resolution:r24:combat_and_losses:method:df868c88d381eaf7:source-revision:order0:scene-reduced-1:input-repair:repair-policy-owner:v1:investigation:method:250062295e6a4ed5（ready，尚未请求），需选择合法分伤后再判断损耗影响；已有攻击与两查询不重跑。原控制器62463空闲，无在途模型。

本轮E95–E96累计10次真实Flash/1512168units，最后两次汇总44064与61223units（3921ms/7975ms）；金额保留原费用账，不自行猜价。本轮没有新对局、无原军表/Plan变更。正式产物仍2/7，不能报C/D验收完成。
