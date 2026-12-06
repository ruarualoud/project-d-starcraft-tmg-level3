# P3 / P5：长只读时序查询的产品暂停边界

## 目的与真实缺口

新 P0–P6 产品 E7Jbhw event2267 的 bounded_unit_temporal 是只读条件搜索，不是模型请求或真实对局。原进程79970已收到 afterCurrentOperation 暂停，但该信号只在整个查询返回后检查。Native同步计算持续处理候选，查询内部没有停止检查，也缺少给HTTP／进程信号回调运行的事件循环让出点。因此不能把“已请求暂停”当成“已停”，更不能直接启动第二个writer。

本项服务P3有界实验和P5正常控制交接，不改变实验参数、概率、规则合法性、军表或Plan，不恢复旧A/B/209/B r23／对局。

## 修改

- Product Journey → product composition → Workspace Run → laboratory executor，传递仅Host可用的 `shouldStopReadQuery` 回调。它不进入模型字段、原请求或规则身份。
- 仅 `bounded_unit_temporal` 使用回调；Provider、普通Native动作不因此中途取消。
- 实验室→时序搜索1.6.4在完整Native调用边界让出事件循环并检查暂停。停止前已返回的观察与实际转换保留。
- 返回 `search_interrupted / unknown`，明确不是不可达、输入错误或准出。仍未证明的概率分支不标成功，部分搜索不符合既有完成观察缓存准入。
- 通过原工具结果保存路径存入部分回执后清当前pending；不手填成功、不删旧记录。此处不是任意位置的逐字节搜索续跑实现。

## 定点验证（只跑本次门）

脚本：`scripts/verify-slice272-temporal-cooperative-pause-c12.mjs`。

- RED `build/slice272-temporal-cooperative-pause-c12-u7fhuW/result.json`：实际Journey暂停→工具执行器→时序搜索，注入Native端口。第一步中请求暂停，旧代码仍执行第二步，2≠1。
- 唯一GREEN `build/slice272-temporal-cooperative-pause-c12-ojDPPf/result.json`：仅完成第一步，真实已得到的注入观察/转换保存，unknown且不宣称不可达；completedRef存在、pending为空、产品paused，部分回执不可缓存为完整查询。
- 0Provider、0真实Native、0原生产写。上述是控制路径证据，不是地图到达、策略改善或最终Plan证明。Run/composition/真实Lab完整接线仍需实际产品观察；不重跑已过旧门。

## 原进程与恢复边界

11:32:48Z重新核验独占writer79970、唯一在途角色为只读工具、原pending `ba5d9521e098f799532594386531730f6009265e8a446d8c4f562e1d772448d1` 后定点SIGKILL；signal0确认ESRCH。原进程不能加载新回调，重复SIGTERM仍不能得到查询内部边界。仅终止这一进程，没有文件删除、pending修改、模型请求重放或房间重建。未落盘的搜索中间过程不能伪装已保存证据。

下一步经同Run普通恢复，原持久记录先正常协调为中断只读请求；原请求范围保持。在实际执行边界验证新暂停回执，再经产品正常负责人交接推进；隔离OryYCV见证不导入生产。

## 验收范围

### 正式产品接线已观察

PID41735同E7Jbhw正常恢复，事件2268记录旧请求中断、2269按已有独占writer机制排同一只读请求；原请求、inputRef、范围不变，无Provider重放/计数清零。2270执行后实际暂停于原生步骤边界，2271回执 `8f5e2e0b819abf03d25b7abb9f6f8e6dd3c472d2919899a19a4ee01155de5c31` 为1.6.4／search_interrupted：5状态、4Native转换、5观察、9剩余frontier、0失败，未撞任何上界。pending由正常结果保存清除，原输入仍保留；job=paused，PID41735 exit0，无强杀。这才证明composition/Run/Lab完整路径已接通；没有到达或正式Plan准出。

### 后续真实方法暴露的交接问题

PID43795继续同产品。真实 `94ddc444…`正确识别暂停但还复述旧“seatKey替代phaseFirstActorSideKey”；随后正常读取当前合同，`9449c8c5…`自行纠正为两个字段均合法。没有手改原回复。不过它提出仅maximumStates从20000扩大到200000、锚点继续(0,0)，称这是继续剩余frontier；实际API不恢复内部frontier，且前次只查5状态，并未耗尽20000。

观察后立即请求安全停止；43795正常exit0，2292保存 `8d87b21f…` 部分查询回执，停至2294下一方法角色ready。已进入的新只读搜索没有被描述成“尚未执行”，旧调用与部分记录均保留。两次新模型调用分别50183／54127units，6198／11724ms；总104310units，属于本Run新增成本。

源修正范围：

1. 已知bounded_unit_temporal方法重审也通过同源reader交付冻结任务点几何，不能只在缺formationIntent补参时交付。ROOT参考不覆盖已选后继状态，坐标仍由模型明确选择。
2. 暂停是行政控制，不是输入错误或额度耗尽；新调用从base开始，没有保存frontier恢复能力。合同明确这点。
3. 相同来源/方法仅增加尚未耗尽的状态或动作预算，在Native前返回原暂停观察及原因。不禁止同预算显式重新执行，也不阻止真正改变方法／锚点的查询，不把旧回执冒充新大预算执行。

新具体反例脚本 `verify-slice272-paused-method-context-c12.mjs`：f8pRtR两项RED；LTj6w7首修仍失败，定位实际委派choiceContract分支挡住geometry读取，另夹具descriptor漏builderBundleHash。两处分别定点修正后只补未过门，mLeH1j唯一GREEN：正常reader实际交付54×36尺寸与原marker1=(12,24)，新预算扩张被解释为旧未完成观察，同预算/真正改锚点均不拦。0Provider/Native/生产写；原协作暂停及其他已过门不重跑。此处尚不宣称真实模型采用新几何或正式策略改善。

11:44:36Z，PID51478／Node句柄geometryMethodResume，同E7Jbhw普通产品--resume，日志 `product-method-geometry-c12-2026-10-27T11-44-36.756Z.log`。原43795已经exit0；从2294下一方法ready继续，不清计数/原件，不导入隔离结果、不启动新房。需要继续观察实际选参、Native执行与作者采用；不能只报局部修复通过后完成目标。

### 11:48Z：真实方法已经采用几何，原生搜索在途

真实Flash回复 `8d4df799c9ea91e246bf07a2a09208839baf151c0067d35dc85f9b7a27377904` 明确读到54×36地图与marker1=(12,24)，识别(0,0)为不适合本目标的搜索锚点，自行改为(12000,24000)毫英寸；单位/目标/入口/两回合/6单位动作、player1条件保持。它理解了不能恢复内部frontier、不应因暂停再增预算，但实际沿用了上一单200000，而非回退初始20000；maximumOptions仍8。不能把这次描述为已恢复最初预算或导入cK7nzj的32候选结果。

2307保存角色结果f5c8d2a3，2310正式派新step-arrival-anchored；inputRef `3ba12b55c4d43abd9d2073eeb3688ad5b4a793f8524b703aaad11e1068d93d29`，pending `530f8f0461d2dda97f3e1396efe7d6bdbc6032cadcc27d06b9c4572e63b3db79`。11:48:46Z同child句柄signal0仍活，只有该只读工具在途。新参数是模型实际选择，来源交付效果已经观察；到达/概率覆盖/作者采用/正式Plan还没有结果。

新增第三次模型69189units／12101ms。本轮三次共173499units（输入169964、输出3535、缓存命中47360／未命中122604），按仓库冻结费率快照b1656881及同一off_peak时段估USD0.02065368，不是账单。原E7Jbhw此前已返回USD2.822773248；三次合计后USD2.843426928，其他Run/隔离费用和未知费用另保留。

本轮源码diff范围：Journey、product composition、Workspace Run、laboratory executor、scene laboratory、single-unit temporal六处停止接线；read-role、experiment-progress、temporal-outcome三处方法交接。两份新增脚本只复现本次具体缺口；无全量测试、安装、提交、推送、文件删除或官方数据刷新。

T27 5/6；T23 33/36；相关剩余S272/S248/S249/S250四片；正式Plan0/6、新对局0/12。没有完成整个P3/P5/P6或目标。

`harnessLoopUsed:true`。路径为fact_probe→只读Native搜索→原工具持久化→事实负责人／战略作者。只保存公开请求、结果、条件和费用，不保存隐藏思维链；不写真实房间记忆、不自动升Skill。若暂停截断已执行Native结果的保存、误把部分结果当完成或影响Provider/真实动作，应撤回该改动。
