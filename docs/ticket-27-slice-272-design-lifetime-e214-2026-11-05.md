# T27/S272 E214：冻结实验准入与当前 Plan 生命周期分离

归属 P2/P3/P5；P0–P6 仍 3/7，T27 5/6，T23 33/36，剩余 Slice 272/248/249/250，新局 0/12。本项证明调度衔接，不证明最终策略收益。

## 原停点与根因

原 D/K3 r32 的实验来源审核已完成，Journey 却报 ROSTER_DECISION_NO_READY_WORK。使用原工作流复现：comparisonPurposeReady=false，comparisonExperimentStatus=answered；唯一未限定历史性质且不匹配的依赖是 approvedDecisionReview 的旧 Plan 绑定。军表、规则、地图、来源均未变化，原设计没有被作者替换。

两处同源缺口：
1. 设计生产端将已经授予的原授权审核作为当前 Plan 依赖，Plan 31→32 使已完成设计变成 superseded。
2. Native 调度已按原不可变实验准入检查，但实验完成后的总体调度又用当前 Plan 重审原实验是否值得设计，进入新的价值审核。两个消费者使用不同生命周期口径。

## 修复与权限

| 运行源码 | 改动 |
|---|---|
| roster-decision-workspace-run-v1.mjs | 新设计的原授权审核输入明确标为历史引用；当前事实绑定与独立准入不变 |
| roster-comparison-participant-preflight-v1.mjs | 原冻结准入解析供执行及完成调度共用；对旧错误引用给出精确恢复证明，核对原审批/原 Plan/发布原件、当前事实和未替换设计 |
| roster-decision-workflow-v1.mjs | 正式产品冷打开时记录并应用上述引用修复；不改源回复、费用、计数、军表或 Plan |
| roster-hypothesis-cycle-v1.mjs | 已授权冻结实验的完成判定与 Native 调度使用同一原准入上下文；当前 Plan 的实际采纳仍交作者 |

不放宽军表/来源变化，不复活被明确替换的设计，不把原审核当当前 Plan 的批准，不重算实验。恢复仅针对正确保留的原授权依赖，其他过期输入仍拒绝。

## 工程单步证据

唯一脚本 scripts/debug-slice272-design-lifetime-e214.mjs，目录 build/slice272-design-lifetime-e214-EoyntI。

- red.json：原 D 状态实际复现；唯一失效键为 approvedDecisionReview/plan。
- green.json：4 项通过。原准入及负向情况；执行/完成同准入口径；正式 Journey 自动抵达 after-study:decision 实际请求；冷恢复保留原件/后继/一次恢复事件。
- actual-delivery-proof.json：仅检查已保存请求，当前 r32 完整 Plan 和 candidateInput 逐值一致；实验结果及来源审核正文与原件一致，原比较设计准确送达。未重放产品或模型。
- actual-successor-request.json：正式产品组装的作者请求；在外部发送前暂停。0 真实 Provider、0 Native、0 注入决策。原 D 工作流字节不变；当前 Plan 尚未修改。
- validated-source-hashes.json：此次通过版本及复用的 E213 参数修复源版本。

首轮产品夹具在 onRequest 内 await journey.pause()，后者重新读同一 Run，造成等待环，退出码13。原请求已保存且未发外部；修夹具为先退出回调、再等待暂停，只续未过产品路径。旧失败保留；已通过原准入负向检查未重跑。此次原实验实际结果不需重买或重算。

## 同版恢复依据

C/DS 原 r26 使用 E213 已过的局部参数修复/保存答恢复/实际联合工具输入路径；C/K3 原 r24 复用 E210 Provider 恢复及既有审核链。D/DS 原 r31 复用 E211 比较与来源读取证据；D/K3 原 r32 本项实际后继请求与冷恢复已过。E214 只有精确原准入成立时才修旧引用，其余工作不改。

恢复信息见 build/e214-live-current.json。原 B r23/event12227、A2/B2 与对局保持不动。进程启动不是 Plan 通过；接下来观察真实作者取舍、Plan/军表变化及未解项。

### 原生产首次观察

build/e214-live-observation.json 记录：C/DS 原 r26 第5次回复 46282e68… 使用 repair_steps，明确选择 saved-scene-2 并填写原有限联合时序参数；原工作 evidence_ready、resultRef 843e3534…，旧4次调用保留。event15138 已派发 joint-temporal-search，尚未取得到达结论。D/K3 原 r32 的 after-study:decision 已在 event13856 实际派发，尚无作者回复或新Plan。四个原进程句柄仍在，最新观察无流程终止；C/K3证据数2038、D/DS继续原来源审核。不要据这些进展宣称最终准出或战略收益。

## 本次执行责任复核（2026-11-05 20:09 CST）

用户不需要逐步提醒工程检查。现有规范已经要求同产品交接先行；此前把局部通过扩张为整段可运行，是开发代理的覆盖与放行失误。E209已有未迁移依赖仍续行、E213首次/编辑入口未统一、E214执行/完成调度的生命周期不同，都是可从消费者关系检查发现的工程问题，不能归咎模型或称为必要战略探索。

最近实际工作分四类：E208/E212/E213修包装及参数转换；E210/E212修完整无效回复和本地消费失败后的保存答恢复；E211分离独立场景数值比较与共享场景校验；E214统一原实验授权和完成后继。另有夹具字段、入口与回调重入错误，单列为开发返工，不计产品修复或策略提升。具体结果和未覆盖边界仍以各项原证据为准，不把检查数相加声称整链稳定。

本次只读核对真实 child 句柄：C/DS15774、C/K315775、D/K315776、D/DS15777均未退出。当前同版续行依据是上方逐支列出的受影响工程证据，不是“所有工具已完成”。本次复核未启动新请求、未重跑测试、未改运行源码或原断点；后台原流程保持。完整C/D产物、稳定收敛和策略收益仍未验收，正式完成数不变。

执行经验直接补入现有 implementation-standard 的字段所有权和验证纪律：明确历史授权与当前Plan的引用生命周期；夹具使用实际外层入口，避免回调内重入暂停。不新建规范、运行审核角色或额外验证循环。下一实际交付仍为C/D最终军表与Plan及可追溯取舍，不以规范更新代替交付。
