# E200：Plan 文字修订后的初始保留责任链

T27/S272，P2/P5。C r24作者已明确retain、无新实验，真实结果18b2b040；正式外层却NO_READY_WORK。原因：通用closure-reconsider生产者交付previousComparisonClosure（reviewKind=initial_retention），初始保留消费者只识别initialComparisonQuestion。不能要求模型再填写内部责任标识。

字段归属：旧关闭记录/原问题/原审核身份由Host保存并核对，模型retain及公开理由原样保留。共享初始保留模块统一解析直接初始问题、跨Plan既有typed关闭记录、审核反馈三种来源；不得从自然语言猜身份。保持当前版本独立审核、旧审核计数、未测假设，不自动批准新Plan。

验证入口 scripts/debug-slice272-retention-lineage-e200.mjs：原C隔离store，正式prepare阶段RED → 自动排当前作者的既有三项审核 → 实际审核请求收到当前选择/原问题/未测边界 → 冷恢复。0Provider/Native；复用E198关闭执行证据，不重演旧审。原C、旧调用、费用、军表/Plan不变。

## 实际工程结果

Ohob8L同产品3/3、0Provider/Native。真实RED为正式阶段没有当前审核；修复后正式阶段创建r24保留审核（第3次，未清旧次数），实际审核请求接收当前作者18b2b040、原问题、原held目标和未测假设；冷恢复保持，原C字节/草案/费用不变。仅核对职责交接，不注入审核通过，不宣称Plan已通过。

源码仅roster-initial-retention-v1.mjs：共享解析previousComparisonClosure.reviewKind=initial_retention对应原审核中的initialQuestion与heldComparison；当前评估、审核反馈链、历史保留读取均使用同源类型关系。显式closure与新设计权限不改变。

## 真实续行

原C r24在正式产品自动创建当前保留审核；两次真实回复（先精确读取、再审核）后initial_retention_tradeoff/premises/scope三项均supported，必要事实/作者未决为空。明确保留当前Goliath配置和可选未测假设，不宣称已测更优，不再重开同题。当前组件事实、预算事实、选择已声明审核已supported；全域最终审核仍在进行，尚未发布成品。
