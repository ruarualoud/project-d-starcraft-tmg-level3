# E94：场景输入在编译与执行共用源合同

归属 T27/S272 P3/P5。当前 D r24/event7377，真实方法 91333d90、paid 2ff1b284：宣称减少模型，实际仅空 placements 场景和 inspect/占点/Supply 查询，未执行任何 Native。

## 本次边界

- Producer：实验角色的原工作单；Consumer：工作单编译器及已排队工具执行器。二者调用场景模块同一纯输入校验。
- 静态完整 spec 编译前检查；动态 spec 在依赖绑定后检查，不能猜未来值。历史成功原件恢复不重验或重写。
- 错误返回原代码、字段和源合同，经现有失败→方法修复→父级交接；不新增模型角色，不让 Host 选位置、死亡模型或策略。
- 明确能力：geometry 只改变位置/允许的阶段；Supply/marker 查询只读既有状态。减少模型不能用空 placements、子集 modelPositions 或文字声明表达；若需伤亡，使用已存在的 Native 条件动作及实际结算，或交回明确的作者选择/能力缺口。
- 本次不新增死亡模拟工具，不证明未知损耗分配，不把累计最多损失6人解释成必定损失6人。

## 验证

用该真实工作单先复现编译误放；修后在同 Product 上推进已排队 scene，必须在 Native 前返回同一错误、后继测量等待；保存、冷恢复，实际修复请求收到原条件和能力边界。Provider/Native/原工作流写入为0；原历史及费用不变。结果待填。

## 实际工程结果

- RED：`build/slice272-scenario-preflight-e94-Y89Y1e/result.json`，真实原单被编译接受。
- 修复：场景源模块导出同一纯参数检查，编译静态 spec 与执行绑定后 spec 共用；历史成功回执恢复先返回，不重签。能力说明明确几何/读取不会生成伤亡，不能用字面损失上限代替已结算后态。
- 一次 GREEN：`build/slice272-scenario-preflight-e94-4nlRFZ/result.json`。source-and-compiler、product、cold-request 三项全过。具体字段返回原角色、兄弟查询等待、唯一修复任务、原草案/原件不变。
- 0Provider/Native/原D写；测试使用真实失败工作单与原产品 Run，外部能力设拒绝执行，仅恢复已有回执。不证明策略提升或新的伤亡工具。已过不重跑。
- 原 D 控制器正在打开；仅继续原具名 scene 和修复角色，不自动全队列，不新建军表/房间。

## 原D实际应用与尚未完成

原单场景以2071f416返回PREGAME_LAB_BRANCH_PLACEMENTS_REQUIRED、executed=false、not_dispatched。自动生成input-repair，真实Flash paid2e042844返回，产品结果2f947c1b。模型自行补4队位置，明确几何不生成伤亡；同时只提交一个新的满编场景，不能据此声称损耗问题已答。没有执行该新场景，等待修实验目的/可观测效果的交接；不要再次重复旧满编基线。

实际D r24/event7390/draft534b13ba未变，accepted=false；后继具名source-revision:order0:scene-reduced-1:input-repair:order0:scene-reduced-1=ready但暂不派发。原source-revision工作单结果的evidence_ready只表示被编译，不代表有效测量。

本次1真实Flash：207679输入+2249输出=209928units；上一停点1请求150406units另保留，两次合计360334units；不猜人民币费用。原paid、费用和历史不删。控制器已发送close，无在途请求。

### 下一项（未实施/未验）

需要把“参数修复成功”与“足以回答原损耗问题的方法”分开：现有geometry和Supply/marker查询不产生伤亡；源Plan只声明累计损失上限6、未给出各队/各模型分布。查清同一角色是否应先交回作者明确一个有决策意义的条件，或是否确需新增显式假设损耗工具。不得Host代选死者、伪造Native结算或偷偷把必答项判成通过。当前只修了两处消费端共用源合同和能力说明，并没有通用语义实验设计门。
