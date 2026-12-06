# E75：引用已观测事实，不让模型重抄整份工具回执

T27/S272，D原method:7ecee55db6041226真实失败516a9635。模型把派生actionEligibility菜单抄成91,131字符、122行；原视图是133行、100,542字符。还输出旧包络stopAndReturnToModelWhen。不能只扩大容量后宣称成功，也不能替它补全11行或把派生导航当Native原件。

设计：现有nativeFacts增加明确source_value选择形式（evidenceNumber、pointer、purpose），由Host仅从当前、实际已读、已执行且非unknown的原生来源获取完整原值。旧expectedValueJson断言仍逐值严格比较；字符串null与引用选择不同，两种形态不可混用。新选择不自动认可模型的解读、问题覆盖或策略；独立来源审核保持。视图只允许已有精确来源别名或/receipt路径，actionEligibility展示层不被提升为原生事实。

工程门：本次真实D断点，先实际证据读，再提交来源选择，保存/冷恢复；错来源、未读、过期、unknown、错误断言、展示层地址必须拒绝。仅复现本bug，注入回复明确不是实际模型或对局。原错误回复不能强制升级为通过。

## 当前实现与未过门点

已改native-fact-claims（source_value/assert_value分型与精确取值）、experiment-operation-command（1.2.0及明确来源选择说明）、read-role（生产输入说明）。旧有明确数值断言仍比较原值；来源选择也必须过来源、已读、当前状态、真实原件、unknown等原门。只扩大单字符串容量不是修法；选择原件可避免抄写任意长度数组，原始错误回复未改。

工程记录：
- DzQ6bX：夹具存储哈希与实际store不同，在模型/Native前退出；已改createHash(JSON.stringify)。
- 6qwz9u：实际原件读取已过并保存after-read-checkpoint；旧协议拒绝source_value，正确RED。其后新门不重跑这次读取。
- e75-green-1793412762936.log：新增联合类型的一支未带kind，在模块注册前失败。
- e75-green2-1793412843086.log：kind缺注册器要求的显式长度，在模块注册前失败。
- 已完整阅读注册器规范，两个kind改为minLength=1/maxLength=64；assert_value沿用既有断言文本边界，source_value不用模型复制原值。此最后修正尚未验证。

这些夹具/Schema错误属于本次开发错误，不算模型效果问题。所有工程0真实Provider、0Native、0原生产写。按用户三轮及一次补验规范已停，已发起一次追加定点工程验证问题；未得到回复前不重跑、不发真实模型。若获准，唯一命令是node scripts/debug-slice272-native-source-selection-e75.mjs build/slice272-native-source-selection-e75-6qwz9u（使用绝对Node路径/工作树cwd，复用已过读取）。预期余门为实际产品提交→绑定原值→保存/冷恢复及七类负例，现不得宣称通过。

D控制器55916已close exit0。实际D原断点仍r24，method:7ecee55db6041226 needs_model_choice，最后付费回复516a96353e9b7a112fdce0285c3862cdfd1df3d2196017d3af044f1cfc4c71a6保留，correction=1。无新部署/无重跑旧菜单；只有工程过门后才可在新进程继续该角色。

## 续行前静态交接检查（未追加测试）

核对范围为roster-strategist与roster-planning-workspace的expectedValueJson/verifiedNativeFacts消费者：实际角色执行器调用verifyRosterNativeFactsV1并把Host生成的verifiedNativeFacts持久保存；新的source_value也走同一结果字段，独立来源/覆盖审核未被旁路。遗留projectRosterNativeRejectionRevalidationV1的JSON解析仅用于旧数值断言重验，不用于新的来源选择。该静态检查不能代替尚未获准的产品单步、负例和冷恢复门。

确认C55915与D55916均已退出；不是仍在后台等待模型。继续开发所需两项授权尚未收到明确回复，自动长期任务续行不清除这两项限制。

## 2026-10-31 02:48Z 用户授权后的实际验证

用户已允许C一次作者修订＋复审、D一次工程补验；此前“授权待答”只代表历史停点。D授权门0Rk4Zc（e75-authorized-1793413756010.log）进入实际产品后，正确报evidence_not_read：夹具请求了83,974字符的整份/receipt/actionSpace，却未获整份正文送达资格。6qwz9u证明的是实际fetch，不是整份read；先前将其写作“完整已读”不准确。实际请求将原件拆成确切JSON子字段，其中/receipt/actionSpace/actionAvailability的12,951字符正文完整送达。未读守卫没有放宽。

已修夹具：复用6qwz9u的fetch断点，仅引用已完整送达的actionAvailability子字段；验证请求中的精确送达项，明确整份父菜单不算已读；同时按真实store解包原生回执而不假定总有value层。原断点、回复、军表/Plan和费用未改。额外门尚未运行，已按用户停止规范询问一次定点补验。此时0真实Provider、0Native、0原生产写，不宣称工程通过或恢复D。

C的比较作者/复审不使用E75实验事实结论接口，复用已通过E74交接证据独立推进。本次grant通过既有HTTP recover-comparison登记，prepare-only未调用模型。作者读取3项已存证据后返回7bd25e59，后继唯一复审4f31379b21971395e0e2已排定；不启动新实验或对局。

## 最终定点工程准出（2026-10-31，本次额外授权）

用户允许再补验一次，唯一执行日志为`build/e75-authorized-exact-field-1793415783561.log`；PID39800正常exit0。结果目录`build/slice272-native-source-selection-e75-Y5dmaw`，`result.json`为passed。复用6qwz9u实际fetch断点，不重跑已完成读取。

通过范围：同一产品角色接收source_value选择 → 从已实际送达的原生actionAvailability字段绑定精确原值 → 保存角色结果；冷恢复后事实绑定、旧失败/费用/草案不变；错误断言、混用选择和断言、未读、过期、展示层伪装原件、缺来源、unknown七类均拒绝。夹具还核对实际请求确实完整送达所选子字段，且没有整份父菜单的已读授权。来源选择不批准问题覆盖、战略解读或最终Plan。

本次1条明确标记的工程注入回复，真实Provider0、Native执行0、原生产写0；脚本结束逐字节核对原D workflow未变。仅更新验收记录，不新增生产代码、不重跑此通过门。D E75工程阻塞已解除，真实模型是否正确使用新协议尚待；本次不调用模型、不恢复原D、不启动对局。C仍停在第四审3bce8115，不因D工程通过解除C战略论证缺口。正式产物2/7、T27 5/6、T23 33/36、相关余4、新局0/12。
