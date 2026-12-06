# E193：方法编辑的候选参数所有权

T27/S272，P2/P3/P5的已知门缺口。D第三答e957dd87已经选定comparison-alternative和合法编辑包装；candidate_context另带argumentsJson={}与bindings=[]。这些字段属于Host，既有投影器会从作者候选确定性生成实际参数。旧严格Schema把无作用空占位拒绝，下一答又回退包装。

修复边界：仅在显式kind=comparison_candidate、operation=candidate_context且已给candidateChoiceId的步骤中，去掉空对象JSON和空bindings；非空、矛盾、未知字段不删。首次方法、增量编辑和付费恢复使用同一投影；原件不改。位置beforeStepId由模型原明确选择保留，绝不填默认替它排顺序。

恢复：同工作/当前scope、无pending，只在后续失败答没有改变实际候选/步骤参数/移除/完成目标时复用最近正确包装的付费答。记录旧失败和恢复理由；仍过普通来源、依赖、范围和Native门。不得调用K3、不造回执，不把方法修好等同实验成功。先真实RED，再Product本地消费/父级调度/冷恢复。

## 用户最新要求与在制状态

用户要求先纠正开发规范，并将所有参数的工程装配真正落实；见implementation-standard-2026-11-04。当前7处源码改动尚未运行GREEN产品验证；当前scope/恢复资格仍需检查，不能据此恢复D。空字段消除只是兼容性部分，不是通用参数接口交付。后续先列首次、编辑、纠错、旧付费恢复消费端覆盖，完整完成Host参数责任，再验证和调用。

## 参数接口改造验收卡（P2/P3/P5，2026-11-04）

- 约定：模型只提供语义值，工程装配调用；当前D的场景构造与整次射击查询先经共享源Schema转换，不再重写argumentsJson。
- 唯一来源：scenario原生spec合同；ranged activation源合同；Native继续判断合法性。
- 消费入口：experiment-operation的首次方法；work-order-edit的增量修改/纠错；read-role的存储回复回放使用保存请求版本。新增接口与旧付费回复分版本，禁止改原件。
- 实现顺序：先源Schema/共享编译器，再首次/编辑接线，再同产品交接与冷恢复。不能仅因共享helper通过恢复C/D。
- 当前已知失败：D e957dd87空Host字段被拒，下一d327f4b3包装回退；原RED e193-red.log复用，不重买回复。
- 验证范围：源字段值保留、内部身份不由模型填写、首次与编辑编译一致、旧付费请求保持旧格式；未覆盖工具/guard/source引用单独列明。
- 当前总接口仍未完成；此步不宣称31操作或全部空间子查询已完成，不新增生产请求。

## E197 当前D回复的同义绑定（2026-11-05，P2/P3/P5）

真实RED：build/e197-scene-duplicate-red.log，alternative-scene已有sceneSource.prior_step=alternative-candidate，同时bindings完整重复同一/stateRef来源，旧Host一律报saved_scene_source_conflict。共享来源编译器仅对严格逐字段相同的Host派生绑定消除重复，记录转换；不同来源、子字段、额外字段、args内身份仍拒绝。首次/增量/旧答恢复都调用这一个编译器，不改候选/场景/顺序/规则。

只复用真实已付费答，经已有恢复入口进行同产品消费；先局部验证已知重复与冲突，再同产品确认恢复记账/任务/冷恢复，不重新购买模型答、不执行火力测量。必须保留原4次付费请求/回复与失败，源恢复不能等于策略或原生测量完成。

## E197 实际完成与剩余边界（2026-11-05）

局部证据 build/e197-local-result.json：4项通过。除严格同义绑定消重外，恢复资格曾错误要求工作绑定等于整个scope；已改用现有工作图的实际依赖有效性，仍逐项核对该工作声明的绑定。依赖没有声明Plan时，不能把缺少Plan绑定误报为过期。候选、来源、参数、顺序及非空冲突检查保持。

同产品消费 build/slice272-paid-method-e197-TQ6TWd/result.json：3/3，通过恢复命令→消费原e957dd87回复→保存待来源确认→冷恢复。0新Provider、0Native，原4次调用、失败、草案和原D字节保留。第一次产品断言错把内部准备字段猜成其它名称；实际消费已经成功，修正断言后只读保存结果和续冷恢复，没有第二次消费。夹具错误单独保留，不计产品修复。

真实结果是 source_confirmation_required，尚不是实验已测量、方法全部批准或Plan通过。这项证明直接使用正式Run恢复入口；尚未证明正式Journey外层自动触发并实际续产。原D未恢复，K3继续用户暂停。来源确认与后继调度必须保持原产品链路，不能将本3/3扩写为全31操作恢复通过。
