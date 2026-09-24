# Ticket 24 / Slice 254-R8-2 — 三图 PoC:人工审校 Layer A/B、base-aware 拓扑与公平性证据(2026-09-24)

> 本片按 2026-09-24 重订文档
> (`docs/ticket-24-slice-254r8-topology-fairness-revision-v1-2026-09-24.md`)
> 执行,**不再使用**"五底盘全部贯通"硬门槛;旧 4/5、3/5 结果仅为诊断。
> 交付:官方来源清单、冻结的 base-aware 验收矩阵、三图(Lost Temple /
> Blue Storm / Abyssal Reef)人工审校 Layer A(美术分区)与 Layer B(规则
> 语义)绑定、Lost Temple 西南收口实测与提案级 tabletop-adjusted 几何、
> 图像/规则/路径三层叠加与桌面/触屏截图。未宣称任何 20/20。

## 1. 官方来源清单(先行的第一检查点)

`build/ticket-24-slice-254r8-2-poc-v1/official-source-inventory-v1.json`
(哈希 `8f5aa249…03579a`,生成脚本
`scripts/support/ticket-24-slice-254r8-source-inventory-v1.mjs`):

- 官方 Core Rules Book:2026-09-24 从官方 URL 重新下载,与 2026-09-23 本地
  镜像**逐字节一致**(sha256 `27639c56…0ea54`,128 页);未覆盖既有快照。
- 页码锚点:4.6 Gap Clearance(p37)、Part 7 LoS(p45)、9.3 设置序列与
  地形密度建议(p78)、官方预制布局 D6 Standard(pp116–121)/ D3 Skirmish
  (pp124–126)及附加页(122–123, 127)、ISBN(p128)。
- Terran/Zerg/Protoss P2P 卡表与 FAQ(2026-09-03 镜像)哈希入册。
- 规则 vs 地形建议已在清单与矩阵中显式区分;20 张经典种子美术哈希入册,
  与官方布局分属不同 ID 命名空间。

## 2. 冻结的验收矩阵

`docs/ticket-24-slice-254r8-base-aware-topology-fairness-acceptance-v1-2026-09-24.md`:
剖面 ground_size2(≥1in)/ground_size3plus(≥3in)按官方 4.6,通行与停留
分离,飞行 transit/landing 独立;硬失败 = 同一目标同一剖面恰一方可达的
**不对称**缺失;双方均不可达 = 对称地图机动限制(诊断);换席比较、
advisory 区间与校准顺序(官方布局语料先行)全部冻结。

## 3. 三图绑定(人工审校,候选视觉类别不充当规则属性)

`content/competitive-map-semantic-geometry/r8-poc/`(索引 index-v1.mjs):

- **Lost Temple v2(art-true,38 区域)**:以 R6 mask-traced v1.1.0 为基线,
  经工具链 v2 候选 + 像素横断面逐区域复核,三处记录在案的修正:
  C1 西南水塘按 v2 测量拆为两体(v1.1.0 的连颈在裁剪原图复核下不成立);
  C2 西北水系东臂东缘回收至横断面实测水线;C3 南湖西臂幻影北凸
  (x693-703, y258-273)按列扫描实测为陆地而删除。墙体/高台/崖线/坡道
  保持 R6 实测值并逐项复核确认。
- **Blue Storm v2(20 区域)**:三块暗青主队高台(实测)+ 崖线(台面环
  扣除已审坡道口)+ 4 条坡道 + 4 处纯黑裂隙 void + 5 段中央岩脊结构;
  深蓝冰面斑块实测与普通冰面同簇,如实不标注;无水域无植被(冰原)。
- **Abyssal Reef v2(13 区域)**:收紧水域谓词(第一轮发现过淹苔礁坪陆桥
  与东北苔脊)、东洋按 y=500 记录切线二分(栅格上限)、中央环形水道内
  珊瑚岛设为包含结构(拓扑中心区正落在该岛——美术与拓扑冲突如实记录);
  美术为单层礁坪,**不设** standable_high_ground(歧义记录),裂缝岩列
  为结构路障。

## 4. Lost Temple 西南收口:实测结论(a/b 白纸黑字)

按重订文档,五底盘结果仅为诊断矩阵(全部如实报告,含 not reachable):

- **art-true v2**:round_32mm 贯通;round_40mm/50mm 不贯通(神庙东南墙↔
  南湖北凸收口编译后约 2.1in;神庙西北巷道 0.9in);round_80mm/
  rect_40x100mm 不贯通且中心目标不可达(南湖"西臂+岛屿+主体"连续水障,
  唯一 80mm 级通道美术实测约 2.4in)。与 254-R7 披露一致,且 v2 修正未
  改变该结论。
- **提案级 tabletop-adjusted(4 条记录调整)**:西北水系东臂西移 25、
  北高台西缘东移 12、南湖北凸西缘东移 35、西臂北缘南移 20 归一化单位。
  复测:round_32/40/50mm 入场+贯通+全部目标**通过**;80mm 与
  rect_40x100mm 仍受阻——达到其通行宽度需改写南湖岛屿系统、超出保持
  地图身份的底线,**精确 blocker 如实记录**,留待认证策略/用户裁决。
- 调整版是**提案**(`proposal_pending_user_review`),差异图与路径叠加
  已产出,未经用户审阅不予接受;art-true 保持默认显示。

## 5. base-aware 拓扑与公平性(三图)

按冻结矩阵计算(脚本 `ticket-24-slice-254r8-2-base-topology-v1.mjs`,两对
探针对:拓扑区目标 + 任务象限目标):

- **Blue Storm**:两对探针下无不对称硬失败、无对称缺席;地面两剖面两侧
  均可达全部目标。zone 目标的路径代价比/时序差超 advisory 区间
  (如 centre 剖面比 0.30)——拓扑设计的刻意长短路线不对称,记录待审阅。
- **Lost Temple**:ground_size2 双方可达全部目标;ground_size3plus 在区
  目标上对称缺席(双方均不可达,地图身份),在 mission-quarter 探针上有
  2 处单侧可达的不对称条目(south_east/north_east)——按矩阵记为硬失败
  发现,换席对照数据已入报告,待人工复核(探针级,preview authority)。
- **Abyssal Reef**(Grand Offensive,标签
  `scale_exact_preview_not_official_task_geometry`):ground_size2 双方
  可达;zone-centre 与 3 处象限探针存在 ground_size3plus 不对称/缺席
  条目,同样按硬失败/诊断入报告待复核。

## 5.1 后续修正(2026-09-24 晚,坡道通行接入拓扑模型)

base-aware 拓扑模型随后补入**声明坡道通行边**(portal:经已声明 access
point 在台地顶面穿行,落点为适配器 groundApproachPath 的正确侧)。修正后
三图公平性条目变化(证据已按同一门禁复跑,R8-2 门禁 13/13 复过):
LT mission-quarters 的 size3plus 不对称条目由 2 处变为 4 处(坡道通行使
单侧可达的探针增加,更如实);BS 仍无硬失败;AR 条目同口径更新。详见
`build/ticket-24-slice-254r8-2-poc-v1/r8-2-evidence-report.json` 与
R8-4 进度文档。

## 6. 验证收据(本片唯一聚焦门禁,两轮收敛)

命令:`node scripts/verify-ticket-24-slice-254r8-2-poc-v1.mjs`

**PASS,exit 0,13/13 检查,9 张触屏/桌面截图,0 浏览器错误,0 Provider
调用**,reportHash `4bbd96db…f6d13`
(`build/ticket-24-slice-254r8-2-poc-v1/r8-2-gate-report.json`)。

门禁内容:创作脚本漂移守卫(内容绑定与重跑产物哈希一致);契约+类间
分离+对齐收据(三重投影往返零误差);适配器编译;逐图规则查询断言(移动
被水/结构阻挡+负对照、结构挡视线/水面不挡、草丛跨区域断视线且永不成为
阻挡区域、未声明坡道跨崖非法/经坡道合法);五底盘诊断矩阵如实核对
(LT art-true 仅 32mm 贯通、调整提案 32/40/50 通过);base-aware 拓扑硬
失败清单核对;调整台账与双绑定哈希绑定;三图桌面+390px 触屏查看器
(叠加开关、区域行数、点选详情、无横向溢出、零浏览器错误)。

收敛过程:第 1 轮发现草丛探针路径同时穿过真实水域(探针质量问题,断言
改为"草丛永不作为阻挡区域出现"——语义不变、不放宽);第 2 轮一次通过。

## 7. 如实声明

- 候选分区(R8-1)是创作工具,不是规则地图;本片全部规则属性均为人工标注,
  审校记录与歧义随绑定版本化。
- 五底盘 4/5、3/5 均为诊断;不构成地图验收判决。
- tabletop-adjusted 为提案,未接受;官方布局提取与剩余 17 图尚未开始,
  不宣称 20/20;Rules 编译器/kernel 未动
  (`rulesAuthorityBeforeIntegration:false`、`trainingTruth:false` 全程)。
- 未读凭据、未调用付费 Provider、未改 Room、未刷新官方源数据、未覆盖
  美术资产;无关脏文件
  `scripts/verify-ticket-24-slice-254r7-map-gallery-browser-v1.mjs`
  原样保留。

## 8. 产物索引

- 绑定:`content/competitive-map-semantic-geometry/r8-poc/`(7 个内容模块
  + index-v1.mjs)
- 工具:`scripts/support/ticket-24-slice-254r8-2-{measure-kit,poc-authoring,
  poc-evidence,base-topology}-v1.mjs`、`ticket-24-slice-254r8-source-inventory-v1.mjs`
- 证据:`build/ticket-24-slice-254r8-2-poc-v1/`(official-source-inventory、
  r8-2-evidence-report、r8-2-gate-report、逐图 layer-a/layer-b JSON、
  叠加 PNG(Layer A/B/路径/LT 差异/LT 提案路径)、browser-evidence 9 图、
  screenshot-captions-zh.md)
- 文档:本片文档 + 验收矩阵 + 重订文档(既有)
