# E273：矩形底盘队形求解与 Native 连续性统一

T23/S248、T27/S272 P2/P5 的同产品工具可用性，不新增 Slice 或完成率。

## 本项验收卡

- 失败原件：known 原房 r186；build/slice248-placement-diagnostics-e273-ZuFdzF。两 Hydralisk 的 10 个候选全被 MODEL_BASE_GEOMETRY_WHOLLY_WITHIN_REQUIRED 拒绝。原生复现 6.696 秒、0 模型请求、0 实际动作。
- 原因：solveIntentFormationRows 用中心距离减底盘半径近似完整底盘连续性，旋转矩形的实际外沿越界；选中后才被 Native 拒绝，没有选择同目标下其余合法候选。
- 字段职责：模型保留目标、目标点和权重；Host 求坐标；Native 唯一判断完整底盘连续性。禁止改规则、替模型强制 Pass 或把有限未找到说成不可达。
- 消费端：legal-formation-search 的 solveIntentFormationRows 供普通移动/部署/冲锋/重定位/生命周期及假设场景共用；公开完整底盘谓词复用 Native 私有实现。live-flash-decision-port 的首次查询、失败缓存、保存答本地恢复、冷恢复需携带求解版本。Web/CLI 同产品入口。
- 恢复：只允许同 authority 的旧求解版本失败重验原付费意图一次；失败、计数、费用保留，新的相同版本重复仍拦截；不清空失败数组。
- 准出：复用上述真实红灯；相同输入 Native 产生合法选项，原目标/权重不变；实际 HTTP 隔离原房消费旧答→新选项→下一请求暂停→SQLite 冷读，原房原件不变、0 新模型。通过后原房续跑并观察真实后继。

实现／产品门／原房后继：待完成。Daelaam 原有时序查询不重启。

## 06:18Z 工程通过，06:20Z 原房续行

原输入 Native green：4合法选项，完整底盘连续性误候选消失；21个地形路径候选仍被实际规则拒绝，不放松碰撞。总53.452秒含关系比较；旧6.696秒提前全拒绝，不作前后性能优劣比较。local-pass.json一次通过：矩形/圆形4边界、旧版本/同版本/authority/重复恢复5条件。

result.json证明实际HTTP原r186副本自动消费原付费Planner，经当前Native求得4选项并到Action发送暂停，SQLite冷读一致；原3搜索失败和纠错计数/11份请求状态/已知费用保留，0新Provider、0实际对局动作，原房原件哈希不变。没有删除错误历史或强制Pass。新版本失败仍进现有收敛门。

只修改3个产品文件：Native几何核公开原有wholly-within谓词；队形求解在评分前用该谓词并升级求解版本v5；live decision按版本保存/复用失败并有界恢复旧付费意图。首次/保存答恢复/Web入口均走同Product；原规则算法、模型策略及军表不改。source-manifest.json绑定本次代码。

06:20Z原DS r305、K3 r81、known r186同版续行，matrix/e273-restart.json；原房真实后继仍待观察。Daelaam原Native查询独立继续，不重启。

## 06:22Z 原房最外层入口遗漏

原known驱动在首次manifest检查即被旧PLACEMENT_SEARCH_REPEATED_WITHOUT_NEW_INTENT拦住，未到已验证的HTTP恢复、0新模型。这是本项覆盖遗漏：公开finding用的是内层reason，而显式恢复白名单只有外层LIVE_DECISION_PLACEMENT_SEARCH_DID_NOT_CONVERGE。decision-recovery-policy唯一类型集合已补实际reason，显式后次恢复和Native Apply后关闭共享；新同次错误仍拦。原失败保留outer-entry-failure.json。

resume-admission-pass.json一次通过旧错误准入/无显式恢复拒绝/新同次错误拒绝/Rules错误拒绝。正在复用已有HTTP后继断点，补实际CLI＋浏览器只读reconciliation入口；不重算队形、不调用模型。此前Web工程通过仍有效，不能称最外层驱动已通过；待outer-entry-pass.json。

06:25:54Z outer-entry-pass.json通过实际CLI＋浏览器只读入口，复用已通过HTTP后继状态，186历史动作无重放，0Provider/0Native、原房字节不变。4文件当前源码见source-manifest.json。旧失败未被删除，仅允许显式恢复进入真实准入。

06:28Z旧K3 r81 Action仍在途（06:21:28发出），未打断；resume-after-e273-drain观察器44917等待三驱动实际退出且原暂停归属未变，再验证四份门禁/四文件哈希并同版恢复。观察器保留原房/费用/回复，不给新Provider无限重试。实际状态见matrix/e273-drain-resume-status.json；未启动或未执行的后继不宣称已通过。

## 原房真实后继

06:32后原r186的11份请求全部保留，旧Planner意图通过v5本地重新求解，仅新增1份Action答复；实际Hydralisk Move至r187、Native回放一致，1263-r187桌面截图已目视。证据 live-original-result.json。原房继续，未重建/重置；本例证明真实接线生效，不代表全局最优或完整终局。
