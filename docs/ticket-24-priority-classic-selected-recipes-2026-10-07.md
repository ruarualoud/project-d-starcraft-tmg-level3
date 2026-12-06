# T24 / S254-R8-16：两张优先经典图的同版准出

## 当前范围与入口

官方九张已选电子配方9/9真实网页结果保持，不重跑。优先经典Lost Temple与Daybreak均选54×36寸／Standard2000／Hold Position／Gauntlet；其它十八经典后置，总目标不取消。T24本片OPEN、余Slice未冻结；T23 33/36余S248–250，T27 5/6余S272，三条完整链0/3。

Daybreak直接复用6.0.9已有任务、10入口20方向、整队合法上坡、原SQLite断点35→43、43条Replay及桌面／390px真实Web；不重建、不复跑。源`build/ticket-24-daybreak-forward-inner-stairs-v6-9`，产品证据`build/ticket-24-daybreak-forward-inner-stairs-signed-room-v6-9/same-room-ramp-resume-evidence.json`。合理策略机会轻量报告完成，不冒称严格对称或完整官方推荐地形认证。当前T23宿主网页仍需在回主线时检查，地图房截图不替代完整产品宿主。

Lost Temple当前生产目录`build/priority-lost-temple-selected-hbN7bi`。复用已有V7中央石广场平地解释，保留四面真实墙、北和西南两个可站高台；这是电子属性选择，不冒充官方RTS瓦片高度解码。原ART V4、水／墙／高地轮廓和官方任务坐标不改；通用精度提案仅细化10非高地面，未改环／孔和高面／入口。binding `4f2c18b6bf280e6c0dcefd3a76f747f422c941a09bfcbec65ec77714caee5957`，overlay `a6322703a48f616b784c24bd1e55bee6dc4cc9494610e2c5b0885e18741a0451`。编译禁止正面积重叠0，真实Web准出尚未完成。

## 已修：相邻网格换层漏掉完整底盘接触带

第一次新搜索北口有候选、西南口无候选，原报告`clearance/ramp-clearance-report.json`保存。旧西南见证的ground中间点已触高地，不能继续作合法ground起点；当前搜索正确排除这些点，但只尝试一步相邻格换层，遗漏可通过接触带。

原Rules探针分开保存：首个ground(19.25,9.75)→high(19.25,9.25)未穿access矩形，正确拒绝`SPECIAL_TERRAIN_ACCESS_POINT_INVALID`，不修改Rules放行；改变实际候选为ground(19.25,9.75)→high(19.25,8.75)→high(19.25,6.25)，真正Special Terrain kernel／executor Apply接受，3.5寸≤冻结Marine4寸印刷Move。

唯一源码改动`scripts/support/semantic-ramp-clearance-diagnostic-v1.mjs`：**原相邻换层为空时**，按半径／步长提有界较长穿口段；仍穿同一access、从真实ground可达点开始，调用权威完整底盘精确扫掠碰撞。地图／入口／底盘容差／Rules不放宽；已有相邻候选分支保持。仅西南一次修后PID74901／exit0／568ms：11可达入口点、844完整落点，候选3.061寸。

`combined-two-ramp-clearance.json`明确北口保存复用、西南新血缘；不是重跑全图。两当前路径首次以Marine印刷4寸进入原地形Rules：PID75229／exit0／1932ms，2/2实际Apply，北2.5寸／西南3.061寸。无新无关测试文件或旧图绿门复跑。

任务生产先由空route前置拒绝，修复后生成包装又误传normalized schema；stderr原样保留，不计地图失败。新raw合同包装归一化bindingHash全等；一次PID75763／exit0／7321ms通过Gauntlet，1部署／5任务绑定元数据、五底盘／双方进入／必要目标／对侧连通。不是五任务实际完整执行或其它部署通过。

## 原Client／工厂／SQLite与真实Web已完成

独立目录`build/ticket-24-official-premade-map-source-review-20261006-v1/admissions/lost-temple-selected-6bHlqk`，Room `classic-lost-temple-standard-selected`。原ClientDomain→HTTP handler→ProductRoomSetupPort→实际工厂／SQLite创建、邀请和加入成功，PID76963／exit0／53.874秒；r0／Round1 start_of_round，1610地形行、15单位全部预备队、0–0。地图冻结消费同一候选与路线以及canonical完整底盘／whole-quarter策略。驱动全文留在`executed-driver-transcript.json`，不是新测试或新规则实现；密钥只在0600`worker-private.json`。

权威绑定`0dd6bcf5411e5c44255ad7398b548f2e55ec3c01fbe83b6d26990d93861e17c6`，r0 stateHash `feb4270b6bf8aae55e1c27dc5da298e2d99ddcb3e3331fb0f3d507a026ead664`。原主线、九官方地图、Daybreak43库不重建。实际冻结／运行／公开呈现读取见该目录，而不是把旧地图3/5证据换绑。

2026-10-08（本地时间）实际原UI四动作：任务开始→P1先手→40mm雷诺从top沿边6.3寸进到(6.3,30.1)→激活收尾。每条自动Replay一次，r0→4、四回执与当前状态一致；没有为截图重发动作或重验Replay。当前P2／Round1 Movement，0–0、14预备队。同Room／SQLite／MatchBinding不变，r4 stateHash `a79dd0fa6b30ad57d4318d99e1e229a5757c86134d91a5b337538130bfbb071f`；`live-recovery.json`已更新，producer原r0报告保留。

**发现并修复实际背景版本错绑。** 冻结ART V4 SHA `b75cee3c6834f1c13fa39996f8b0eb82410e3659bf0649fee5c440113f19f865`，原网页却按seed加载图库V2 SHA `0e446eef900ac64f0e685157102c35479ddf6ca62703374b9b54f9fe132b5a6c`。红截图与响应存`build/priority-lost-temple-web-XCQ9Yj/frozen-art-mismatch-red.json`。只改`apps/starcraft-tmg-expo/lib/level3/battlefield-media-assets-v1.ts`：显式冻结assetPath优先于seed默认，已有V4打包；未指定path的图库行为保留。不更改地图、Rules、Prompt或Skill。一次离线构建PID90532／exit0，复用未改CSS、无clear；新包`build/priority-classic-frozen-art-web-DtF7yE/export`。新宿主PID91365／`http://127.0.0.1:53160`只恢复同库r4，bootstrap未改状态。

修后真实网页下载的背景SHA与V4逐字节相等，1536×1024背景和1254×1254头像成功解码。1610源／运行／HTTP地形全部保持；雷诺经过后原Rules移除5格草丛，因此**当前1605可见SVG＝1610−5**，逐ID／边界零错配，而非漏传。五任务点严格为(12,24)、(42,12)、(36,24)、(18,12)、(27,18)。背景关闭仍保留1605规则格／1头像，规则关闭仍保留背景／头像。390×844视图scrollWidth=clientWidth=390，无横向溢出。实际40mm完整底盘在地图内，头像正常，无pageerror。

准出文件：`build/priority-lost-temple-web-XCQ9Yj/lost-temple-selected-recipe-web-acceptance-final.json`，所引用Rules／任务／冻结证据文件已逐一确认存在。早期自动化等待文案超时与新页变量未绑定保留为驱动错误，不是游戏拒绝；后者未提交游戏动作。原背景错误图和首批可能尚在载入的截图不是最终视觉证据。

![原网页V4与规则边界](../build/priority-lost-temple-web-XCQ9Yj/lost-temple-r4-v4-art-rules-final.png)

[原图单独显示](../build/priority-lost-temple-web-XCQ9Yj/lost-temple-r4-v4-background-only.png) · [规则层单独显示](../build/priority-lost-temple-web-XCQ9Yj/lost-temple-r4-rules-only.png) · [390px页面](../build/priority-lost-temple-web-XCQ9Yj/lost-temple-r4-mobile-390-final.png) · [完整手机战桌](../build/priority-lost-temple-web-XCQ9Yj/lost-temple-r4-mobile-board-final.png)。以上最终图已实际查看；水域／四墙／高面／草丛选择属于电子解释，装饰或不可达区不承诺像素级还原。

当前所选配方：官方9/9＋优先经典2/2；Daybreak复用同版既有证据，不重新初始化或重跑旧绿。不是20经典图、全任务／部署或完整产品准出。LostTemple两口Rules路径在独立条件局面接受，**尚不是同Room从进场到高台的完整历史**；Daybreak已有整队合法上坡历史。下一交付：固化共用自动化检查/记录方法，并在原完整产品宿主浏览器恢复Daybreak同房，推进对局／两类军表计划／复盘。明显源边界错误、必需任务空间失败、Rules／Replay不一致继续阻塞。

## 成本与限制

0 Provider calls／0 units／¥0；无来源刷新、安装、删除清理、代理K3、提交推送或主线部署。Harness `fact_probe_prompt`，原规则与Client链留工具证据，无策略记忆／训练晋级，`trainingTruth:false`。全属性／全任务、完整人机产品、有无长期计划对照、从头2000军表和复盘未完成。
