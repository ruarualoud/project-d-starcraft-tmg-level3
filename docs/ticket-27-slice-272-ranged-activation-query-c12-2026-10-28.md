# T27 / S272 · P3 / C04 / TG07：有界射击序列查询

## 结论与未完成边界

本轮新增 `ranged_activation_probability`，从显式武器顺序和策略计算**单单位、单次激活中所选射击序列**。查询已接入共用 Spatial Rules Adapter；赛前实验室使用该入口，不另造实验规则器。

原生执行接缝、12条两批轨迹、Marine三武器、Goliath四武器及共用产品入口通过限定工程验证。尚未形成高精度双方比较，尚未交给原战略负责人采用，**不是正式Plan、真实模型收敛或战略优越性证明**。

T27 5/6，T23 33/36；相关剩余S272/S248/S249/S250四片；正式Plan0/6，新局0/12。原 `TuWd9D` 仍step47/event3902/r4，准备好的strategy-frontier未提交回复。原生产E7Jbhw、旧B/209/A–F、对局和费用均未修改。所有本轮进程已退出，Provider调用0。

## 实现：复用规则，不手算下一状态

1. 请求明确单位、武器profileKey顺序、每批目标/参数、Precision选择、伤亡移除偏好、样本数与种子。当前明确限定双方可选反应全部pass；不暗选最优武器或反应。
2. Native查询批次持有自己的不可变状态、预览和上下文。新增`applyChance`与公开Apply进入同一个`applyVerifiedRangedChance`，外部不能传入假上下文或假计算结果。
3. 每批固定种子产生均匀d6样本，用实际反应窗口、伤亡窗口和Native结算取得后态。下一批重新读取这个后态的合法域，因此伤亡、Damage Marker、Supply、已用武器、Sidearm及普通模型使用记录真实承接。
4. 所列射击结束后，经Native完成序列。目标被摧毁不自动改打其他目标。可选后行动能力不在这个查询中；不模拟对手下一次激活或整场比赛。
5. 完整样本返回均值、标准误和逐批来源。伤害字段明确为`incomingDamageIncludingOverflow`，不等于有效损失；另列伤亡、Supply损失和逐个被移除模型。任何未完成分支都使整体估计为空，错误及部分轨迹保留；公共入口在`repairContext.partialResult`返回，不填零。

这是固定种子的抽样分布，不是精确穷举；样本太少不能证明0.5阈值优势。当前受限反应策略及compact engaged伤亡选择的未支持边界已明确公布，不能说TG07全部情形已经完成。

## 逐项证据

全部使用保存的共同场景`45b57c7956bed8feed2621b4da43ba1cf238bc580ca3bdd989f77bc7a32dc4ed`，原54×36冻结地图、1804地形记录和原配置；只恢复已有几何分支，不重新选位置或运行房间。

| 记录目录（build下） | 结果与意义 |
|---|---|
| `slice272-ranged-activation-c12-lDErvp` | 夹具把`C-14 rifle`大小写写错，未到产品门。保留记录，不归为规则缺陷。 |
| `slice272-ranged-activation-c12-3PnLof` | RED：真实Native准备器没有顺序分布所需的已验证后态执行接缝。 |
| `slice272-ranged-activation-c12-WcHUu5` | 修后公开Apply与新准备器的命中/未命中完整状态和事件一致；序列第二条样本暴露新适配错误：只认模型ID伤亡域，漏了合法组合hash域。 |
| `slice272-ranged-activation-c12-GD2W6T` | 修正两种伤亡接口后，12条C14→AGG完整成功；负例错误预设Rocket与C14互斥。冻结Rocket有Sidearm，Native允许是正确行为，未改规则迎合测试。 |
| `slice272-ranged-activation-c12-SuUqd4` | GREEN，exit0：复用上述已过前缀；Marine C14→AGG→Rocket、Goliath普通武器＋三个Sidearm均完成；重复profile拒绝，跨单位武器序列返回incomplete且估计为空；原状态不变。 |
| `slice272-ranged-activation-c12-rkKbc5` | 公共入口RED：`unsupported_query_kind`。 |
| `slice272-ranged-activation-c12-XjBofo` | 公共入口唯一GREEN，exit0：Lab→共用查询→权威Adapter结果与已有真实Native结果逐值一致；伪造`state`参数被拒绝。 |

验证脚本：`scripts/debug-slice272-ranged-activation-c12.mjs`。第二参数可指向已过前缀的result.json；`--product`只检新的公共入口，不重跑原生验收。原错误记录不删除，不重新计费或补写原生成功回执。

两条全武器样本仅展示链路：Marine这一条为1+2+2伤害，Corpser移除1模型、剩2模型/Supply1、Damage Marker1；Goliath这一条为3+6+2+3，Corpser移除3模型/Supply0。**它们不是双方期望或优劣结论**。

## 性能与下一步

- GD2W6T整条定点运行约145.1秒（含冻结场景恢复、12条两批轨迹和未通过的旧负例），不能当纯模型延迟。
- SuUqd4复用12条轨迹，剩余实际序列与负例约40.2秒；总进程约54.5秒。逐批Native为1.5–9.8秒，伤亡分支较慢。
- XjBofo公共入口全流程约26.5秒，仅1条三批样本；没有模型请求。

下一步仍沿P3/TG07，不另开Ticket：先减少相同确定性后态上的重复几何/伤亡准备，保留完整Native语义；再选足够精度的分布，检查误差是否足以回答原比较阈值。随后将这项真实能力交给step47原负责人，完成明确的序列选择、测量、证据审核及比较收口；不能把本页当成已有策略结论。公共工具可达不等于C04方法准入、角色使用和最终发布全链都已验收。

## Diff范围

- Native ranged runtime：共享已验证后态执行入口，不改攻击、伤亡、Supply或Sidearm规则。
- 新`ranged-activation-probability-runtime-v1.mjs`：有界顺序采样、真实窗口处理、完整/未完成结果。
- 新`ranged-activation-query-contract-v1.mjs`：统一请求边界，拒绝外部状态与多余字段。
- Spatial合同、Room-backed Adapter、Spatial runtime：同一工具入口、状态/单位/策略绑定、部分结果保留。
- 定点脚本及本文、CURRENT_WORK、TG07、TASKS/PROJECT_MEMORY记录。无安装、网络、删除、提交或推送。

Harness记录：`harnessLoopUsed=true`；目标StarCraft；本轮没有模型prompt请求、UI操作、策略记忆晋升或训练数据候选。实测为真实Native与产品查询记录，`trainingTruth=false`。若后续发现后态与公开执行不一致，停止使用该查询作比较，不修改原事实以凑通过。

## 续轮：重复伤亡展示计算已移除，方法准入已接通

本轮按`diagnose`继续：上一目标轮是实际推进，不是等待或重述。优先排查伤亡展示反复计算，其次为后续武器几何和状态复制；本轮只修第一项，没有替换规则、骰子、伤亡偏好或样本。

### 性能修复及完整结果等价

`BIgQ9E`定点RED：相同两条完整武器序列输出与SuUqd4逐值一致，但调用`casualtyChoiceDomain`共8次。每个待分伤窗口经枚举、构造动作、Apply再构造菜单，把仅供UI展示的全部策略损失选项重复算了四次；查询已选定伤亡参数，无需这些展示内容。

修复提取原生共用`instantiateCasualtyParameters`和`settleVerifiedCasualtyChoice`，增加`applyOfficialSelectedRosterRangedCasualtyParametersV1`给明确参数调用。仍校验真实状态、pending/domain和合法伤亡选择；原UI公开域检查保持。没有复制另一套伤亡算法，也没有消除真实伤亡窗口或事件。

`bTavuP`唯一GREEN、exit0，完整输出（含每批前后状态hash、移除ID、Damage Marker、Supply、骰子、原生结果hash、策略及样本）与保存的旧版本逐值一致；未用展示菜单8→0，源状态不变。此次直接相关门使用同样的覆盖率测量开销：

| 定点查询 | 修前 | 修后 | 减少 |
|---|---:|---:|---:|
| Marine三批，1条轨迹 | 20.45秒 | 7.55秒 | 63.1% |
| Goliath四批，1条轨迹 | 25.00秒 | 9.25秒 | 63.0% |

不是所有动作类型或正式对局性能认证，也不是12条轨迹重新测量。已通过的产品/原生旧门未重跑。

### 方法准入与数值口径

`activation-measurement-c12-Y7YiRO` RED发现实际方法目录无新测量。现将调查offer、方法能力目录、比较器和意图语义接齐，新增三个**独立于单武器**的observable：

- `expectedActivationIncomingDamage`：所声明射击序列的伤害，包含溢出；不是有效伤亡。
- `expectedActivationCasualties`：目标损失模型数。
- `expectedActivationSupplyLoss`：目标Supply损失。

仅`spatial/ranged_activation_probability`提供它们；不能把其他queryKind或旧`expectedDamage`冒充整激活。只有完整、单一目标、实际攻击单位匹配的原件可提取；多目标汇总不自动分摊。样本数、标准误、固定种子和策略保留到比较来源，机械阈值不证明统计显著性或战略优越。

`activation-measurement-c12-ZWbXsF`唯一GREEN、exit0：读取XjBofo真实产品结果，以明确离线包装检验数值提取/目录，等值比较不产生赢家；错误单位、注入未完成和单武器别名被拒绝，不填零。此门没有重新运行Native或模型，不是双方独立实验。

新增模块`roster-ranged-activation-measurement-v1.mjs`，并修改`roster-measured-comparison-v1.mjs`、`roster-comparison-intent-v1.mjs`、`roster-tool-proof-scope-v1.mjs`；新增对应定点debug脚本。公开源queryKind到measurement的过滤现在明确匹配，不再把所有带queryKind的能力都排除。

### 当前真正恢复点

原隔离链正常准备到`TuWd9D/step-48-request.json.gz`、event3911/r4。实际请求仍同一`strategy-frontier`，且**已包含新查询名和新测量名**；不是只改代码后假定角色能看见。PID59366已exit0，0新Provider、0新离线回复。唯一活动work ready、failure=null，比较仍`not_started`，ownerReturned/comparisonResolved均false。旧step47及错误原件保留，原生产/旧房/账未动。

下一从step48接原负责人：明确登记整激活observable与双方武器顺序/政策，执行有足够精度的限定分布，继续来源审核和比较结算；还不能依据1条全武器轨迹的14比5选赢家。没有重新跑旧场景/终审/孤儿收尾前缀。整体数字仍T27 5/6、T23 33/36、余4片、正式0/6、新局0/12。
