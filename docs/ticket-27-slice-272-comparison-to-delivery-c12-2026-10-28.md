# T27 / S272：限定比较回交至产品交付的单步工程记录

## 结论与边界

本轮从已有 `TuWd9D` 的 step83 未完成比较汇总继续，至 **step107 / event4416 / draft r4**。结果为 `offline_product_accepted`：原负责人已返回、比较已结算、活动任务0，同一个产品 Journey 接受入口实际写出并读回隔离成果。8支单位，军表2000/2000分；当前草案未重写，发布副本的 Plan 状态为 active。

这次完成的是**离线角色回复注入＋真实产品调度/Rules/Builder/发布的工程连接证明**。没有真实Provider调用，不是正式模型生成，不证明策略胜率提升、所有异常都已穷尽或线上稳定性已全部验收。原生产 E7Jbhw、旧 B/209/A–F、费用与房间均未写入。前轮72条Native轨迹直接复用，不重算。

T27 5/6、T23 33/36；相关剩余 S272/S248/S249/S250 四片。正式Plan仍0/6，新对局0/12。不能把下面隔离 `acceptance.json` 导入为正式生产结果。

## 实际步骤

本轮全部请求/注入回复位于 `build/slice272-comparison-product-step-c12-TuWd9D/step-N-{request,reply}.json.gz`。请求包含实际 `promptNodes`、`userMessage`、输出Schema及输入身份；回复有 `providerKind=offline_injection`、`paidProviderCall=false`，只有公开理由，没有隐藏思维链。

| Step | 实际操作 | 得到什么／下一边界 |
|---|---|---|
| 84–85 | 重建未派发的比较汇总请求；提交离线事实汇总 | 保存已有两臂样本及差值，不重跑Native |
| 86–88 | 方法负责人读取689比较原件及679/681配置、场景核对 | 明确对象、同一初态、声明政策和测量范围 |
| 89 | 提交限定方法结论 | 4个精确事实引用由产品核对原件；结论answered，不代表Plan批准 |
| 90–93 | 独立来源角色读取必要原件，逐条审核4个断言 | 四条检查保存，failure=null；短编号q1–q4由Host还原，未手改回执 |
| 94–97 | 独立覆盖角色对照登记问题读取实际差值 | 负方向结果回答原问题，不因备选未胜出而继续实验；覆盖完成 |
| 98–100 | 原负责人接收完整当前军表/Plan、设计、方法结论和审核；读取689原件 | 完整Plan与已有结论实际进入决策输入 |
| 101 | 负责人作有依据retain | 保留Goliath支援、Marine站点用途，不虚构收益、不强迫换表；ownerReturned=true |
| 102–103 | 自动排入最后的策略比较审核；调试控制重连 | 两请求hash相同，未重复提交或执行实验；这里只重建未派发请求 |
| 104–106 | 比较审核读取分臂原件，核对设计范围与负责人取舍 | comparisonStatus=compared、comparisonResolved=true、active=[] |
| 107 | 只执行同产品 Journey.accept，读回发布文件 | status=accepted；2000/2000分、六域引用齐备；同一原草案、无重新生成 |

### 证据怎样影响决定

登记问题：相同Corpser场景及已声明武器序列/政策下，Marine整序列含溢出伤害的点估计是否比Goliath多于0.5？

- Goliath：8.833333333333334，标准误0.4654746681256314。
- Marine：4.888888888888889，标准误0.2866826622829074。
- 两臂各36/36条完成轨迹；差值Marine−Goliath为-3.9444444444444446，登记方向为false、反向为true。
- 原负责人因此**不采纳将这个局部火力任务转给Marine的理由**，保留既有火力/站点分工。没有因为军表合法或预算用完而拒绝替换，也没有写入“所有场景Goliath更好”。
- 这是有限样本、单一声明序列的含溢出伤害，不是有效伤亡、全局最优激活次序、军表性价比或未来得分。主动反应、后行动能力、第二次激活仍未测，不记成零。

这一次是“证据导致有依据地保留”，不是实际改表或战略提升的证明；真实模型能否自行作出这种取舍仍待新流程生产验证。

## 问题与修复归属

本段没有新增产品执行错误，也未放宽校验。前轮两处产品修复（当前审核补送、已存Native证据不再错误依赖退役producer）已在各自定点门通过，本轮直接消费其后态；旧门未重跑。

一次调试控制调用同时等待两个边界，超过Node REPL调用时限并重置控制内核。实际产品已保存step101决定，之后保存step102未派发审核。按保存断点恢复，step102与103的请求hash均为 `dc81fc7fb0c307b197306bb629a5f19849c39afcd3fd5c0b57db55916ce3e6cb`；没有重新付费、重复回复或重演规则。后续将每次控制等待分开，未修改产品超时/纠错额度。

## 最后交付证据

恢复目录：`build/slice272-comparison-product-step-c12-TuWd9D/`。

- `result.json`：累计48条离线角色注入，本轮新增11条（step84–106）。Provider0、生产写0。累计Native计数仍为null，因为前轮一次实验内部含多次动作；不把已有Native成本改写成0。本轮未执行新的Native测量。
- `isolated-checkpoint.json.gz`、`new-artifacts.json.gz`：完整当前隔离状态和新增原件。旧失败/回复/计数未清理。
- `offline-product-delivery/offline-comparison-c12/acceptance.json`：实际产品发布副本。
- 同目录 `journey.json`、`trace.jsonl`：产品接受状态和接受事件。metadata标注 `verificationMode=offline_injection`、`formalProduction=false`。
- 发布Plan hash：`14cf4ed3a10e63eb03c585a4d650889120702ca3639dd25cfef2035c02d0c1fc`。
- 发布回执hash：`7bba5e80f9f09167430038af1f92dc518b76c692835e206a7422fd9885038399`。
- 六域：component_choices、scoring_and_timing、map_and_arrival、combat_and_losses、opponent_and_counters、plan_continuity。接受入口使用已有实际审核，不重新跑六域。
- step107产品交付段4796ms（不含冷加载），PID81262 exit0；前一交互PID73840也exit0。无在途Provider、Native或调试writer。

## 本轮 Diff 与下一步

1. `scripts/debug-slice272-comparison-product-step-c12.mjs` 新增显式 `--accept`：只从当前隔离断点调用真实Journey.accept；禁止初始化或生成；只写本隔离目录，保留失败评估。它不生成审核结论或Native回执，不改生产代码。
2. 同隔离目录新增本轮11份角色输入夹具，均经过实际输出合同和调度处理，完整请求/回复保留。
3. 本文、CURRENT_WORK.md、根TASKS.md同步当前终态。没有安装、联网、删除、提交、推送或新代理。

这段从已保存充分证据到最终交付的工程连接已完成，不再把step83或旧三条方法当待办，也不要重跑这个已过接受命令。下一阶段是按新P0–P6流程进行新鲜真实模型生成，验证模型自己的查询、取舍、自动纠错与收敛；原生产/旧B不自动resume，正式统计不提前增加。真实模型验证和最终中文全流程报告仍未完成。

`harnessLoopUsed=true`；targetGames=StarCraft；routes=事实汇总/方法设计/来源审核/覆盖审核/战略决定/最终比较；工具=已保存证据精确读取，交付=同产品Journey。`trainingTruth=false`，`strategyImprovementProven=false`；若来源出现矛盾须保留失败并退回，不自动提升为Skill/正式计划。本段不是Web/App UI验收。
