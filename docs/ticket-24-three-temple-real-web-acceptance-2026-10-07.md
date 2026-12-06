# Ticket24 / Slice254-R8-16：三张庙台地图真实网页准出

Standard5、Standard6、Skirmish3的**已选电子配方通过**。加上复用、不重跑的六张已过布局，官方布局为 **9/9**。本片仍OPEN：优先地图还剩Lost Temple和Daybreak两张；其余18张经典图后置。T23为33/36余3片，T27为5/6余1片，完整对局／写表／复盘三链仍0/3，不用地图验收代替产品验收。

## 实际验收范围

| 布局 | 所选规模／桌面／预算 | 实物／独立属性部件 | 源、Room、公开投影、SVG轮廓格 | 冻结障碍格／入口 | 网页结果 |
| --- | --- | --- | --- | --- | --- |
| Standard5 | Standard／54×36寸／2000分 | 32／34 | 2237 | 1466／4 | 40mm雷诺进场；r4、P2 Movement、0–0 |
| Standard6 | Standard／54×36寸／2000分 | 32／34 | 1795 | 1199／4 | 40mm雷诺进场；r4、P2 Movement、0–0 |
| Skirmish3 | Skirmish／36×36寸／500分 | 16／17 | 960 | 614／2 | 六个32mm Marine摆放；r4、P2 Movement、0–0 |

任务分别是Hold Position／Gauntlet与Hold Position／Char Plains。平台ordinary／Size3／HIGH为明确可编辑的电子约定，不冒充官方逐件属性；选择Ramp后Size1／MID遵循原规则。保留原图、真实分区及孔洞，不跨规模拉伸。每座坡道仍为一个Rules实体，内部精确子格分别8、14、15、22、17个，base/top入口各一个，不按子格重复创造实物。

原ClientDomain→HTTP Adapter→原工厂→SQLite实际创建、邀请、加入三图；随后宿主只恢复各自原库、密钥与genesis。每图在真实网页完成任务初始化、P1先手选择、进场、结束激活四条转换，r0→4。每次Apply自动Replay，最后均四回执、verified、matchesCurrent。源码变动后没有重建房间、重做已成功动作或再次点击Replay。

五底盘审核、非零障碍、双方合法进场、必要任务点与整底盘象限可达、双方连通均进入真实冻结。准出要求“至少一种当前底盘”，**不要求每个底盘进入每个坡口**。MID/HIGH与两级端口通过实际高度图，4／4／2入口，不用旧ground→HIGH假设。前序条件局面原Rules证明地面↔MID、40mm雷诺MID↔HIGH及缺入口／悬空拒绝；这不是一段从场外连续走到台面的完整对局历史。

三图SVG逐格与实际公开投影及源分解一致：零漏格、零多格、零错配，显示中心舍入最多0.5 milli-inch；父层Y翻转与原图一致。原图、规则与棋子层互不影响。390px页面无横向溢出，Fit恢复完整桌面。真实棋子头像与所有实物轮廓已实际查看。Skirmish编辑器真实点击推荐按钮、再更新规则预览，17/17定义、960格编译成功，请求只选择来源端口，不携带原始`role`或替代几何。

## 本轮修复及验证边界

1. 原选表移动用坡道外接矩形、将相邻台面当障碍：修完整底盘union支撑／Sweep与顶部入口授权；红20922→唯一绿22200，原Move实例化和Apply真正改变位置／高度，缺端口和越界仍拒绝。
2. 原冻结器假定所有入口都ground→HIGH，native MID/top端口导致崩溃：原Reachability接实际typed高度图、精确表面、完整象限见证；既有具体bug专项25408红→28434绿，另外两图各一次实际输入验证。最终三Room冻结证据优先于早期诊断。
3. 最后Terrain重构漏传`footprintCells`：先用保存的实际输出复现源960格→运行944格；补原工厂字段，三图实际生产证明源→SQLite→展示逐格完整。早期只比两个错误输出相等的“通过”不作为准出证据。
4. 推荐请求中的端口`role`触发客户端权限字段拒绝：两次实际ClientDomain调用未到HTTP／未建Room；保留失败记录，改为`useSourceAccessPoints`显式选择，服务器恢复已固定的真实端口。没有放宽权限字段守卫。三次新建房实际通过。
5. 公开投影旧白名单再次删掉子格：真实HTTP／SVG复现960→944；公共投影仅增加并递归过滤`footprintCells`，新包同Room实际显示960。未将任意未知字段直接透传。
6. 旧示例中心圈与正式任务点重复：Skirmish真实5号点(24,18)，旧圈在(27,18)。共用显示器优先当前`board.missionMarkers`，只在缺少正式集合时回退旧示例／冻结位置，保留其它效果标记。最后只读网页核对Standard各5、Skirmish3个正确任务点；原r4／stateHash／binding完全保持，动作与Replay旧绿复用。

全部沿用原生产链，没有并行规则器、模型调用或训练晋级。既有具体bugfixture仅跑受影响阶段；没有无关新测试／全量矩阵。三个网页导出对应三个不同的实际源码状态，后两次复用未改CSS；没有清缓存、安装或覆盖旧包。最终包为`build/official-native-temple-web-export-markers-crjw42/export`。

操作层曾误等旧控件／遗漏label中的piece、等待窗口短于真实返回、把Replay摘要当完整状态，以及第一次地图点击没有写入放置提案；纠正后从实际修订续行，六模型使用可访问坐标表单完成。成功动作不重做。背景worker和短轮询防止工具超时重置影响Room；SQLite／宿主独立恢复。最终截图等待真实SVG背景／头像解码完成：三个背景、两个雷诺、六个Marine都成功加载；只有SVG节点出现但尚未解码的早期截图保留为过程记录，不用作最终素材证据。

## 截图与证据

| 布局 | 最终原图／规则／真实棋子 | 最终390px玩家视角 | 四回执自动Replay |
| --- | --- | --- | --- |
| Standard5 | [全图](../build/official-native-temple-web-k1qyXi/standard-d6-5/20-final-player-media-ready-whole-board.png) | [窄屏](../build/official-native-temple-web-k1qyXi/standard-d6-5/21-final-player-media-ready-390-fit-r4.png) | [实际回执](../build/official-native-temple-web-k1qyXi/standard-d6-5/actual-final-auto-replay.json) |
| Standard6 | [全图](../build/official-native-temple-web-k1qyXi/standard-d6-6/20-final-player-media-ready-whole-board.png) | [窄屏](../build/official-native-temple-web-k1qyXi/standard-d6-6/21-final-player-media-ready-390-fit-r4.png) | [实际回执](../build/official-native-temple-web-k1qyXi/standard-d6-6/actual-final-auto-replay.json) |
| Skirmish3 | [全图](../build/official-native-temple-web-k1qyXi/skirmish-d3-3/20-final-player-media-ready-whole-board.png) | [窄屏](../build/official-native-temple-web-k1qyXi/skirmish-d3-3/21-final-player-media-ready-390-fit-r4.png) | [实际回执](../build/official-native-temple-web-k1qyXi/skirmish-d3-3/actual-final-auto-replay.json) |

[三图共同准出回执](../build/official-native-temple-web-k1qyXi/temple-three-selected-recipe-acceptance.json)；各图目录保留逐格、最终标记、推荐请求／编译、图层、截图、具体红证据。[真实HTTP耗时](../build/official-native-temple-web-k1qyXi/actual-web-gate-request-timings.json)属于三并发隔离地图宿主、无LLM的测量，不是对战agent速度证明。Standard实际Replay从约7–9秒升到r4的20–24秒，后续性能优化应覆盖此开销，但本轮没有修改Replay或裁剪证据。

## 原房间恢复与下一交付

admission根为`build/ticket-24-official-premade-map-source-review-20261006-v1/admissions`。

| 布局 | 原目录后缀 | 最终宿主PID／入口 |
| --- | --- | --- |
| Standard5 | standard-d6-5-source-port-XY6mHd | 59221／http://127.0.0.1:51044 |
| Standard6 | standard-d6-6-source-port-nVVPHK | 59235／http://127.0.0.1:51043 |
| Skirmish3 | skirmish-d3-3-source-port-2x0B8Z | 59228／http://127.0.0.1:51040 |

各`live-recovery.json`为实际r4，原建房r0证据不覆盖。宿主独立、可恢复，不靠历史PID当活性保证。六旧r4Room、事实r47和主线对局不动。地图源码在独立worktree，未宣称主线部署完成。

下一步：Lost Temple及Daybreak按原图边界、规则覆盖、重叠、实际任务／部署／底盘与当前Web同流程收口；形成共同自动化准出入口后，回到原人机同链路对局、两类军表／计划、复盘。其余18图最后扩展。任务数量按交付物记录，T24剩余Slice总数仍未冻结。

仍未批准任意自定义属性、全部任务运行组合、全量地图和完整人机产品；手动主动能力／relocation UI registry仍有High缺口，完整对局前必须接原executor。地图隔离宿主无Provider／角色服务，其404不作为功能通过。逐格描边亮度与地图列表准出文案跟踪，不以地图报告掩盖。清理已取消；无删除、依赖安装、数据刷新、代理／K3、提交／推送。Provider calls／units／费用为0／0／¥0，trainingTruth=false。
