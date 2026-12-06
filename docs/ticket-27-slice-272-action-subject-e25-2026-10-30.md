# E25：行动禁用项的主体与引用合同

T27/S272，P1/P2/P5。原D r23/e5170，无pending，PID36571正常关闭；不重演实验、不清费用或错误计数。

## 证据和原因

真实回复01201d8e把SELECTED_SPATIAL_ACTION_REQUIRES_BATTLEFIELD解释成场景缺少战场，声称部署后仍不能移动。生产者`official-selected-roster-spatial-action-runtime-v1.actionContext`实际检查`activePiece(piece)`，即单位isOnField、未摧毁且仍有模型。实际0100d6e0来源中Marine1的onTable=false、deploymentStatus=in_reserves_awaiting_legal_deploy；地图54×36英寸、1804地形cell存在。

现有精简禁用列表只显示错误码，未连同源单位在场状态。逐字复制的disabledReason又没有接入已有exact_source_alias，导致模型读到值却被当作纯目录字段拒绝。整份目录和Host stateRef仍不是原生游戏事实，不能一概放行。

## 单一来源接口

| 生产者 | 消费者 | 本次变更与边界 |
|---|---|---|
| 同一inspect.availableUnits＋disabledActions | 共享行动资格/禁用目录 | 以唯一unitId关联，展示onTable/deploymentStatus等原值与原件路径；找不到或有重名则不推断 |
| 原生禁用项逐字字段 | 现有view reader / Native fact verifier | 单字段地址别名映射到原disabledActions索引；仍核原件、实际读取、精确值和独立语义 |
| 已保存引用错误 | 同产品下一纠错请求 | 当前sourceNavigation附原选中项及其主体状态；旧错误和原回复不改 |
| Host stateRef | 角色控制解释 | 只作来源身份，不证明战斗、可达性或工具能力缺失；保留清楚的引用分类 |

不更改行动合法性、不批准blocked提案、不替模型选择部署、不推断后继移动可用、不放开全目录作事实。先用原件复现，再同Product捕获受影响下一请求及冷构造；通过后才实际继续。

## 工程验收

- sQ3HJ0 RED：实际禁用move行缺少同源subjectState，onTable为undefined而原件为false。
- 修改三个共享产品文件：`roster-action-eligibility-view-v1.mjs`关联唯一单位原值；`roster-workflow-receipt-view-v1.mjs`新旧视图一致刷新禁用主体并映射四种精确字段别名；`roster-native-fact-claims-v1.mjs`向旧错误的下一请求送达选中项主体、区分Host身份引用。
- rsgTEs一次GREEN：原件未改，旧视图正确刷新；单位重名/缺失不猜；真实disabledReason精确引用通过、错值和整目录仍拒绝；源字段相等不授语义认可。同Product下一请求/冷构造保留当前纠错/调用/草案，0Provider、0Native、0生产写。已过门不重跑。
- PID51556打开原D r23/e5170单步入口，日志`runtime-e25-action-subject-1793315381825.log`。真实7c06a0d1改用原字段，系统补读；9e735a6a确认后e5192进入来源审核，但仍误称部署后不可移动。
- 7c6ab655/2b0f5131独立审核正确识别onTable=false与真实deploy域，否定缺地图/部署后永久受限推断；e5211自动回交原方法，未放行错误blocked。
- 20c1d093/dd8a07e改为部署→检查后态→bounded_arrival_control；系统交付准确deploy域。尚未执行部署，参数仍为空，不能称到达实验成功。上述6请求共1,262,720 provider units、Provider延迟58,748ms，旧账不重置；0Native/改稿/对局。
- 最后回复已保存而本地诊断会话OOM退出，原工作后处理未完；E26工程修复并无新增调用收尾，D r23/e5240、result c9cbe285，原稿和calls2保留，详E26报告。PID51556/70146均已退出，无pending。

`harnessLoopUsed=true`；targetGames=starcraft，P1/P2/P5，事实方法/引用控制路由；上述证据仅工程输入/来源绑定，非UI、战略优越性或完整P6通过。无本局记忆与训练写入，trainingTruth=false；若新投影混入不同场景或放行错误值/整目录则停用该投影。T27 5/6、T23 33/36、余4片、正式2/6、新局0/12。
