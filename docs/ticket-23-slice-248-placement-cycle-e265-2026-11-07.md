# E265：摆放查询回交循环与强制结算

归属T23/S248与P2/P3，非新Slice。受影响工程门已通过；原三场在同版原房恢复，旧账和回复保留，DS并未额度耗尽。

真实红例：known r105唯一候选为resolve_charge，累计19次语义纠错，其中18次PLACEMENT_SEARCH_REPEATED_WITHOUT_NEW_INTENT，28个请求；4份不同意图的有限搜索均未知。计数因每次Planner合法提交进入Action时重置stageCorrectionRounds，下一回交仅算1。通用反馈又建议不存在的Pass/其他动作。

交付：同一选择中的重复无进展搜索使用持久化累计预算，不能由阶段切换或冷恢复清零；只暴露实际LegalSpace里的替代动作。已声明冲锋必须合法结算，搜索unknown既不允许伪造失败，也不允许改成Pass。另在原r105状态诊断Native为何无方案；未解决前不恢复真实请求。

消费：live-flash-decision-port-v1的queryPlacementOnce→returnPlacementSearchToPlanner→recordSemanticCorrection→Planner归一→Action，formation/asset共用。decisionInputForChoice/assemblePrompt共享反馈；DS与K3、Web/CLI均同Live port。外层HTTP drive须证实收敛停止与冷恢复，而不能只测内部helper。

证据：build/slice248-placement-cycle-e265-7gGwJj/red.json为真实运行；已过E260未知不作非法排除门复用不重跑。针对本次bug仅验证连续重复跨角色计数与HTTP正式停止；Native只读诊断不冒作完整产品准出。首次诊断遗漏比较器参数是夹具失败，已补实际比较器，已获结果。

## 本次根因与改动

1. Live阶段切换清空stageCorrectionRounds，重复搜索失误逃逸；同choice从保留warnings恢复18次累积，新增计数也持久化，冷恢复不清零。仅实际LegalSpace有的动作可作为备选；强制结算不建议Pass。
2. 既有composite路径证明按名称排除了所有Raptor。冻结Raptor Strain仅允许穿越Size≤4的IMPASSABLE及无入口换高差；此图无表面/入口，证明只使用普通不可站墙体。去掉名称排除，保留飞行、可登表面及入口拒绝，证明不纳入可穿越的impassable。与已有Native相同规则，没有更改移动规则。
3. 决策历史恢复分类补入新循环停止码，仅显式后续run可进入；未变的choice仍会停，不因此多买回复；真实Apply/Replay才关闭旧故障。

同r105，真实有限搜索96候选均被Omega Worm碰撞拒绝；地形+Omega切面保守下界16990 milli-inch，大于掷后11000及声明最大12000。query-before-roll与resolve-after-roll共享此证明。规则门已通过原场景、无Omega不误证、可穿越impassable不误证、有高差不误证。

HTTP累积停止门通过，cold-remainder只纠正夹具18/19计数误断言并完成旧答/费用保留，不重跑HTTP。proof-product-gate已实际Native落地r106失败结算，随后本地keepalive ECONNRESET；原成功前缀保留，cold remainder仅从106继续后继，不重算掷骰/旧动作。0真实Provider。冷恢复正式继续finish_activation至r107后无High暂停，0模型；测试预期出现Provider暂停错误过强，实际保留的是graceful pause。仅核对保存的原生后继和冷读，不重跑已通过动作。详proof-product-result.json。

## 放行与剩余

三份源码：live-flash-decision-port-v1.mjs、decision-recovery-policy-v1.mjs、official-charge-composite-cross-section-proof-v1.mjs。没有修改军表、Plan、冻结规则数据、旧请求或计费记录；未提交Git。

02:39Z原房同版恢复：DS r224（driver92900）、K3 r45（92886）、known r105（92899）；实际真实后继尚待观察。network/pdf/daybreak监控92883/92884/92885。具体状态以matrix各battle-run/progress为准。Daybreak仍新r13排队，Daelaam E252许可待。T23/S24833/36、T27/S2725/6、P0–P6 3/7、0/5终局，余272/248/249/250。

02:41Z原known房已真实r106→107，两个动作0Provider且回放一致；截图0714-r106目视，路径阻隔/原位冲锋失败状态对应。live-original-room-result.json是实际生产证据，不再仅隔离证明。
