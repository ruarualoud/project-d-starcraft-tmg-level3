# E268：单单位时序方法的参数接口补齐

T27/S272 P2/P3/P5。E252子问题身份门已通过，实际续产8次返回后发现另一处参数接口缺口；Daelaam原r2已安全暂停，三场对局不使用此离线方法接口，继续E267代码。

## 原因与证据

首份方法62137be8已明确准备start_of_round并用prior_step绑定查询；bounded_unit_temporal却未进入语义参数注册表，要求argumentsJson/bindings，局部反馈仍写source-defined parameters。后续模型一度把场景改成saved-scene-1，Native准确拒绝setup未初始化，不能据此判路线不可达。最后付费回复952bc8ce已选择准备后的saved-scene-2，正待读取确认；不是已证明仍无限循环。原答、失败、8次费用保留。

## 修改责任

- pregame-single-unit-temporal-v1.mjs在执行器旁定义完整语义Schema，沿用既有assertSingleUnitTemporalInput和队形意图Schema；不改搜索/Rules。
- roster-semantic-parameters-v1.mjs注册单单位时序。模型只选单位、目标、入口、回合、界限、先手假设、队形意图与sceneSource；Host派生step.kind、JSON、父stateRef依赖。
- experiment-operation和work-order-edit共享此定义，分别1.16.0/3.13.0。局部repair_steps由实际schema派生；旧付费回复保留旧schema消费，不回写原答。Web/CLI共同Product入口。

## 本项准出

真实首方法red复现、改后green一次通过，所有数值和prepare-r1-start父依赖逐值不变。证据build/slice272-temporal-parameters-e268-o6JF5E。尚须当前Product隔离副本注入同语义方法→实际工具结果/后继→冷恢复，并证明无初始化场景/冲突输入仍拒绝；未过前不恢复真实生成。只测试本具体参数缺口，不重跑E252/E267旧门。

不自动初始化、补随机数、扩大搜索或代模型改实验；有界未找到保持unknown，策略结论仍由作者/Teach决定。

## 授权传递缺口（产品单步复现）

E268 首次产品门发现：真实参数修复任务只有 originalWork，没有作者 question；scope guard读取空授权而退回作者。原作者已限定 marine_1 / mission-marker-3 / round1。修改统一 fact-inquiry 输入投影，沿 repairOf/orderRepairOf/choiceOf→experimentOwnerId 读取相同绑定的方法原问询；首次、编辑、纠错与冷恢复共用产品 Run 入口。只继承原问询，不复制作者决策权限、不从模型理由推断范围；新问询缺授权/绑定冲突/断链仍不放行。

已通过的语义参数检查及三类参数拒绝不重跑。剩余单步：真实修复角色请求含原授权→编译原参数→真实有限时序查询→外层后继→冷读；另针对换单位/回合和断链验证拒绝。原生产维持暂停，0新模型。

## 真实覆盖对照与当前执行

本轮 R1/Daybreak 成品各只有 inspect×6、mission_scoring×6、builder_audit×1；known 成品只有 inspect×3、mission_scoring×3、builder_audit×1。R1-DS/K3共用同一成品。三份均无 bounded_unit_temporal，故不能用这些成品证明时序参数纠错分支通过。只核对本轮输入，不代表所有历史均未走过该工具。详 previous-completed-query-coverage.json。

修复后 remaining-v2/authority-cases.json 已过：原范围交付正确；换单位、换目标、换回合、绑定冲突、断链均拒绝。正式产品单步 PID31086 已自动派发修正查询（marine_1、marker3、round1；真实 prepared state a62f7b86；2000states/6单位动作），未调用付费模型、未重放初始化。该 Native 有界搜索仍运行，约7分钟；不作成功/不可达判定，不追加重跑。剩余仅此真实查询后继与冷读检查，结果落 remaining-v2/product-result.json。原 Daelaam继续 engineering_hold_E268，原B和旧账不动。

余验后续产观察器已启动 PID36969（resume-after-gate.mjs）。只接受本次 product-result passed＋coldRead＋原断点未改＋已验证源码一致＋无DS额度/工程停止信号；失败只保留暂停，不重复门禁。成功后按原r2恢复 production-e268，旧8次费用不重置，不自动开对局。运行状态见 auto-resume-status.json / latest-production.json。

### 性能观察（不变更本轮搜索）

实际查询已超过18分钟；一次只读sample显示ValueSerializer/Deserializer、Scavenger和内存复制较多，提示状态复制/分配成本。短采样不能证明全程比例，也不判路线结果。记录 performance-observation.json / bounded-search.sample.txt；本次不缩减模型搜索界限、不重启、不据耗时宣称规则不可达。查询完成后保存实际展开数和原生转移数，再评估同语义状态/不可变地图复用。

历史覆盖补正：P0–P6验收账2026-10-31 E50–E53曾完成旧版单单位时序/初始化修复；本次是后续语义接口迁移及范围守卫引入后的回归缺口。本轮三份完成Plan没有调用它，不能用作当前入口验收。

### 04:06Z等待中的定位结果

同一产品查询PID31086已执行31分钟，累计CPU约24分钟、RSS约1.14GiB，进程仍存活；不是观察超时或模型请求失败，不重启。源码定位：pregame-scene-laboratory-v1.mjs 的 runNativeActionBranch 在 instantiate/apply前各复制parent，并再次复制applied.state；shareUnchangedNativeState仅在完整结果生成后共享相等子树。room-backed-spatial-rules-query-adapter-v1.mjs:632在每次队形查询又复制并冻结完整场景。describeQueryContext每个被搜索状态还生成供模型阅读的完整工具合同/能力材料，时序求解器主要消费动作菜单、单位与地图。以上是已定位的成本候选，未测量各自总占比，也没有贸然去掉Native隔离；需等本次实际展开/转移计数后再确定保持语义的优化。重复SQLite初始化警告说明有工作线程导入，尚不能据此归因线程启动占主导。原生产仍等待同一产品后继与冷读，不启动新付费调用。

### 04:10Z实际CPU采样

未重启原查询，对PID31086作一次约6.55秒主线程采样，随后关闭本机诊断端口；不采集请求正文、凭据或思维链。native-cpu-summary.json显示该窗口中structuredClone及clone包装约38.4%、freezeDeep约23.2%、canonical hash约10.1%、GC约4.7%。调用栈明确位于evaluateSingleUnitTemporal → Native分支 → current-product-match apply；冻结热点在正式运行时的返回状态，而非模型等待。此窗口不含工作线程CPU，不代表全程比例。

源头风险：运行时会复制并冻结完整状态，外层实验又复制返回状态；直接取消复制可能破坏Native隔离，不能凭采样就删。现有shareUnchangedNativeState只在实际结果完整生成后共享相等子树，不能解决此前复制成本。当前验证继续；优化须证明同动作/同状态/同回执与冷恢复等价，不能用减少搜索状态、换实验或删规则来换速度。

### 05:10Z真实查询完成；正例断言误拦，补冷读余项

PID59831已正常返回真实Native回执：904状态、1049转移、897条观察，failures=[]、随机抽样0；结果 `bounded_search_no_witness`，remainingFrontier=0、roundBoundReached=true、negativeReachabilityProven=false。只表示该组有限候选未找到第1回合见证，不证明连续空间不可达或策略无效。原问题和stopWhen明确允许有界无见证。

原产品门误要求工具status=evidence_ready（正见证路径），实际合法无见证沿既有 `roster_unresolved_read_method_return_v1` 交方法负责人：correctable=false、nativeRetryAuthorized=false，并携带完整原回执和原作者范围；这不是参数修复成功或负面可达结论。原failed结果保留，sourceUnchanged:false是尚未执行断言的初始值，不是已观测原房改动。

仅修验收夹具 `verify-completed-observation.mjs`，不改产品规则/查询/调度；从保存回执确认正常未知控制分支和实际后继，再补同产品冷读及原断点摘要。无重算1049转移、无重复参数/授权门、无新Provider。结果应读取 `remaining-v2/remaining-result.json`；未通过前Daelaam仍停原r2。

### 05:30Z 产品余项完成，原生产恢复

剩余夹具再次发现合同误解：projectPregameTemporalRepairInputsV1把观察/转移数组改为有精确原件地址的目录，原生23,235,232字节回执与224,998字节目录不应全文相等。PID97306在Node断言差异渲染中持续计算、未到冷读，已定点停止；verification-diagnostic.json与before-directory-fix脚本保留。修正仅在夹具：逐字段核对保留事实、原生evidence原件相等、两数组地址/条数/未送达标记，避免生成巨型对象diff；不修改产品投影或规则。

remaining-v2/remaining-result.json于05:30:27Z passed：实际产品HTTP冷读、原draft r2、原作者修复完成、方法负责人待语义选择、旧失败和原workflow字节均保留。0Provider、0Native重算。上文“完整原回执交付”应精确理解为目录与可读原件交付，不能声称897条观察和1049条转移已全部内联或被模型读过。

remaining-resume-status.json记录观察器验证源码/断点/无quota hold后自动恢复production-e268 PID7878，原8次调用与费用不重置。新真实结论、Plan准出和策略质量仍待，不从本工程门推断。

05:36Z真实生产观察：Daelaam新增1次Flash，166,427 units、11.558秒，submit_retained_work_orders；明确选择已准备saved-scene-2，原unit/marker/entry/round/bounds不变，0语义纠错。原生产首次正式bounded_unit_temporal正在执行（PID7878），不是隔离验收回执已进入原Plan；原r2仍未accepted。三场实际DS288/R4movement、K373/R2movement、known176/R3movement。

费用补记：generation-usage.json为21:07Z旧快照；generation-usage-live-supplement.json按Provider回执去重补入之后9次调用、1,451,184 units、约0.9697元，原未知账不改。current-cost-summary.json已含补记，约261.88元；旧readCost381本身未覆盖此补充，后续汇总必须合并该文件并刷新新增生产回执，避免报告漏记。下次300元通知。
