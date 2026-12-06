# E84：真实设计回交与单位数量接收修复

归属T27/S272 P1/P2/P5。正式产物仍2/7，余4片。原C r21，A/B/D与对局不动。

## 真实推进

purpose:v2已完成设计返回：单单位攻击工具不能宣称两单位顺序合击；费用110仍未证。首次回复后ENOSPC，经原产品saved-reply恢复消费，未重买。作者形成新比较提议，但保留1槽旧数字。审核实际回执8d49d941…带15个fact_claim_quote_not_authored；原句实际存在，失败来自token带单位而接收器只认裸数字。

## 本次工程边界

Producer是审核选择不可变作者原句、事实ID及原文数量；原件值继续Host提供。Consumer是fact-slots接收器验证原句、完整数量、单位。接受280 minerals / 280-mineral等同一单位表达，不把280 supply当矿、不截取1280里的280。

同一精确引用已经绑定当前单位时，Host核对其中唯一的Supply/该单位槽位类别数量，防止审核选择成本却漏掉同句1-Elite-slot。不从全篇、角色名称或不同单位推断事实；不把预测和偏好变事实。确认矛盾后沿现有Product父级交回作者，提供原句/claimed/actual/source；不要求作者改变战略。

付费回执保留；工程注入使用原回执，0模型/Native，不改原C断点。先复现本次原回执误拦；修复后一次验证完整token/单位边界、Host发现槽位矛盾、父级排入作者、落盘冷恢复实际请求含纠错。原E80–E83门不重跑，通过才消费原付费回执继续C。

## 父级追加定位

数量接收/事实矛盾/单位边界3项通过aiC4sr，不重跑。剩余父级fsowV5复现：已成功准入的事实合同v3不被旧版仅认v2的窗口识别；把新的设计返回与上一轮失败混算成三次。修复为同样按精确Host准入身份接纳v2/v3，仍核对当前purpose/result/context/approval，排除已退休授权。历史次数与回执不清零，只确认成功准入之后确实是新窗口。使用保存的handoff-checkpoint只验证余下父级与冷恢复。

## 工程结果

- X1LpY7：原付费回复同Product RED，15条数量token误拦。
- aiC4sr：接收、事实矛盾、单位边界三项通过；父级未派单，保留失败。
- fsowV5：只复现父级；确认已成功v3准入未被窗口识别，保存handoff-checkpoint。
- PAYe2r：复用三项已过和保存断点，父级调度/持久化/冷请求PASS；0注入、0Provider/Native、0原C写。真实审核supported未覆盖原件2槽，作者收到确切差异。

实际文件：packages/roster-strategist/roster-decision-fact-slots-v1.mjs（数值单位和局部引用事实核对）；roster-comparison-value-review-v1.mjs（准入版本识别）；对应具体bug脚本。未运行全量/旧门。

## E85槽位类别与完整单位名

真实作者fbe19ba4已修为2 Elite army slots；后续paid59666008仍因接收器只认Elite slots误拦4处。oa3fZD同Product零外呼RED已确认。按原件类别与slot/army slot语法组合识别，不逐单位硬编码类别、不丢单位来宽松猜数；Core不能当Elite。沿同产品原付费回执重验、父级设计排队和冷请求做定点验证，E84已过不重跑。

E85 furzWa PASS：原paid重验、单位类别边界、父级purpose:v3排入与冷请求均过；0Provider/Native/原C写。无需再次生成同一审核。

## E86编译失败后的误导性策略诊断

v3真实设计补mathKind后，出现endpoint不同以及“所有分支选择相同”。后者确为工程错误：intent编译失败没有outcomes，旧代码将空集长度0判成选择无差别；实际作者支持/反驳分支分别保留/替换。仅成功编译后才判断分支差异，并去重同因错误；真实endpoint不一致仍须设计角色纠正，不由Host替改注册策略。

XSp1k1夹具直接喂原wire未过内部投影、BfQKmU夹具未考虑第三次本地重验已进入needs_repair；均0外呼、原C不动，未算通过。修夹具走完整产品投影/有限追加续行，检查当前local_contract_feedback而非整个历史。用户已授权明确源修后一次有界续行；不删旧错误、原回执、费用。原E84/E85门不重跑。

E86 ko7XQ7未过是夹具取旧resultRef：第三次本地解释触发次数门，最新错误已先持久到operationState.correction，旧result按设计保留。源修后的当前诊断不等于旧结果。按用户已授权“明确源修后可追加一次”，只补当前控制/冷请求一次；无新的真实请求。

## 本轮最终结果与停止边界

E86最后一次补验build/slice272-intent-diagnostic-e86-4crjUm/result.json仍未通过：最新operationState.correction.errors没有满足夹具预期的endpoint错误断言。原报告在断言前没有保存activeErrors，现有结果不足以判定是新源逻辑、产品控制状态还是夹具期望的问题。已把activeErrors/workFailure移到断言前记录，并在异常出口保存failure-checkpoint和内存原件；这些只是诊断代码修改，未再次运行。不能把E86记为已修好或已集成。依用户三轮停止、明确修复后一次补验规则，本轮额度已用完，停止此验证循环及后续真实调用。

原C最终draftRevision21/event9002，draftRef 9dbcdbfec6ea6b1b94d8c7bda2a0e8fcfe1bcb7efbd1c061a62cca2bf05a70fe。purpose:v3停在needs_model_choice，resultRef 5825d5f87babe6f83d6e01d0cf213b4842cfe621f892a985cafc0091ee5f97fa；callCount3、consecutiveCorrections2、pending=null。原C未受E86隔离门写入。所有本轮生产控制器退出码0，已关闭；D未动，无战斗/Native比较执行。

实际推进是：v2识别工具能力边界→作者重提单攻击者比较→Host指出槽位事实矛盾→作者修正槽位→事实审通过→v3读取14项材料并设计实验。未证明新比较具有策略增益，没有改变军表或Plan，不把来源审核通过当作策略更好。Goliath1/2同配置的比较是否真正回答军表边际价值，尚无实验证明。

## 最终文件差异摘要

| 文件 | 本轮修改 | 验收状态 |
|---|---|---|
| packages/roster-strategist/roster-decision-fact-slots-v1.mjs | 原句数量与单位按来源类型解析；同一绑定原句中的Supply/槽位确定事实核对；类别与army slots完整单位名 | E84 aiC4sr、E85 furzWa通过；不保证自由文字语义穷尽 |
| packages/roster-strategist/roster-comparison-value-review-v1.mjs | 精确准入身份识别成功v2/v3，排除退休授权，保留历史计数 | E84 PAYe2r父级、持久化及冷请求通过 |
| packages/roster-strategist/roster-comparison-decision-test-v1.mjs | 仅成功编译的intent比较分支选择；诊断去重 | E86未通过，不可按已验证使用 |
| scripts/debug-slice272-quantity-claims-e84.mjs | 本次真实数量误拦、绑定事实及父级缺口的定点产品复现 | 仅对应门，已过不重跑 |
| scripts/debug-slice272-slot-unit-e85.mjs | 本次完整槽位单位误拦的定点产品复现 | RED→GREEN通过 |
| scripts/debug-slice272-intent-diagnostic-e86.mjs | 本次错误级联诊断的定点复现、控制状态与失败断点保存 | 当前未通过，新增失败记录尚未执行 |
| CURRENT_WORK.md、根TASKS.md、本报告及根PROJECT_MEMORY.md | 实际停点、证据、已验/未验边界与耐久事实 | 文档更新，无全量验证 |

本轮11次Flash，输入1594477、输出23700、共1618177units；服务商回执延迟累计191299ms，不等于端到端耗时。费用原记录保留，未在此推算人民币。已付费回复的本地重新解释没有重复付费请求；工程门0Provider/Native，不以丢弃旧错误凑通过。ENOSPC后的原saved-reply恢复成功，本轮没有清理磁盘。

后续交付顺序：先解释并完成E86唯一未过产品门；再由设计角色处理当前endpoint合同，保留已读证据；然后才续C条件比较/根级收尾，并处理D既有场景queryRepair缺口。当前正式产物2/7；T27 5/6、T23 33/36；余4片272/248/249/250，新对局0/12。

Harness记录：harnessLoopUsed=true；game=StarCraft；角色为局部设计、战略作者、事实审核；入口为同Product advance/revalidate/comparison-progress。此轮无UI追踪、无Skill/训练真值晋升；关键请求/回复/纠错和费用原件保留。
