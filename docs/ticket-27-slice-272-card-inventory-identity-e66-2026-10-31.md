# E66：Plan卡牌记录键与Native实例身份的衔接

T27/S272，P1/P5；当前C r21、D r24，未准出。

## 具体错误与边界

D的final-review:r24:component_choices:check:1在模型发送前报ROSTER_INVENTORY_SOURCE_UNAVAILABLE，声称tactical_cards:barracks不存在。实际candidate已选Barracks、Proxy、TechLab三卡，Plan用途instanceId沿用recordKey；Native行以player1-tactical-N表示实例。当前写稿接受这一表示，但库存提取器只比较实例号。不是缺规则/缺卡，也不是模型计费请求失败。C沿用实例号因此没有触发。

两控制器已停止；D停止时没有pending调用，check2在停止前已正常返回读取，保留。原Plan/原回复/费用/失败不修改。

## 最小合同

1. 当前Native库存仍是唯一事实来源。原Plan记录和文字不重写。
2. 共用身份解析：规范实例必须同时匹配类型与recordKey；仅当卡的instanceId等于其recordKey且当前库存唯一时，接受记录键别名，显式记录from/to及绑定依据。重复记录、跨卡实例冲突、未知ID不猜测。
3. 库存提取请求使用解析后的短主体，真实Native比较仍使用原实例号。
4. 复用已有未派发审核源修复入口：只在原失败、原inputRef、原当前scope、无pending/已发调用且唯一映射证实后恢复同一工作项；保留原失败，幂等一次，不清计数。

## 定点工程门

脚本scripts/debug-slice272-card-identity-e66.mjs，从实际D工作流建立内存覆盖；零真实Provider/Native/原生产写。先复现，修复后同一产品恢复→实际请求→明确注入的45气卡费用抽取→原生对照→保存/冷恢复。其余句子明确标未评，不冒整稿通过；另覆盖重复/未知/跨卡冲突负例。只跑本门，不重跑C已过六项或E63–65。

状态：RED执行中，尚未修源，不调用真实模型。

## 工程结果

RED：slice272-card-identity-e66-NzpyU2。原工作保持needs_repair，具名advance无法恢复而选择了另一未完成检查；Provider/Native/原生产写均0。这与原生产的ROSTER_INVENTORY_SOURCE_UNAVAILABLE停点共同复现故障。

唯一修后GREEN：slice272-card-identity-e66-qlNQwT/result.json，3项全部通过、1次明确工程注入，真实Provider0、Native0、生产写0。相同Product原工作恢复，三张唯一卡别名正确；规范实例与三种拒绝边界通过；费用按真实Native行核对，其余未评断言保留requires_revision；冷恢复不重发、不改原草案。未重跑E63–65或C已过审核。

生产文件仅roster-inventory-claims-v1.mjs与roster-workflow-review-repair-v1.mjs。前者共用精确身份解析并记录请求绑定；后者复用既有reconcile_review_request_shapes，保存原失败与原输入，且仅对未发出的唯一映射故障恢复一次。没有改旧Plan或付费输出。

工程通过后再启动同版C/D原断点。D下一仅原库存检查真实调用；C新增EngineeringBay改变生物单位攻击/防御能力，下一伤亡与计划衔接复审有直接影响。未改的地图/计分不据ready列表盲目重跑。

## E67：明确字符串不应继续付费纠格式

E66真实恢复后，原D库存检查两次回复均将compositionKind的expectedValueJson填为small而非带内层引号的JSON字符串。两次请求/回复均保存，第二次确实收到了7条value_json反馈，不能归为错误反馈漏传。第二次相同结果后立即停住，不继续第三次重问。

最小兼容解码：仅对本来就是字符串值的compositionKind接受明确单词写法，保留原字面值并记录无语义变化投影。绝不读取Native值来猜改成small/large；未知字面值仍由Native比较判矛盾，破损引号、数组和数字继续原严格路径。旧JSON表示仍支持。

T2zEEL用原付费回复复现7个格式错误；唯一修后门执行中。通过后走已有revalidateRoleReply重解释原回复，0额外Provider，不新建请求、不改军表/Plan/费用。控制器仅加此既有方法的具名命令。

E67首个修后门OQOv8x发现测试假设不成立：不能假设付费回复所有字段都正确。7个composition已解码且匹配，但另有“90未花气体”被模型映射成vespeneSpent=90（真实已花110），错误比较尚存在；提取字段表确实缺vespeneUnspent，虽Native预算原件已有。此项记E68，不手改模型答案，不把格式修正当整份库存通过。E67夹具仅纠正通过标准：规模匹配，另一矛盾必须保留，整项仍requires_revision；随后只补同一工程门。E68补齐字段与旧误提取回交之前不恢复真实请求。

E67最终75teBN限定工程通过：原付费回复无新增调用重解释、7个规模比较匹配、错误库存比较仍requires_revision、冷恢复及原件/账本/草案保持。OQOv8x失败是夹具过度假设全部正确，已原样保留；不将气体误提取称为正确Plan错误。当前原生产D尚未执行该重解释，必须先完成E68才能续行，否则会把错提取送给作者。

## 下一具体工程缺口 E68（未实现）

真实第二次请求7b9628acbfcbd1c4de3765b9af9780207f7f9ab9f8f9745369bbb738798a78c0，回复b79684d43cc3347649f70f301bc7230d5a6ea9bf2a84365fa0cf6748cfa6a536：原句"The 90 unspent vespene"被提取为vespeneSpent=90，Native已花110。NumericFacts目前复制audit.summary，未把audit.armyResourceBudgetResult的vespeneLimit/vespeneUnspent投影给库存角色；库存字段枚举也未提供这两个字段。已有candidate-facts视图有正确预算字段，但这个提取角色未接入。

下一先将原生预算具名值和字段路径交给同一库存提取合同，区别已花/余额/上限，不能用一个字段代替另一个；旧误提取须回提取角色，不能手改付费回复或让作者改正确的90余额。先用这条原始错误做同Product工程注入/下一请求/保存/冷恢复，再允许真实调用。未补这条之前C/D均关闭（20440/20447已exit0）。

C r21当前组件父4976596c已通过，计划衔接9e13ff1a八检查无必答未解。伤亡66b6f347承认预算是已有声明，却又列author_decision要求再确认3/6/9阈值，属于待正常申辩的审核异议，不是Host直接改Plan或批准。三域地图/计分/对手当前版尚未复审，旧通过证据保留，不因ready列表盲目重买。
