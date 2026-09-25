# Ticket 24 / Slice 254-R8-7 — Lost Temple 与 Frost 桌面化美术+语义几何同步改造

2026-09-25。用户授权:为了桌面任务公平性可以修改原图,不再把 LT/Frost 的
结构缺陷推回裁决。本片对两张隔离图做**较大范围但仍一眼可认出原图**的
美术+语义几何同步改造,先定量论证、再生成改造、再聚焦门各跑一次。

## 定量论证(改造前,解析级)

工具:`scripts/support/ticket-24-slice-254r8-7-redesign-diagnosis-v1.mjs`
(与 Ohana/Frost 前案同一 freeWidthAt 量具;报告
`build/ticket-24-slice-254r8-7-redesign-diagnosis-v1/diagnosis.json`,
reportHash `cfd7727c…`,附口袋+阻塞前沿+门宽叠加图)。

**Lost Temple**(art-true v2):
- 硬失败 `topology-zone-centre:ground_size3plus`,失败侧 p2;目标格 (27,17.5)。
- p2 地面连通域(3.0in 净空)1485/3727 格,在神庙丘前沿止步;目标 3in 内
  无任何 p2 侧可达格(目标最近可通过格在丘南=p1 侧)。
- p2 可达的坡道门:北坡道声明 1.404in(落点实测自由宽 1.872in)、东坡道
  声明 1.404in(实测 2.859in)、北高台坡道声明 1.62in——**四条神庙坡道
  全部声明 26 归一化单位 = 1.404in < 3.0in**(官方 4.6,Size≥3)。p2 到达
  目标的唯一路径是经坡道 portal 跨丘,门宽全不达标即换席硬失败。

**Frost LE**(art-true v2):
- 硬失败 `centre/tower_n/tower_s:ground_size3plus`,失败侧 p1(西南)。
- p1 地面口袋(3.0in 净空)仅 334/4850 格;阻塞前沿 11 处收口实测
  1.0-1.803in(逐出口剖面 2.04-2.47in,前案),全部 <3.0in;无坡道。
- 收口全部位于 mass_west_edge / mass_west_centre_2 / mass_northwest 三
  块岩体的支尖与臂尖之间——口袋本身够大(内最大自由宽 13.9in),出口环
  全窄,属生成图西南象限的真实美术缺陷。

## 改造设计(美术+几何同步,不降任何官方标准)

### Lost Temple → v3(`lost-temple-display-v3.png` + `lost-temple-semantic-geometry-v3.mjs`)

- 几何:四条神庙坡道声明门宽 26→60 归一化单位(1.404→3.24in,官方 4.6
  Size≥3 达标,含栅格余量)。丘体、墙体、水系、高台、丛林及一切其他区
  域不动。**草(grass_sight)几何有意不动**:art-true v2 里车道本就是长
  草的土路(仅挡视线不挡移动),加宽土路保持同一视线语义,不偷换 LOS。
- 美术:四条基本方位车道带(3.3in 宽,限于丛林环带+小余量,环外已开
  阔地面原样保留)由深丛林重绘为开阔土面——确定性纹理移植(同图搜索
  供体偏移,色调匹配,只替换非土像素)。墙体像素未动(墙间几何间隙原
  已 ~6in)。
- 台账:`lost-temple-tabletop-redesign-ledger-v1.mjs`(4 条坡道 + 车道带
  像素统计 + 供体参数,未列入的加宽禁止)。

### Frost LE → v3(`frost-display-v2.png` + `frost-semantic-geometry-v3.mjs`)

机制说明:先试通用迭代修边(窗口化点移动)——细支岩体撞上适配器
cell 覆盖率合同 [0.6,1.75](官方编译规则,未降低),三轮不收敛,整体
回滚并改弦。最终采用**显式象限级操作**(7 条,全部入台账):删除形成
窄口的支尖/臂尖、拉动指名边界顶点——删除的是细(过覆盖)面积,覆盖
率合同保持。
- 北出口(通 tower_n/centre):mass_west_edge 东支尖删除 + mass_west_centre_2
  下支尖端删除、西端点东北移 1.55in → 走廊 ~3.3in;
- 东出口(通 tower_s/centre):mass_northwest 西北臂尖删除,北缘直抵臂根,
  对下支走廊 ~3.9in;
- 东南底部出口(通东侧路):mass_northwest 南臂+西南臂及回折段删除,残
  余南凸角上抬 1in → 底部走廊 ≥3.3in;
- mass_west_edge 伸向口袋的支尖删除(凹口并入口袋)。
- 美术:被腾出岩面(旧环内、新环外)按连通域分别重绘为亮雪(确定性纹
  理移植,色调+纹理度匹配,~5% 原岩像素留作雪面岩斑);硬边填充,过渡
  纹理由周边原图承担。
- 台账:`frost-tabletop-redesign-ledger-v1.mjs`(7 条操作逐条含阻塞点引
  用与移动量 + 各连通域供体参数)。

## 结果(同一量具,双方各底盘到任务点)

证据:`build/ticket-24-slice-254r8-7-lost-temple-redesign-v1/`
(reportHash `0cf68e8b…`)、`build/ticket-24-slice-254r8-7-frost-redesign-v1/`
(reportHash `fea1c4e9…`)。每图:原图/调整图规则叠加、双方路线叠加、
车道/象限前后裁片。

- **LT v3**:硬失败 1→0。centre 双 profile 双方可达:size3plus
  pathCostRatio 0.689(advisory 越界,如实记录)、turnDelta 0.994(回区
  间)、exposureDelta 0;size2 cost 0.746/turns 0.761。容量比不变
  (0.583/0.403,部署区未动)。advisory 越界 2 项(entryCapacity、
  pathCost)与 v2 相同,无新增。
- **Frost v3**:硬失败 3→0、对称缺席清零。三目标双 profile 双方可达;
  pathCostRatio 全部回区间(0.761-0.91,tower_s 由 0.571 修复);容量比
  1.0/0.964(原 1.0/0.972,微量移动如实记录);唯一越界
  traversalTurnDelta(size3plus 2-2.8 回合,p1 绕行南侧新出口,如实记
  录)。advisory 4 项中 3 项在区间。
- **聚焦门**:`scripts/verify-ticket-24-slice-254r8-7-redesign-gate-v1.mjs`
  ——合同/分离/编译、真实规则查询+负对照、五底盘矩阵、拓扑公平+改造
  不变量(**v2 旧绑定硬失败原样保持=量具未变**,v3 全部清零、美术文件
  哈希与绑定一致、台账可解析)、桌面/390px 截图 0 浏览器错误。
  **LT 一次 PASS 5/5、Frost 一次 PASS 5/5**(报告合并 10 项,
  reportHash `c66be82b…`)。

## Ohana v2 四项 advisory 评估(不出新提案)

证据:`build/ticket-24-slice-254r8-7-ohana-advisory-evaluation-v1/`
(reportHash `c1131e54…`)。
- entryCapacityRatio(size3plus 33/72=0.458):达 0.7 需 p1≥50,即在 v2
  已翻倍(17→33)的基础上再扩 ~52%——同量级缘移再来一次或再开一门,
  部署台轮廓抹除,**判不失真不可达**;
- pathCost/turnDelta/exposureDelta 三项的**唯一驱动是 tower_e**(centre、
  tower_w 双 profile 全在区间):tower_e size2 cost 0.478/turns 3.6/
  exposure 0.4、size3plus cost 0.43/turns 4.5/exposure 0.355。东塔远离
  p1 且中间隔高台群,p2 路线近而直——地图本体性;为 p1 新切东向走廊
  =高台群级失真,局部缘移改变不了 2.3× 路程差。**判不失真不可改善**,
  作为地图本体诊断如实保留,v2 提案维持 `proposal_pending_user_review`。

## 验收登记(重算一次)

`scripts/support/ticket-24-slice-254r8-acceptance-status-v1.mjs` 改为同
slug 取最高版本绑定(v3 登记,v2 留档),离线重算一次(reportHash
`df2ae044…`):

| 状态 | 图 |
|---|---|
| isolated_hard_fail(4) | cloud-kingdom、destination、fighting-spirit、ohana |
| preview_passed_with_advisories(14) | abyssal-reef、blue-storm、**lost-temple(v3)**、andromeda、antiga-shipyard、daybreak、**frost(v3)**、heartbreak-ridge、match-point、metalopolis、shakuras-plateau、tau-cross、whirlwind、xelnaga-caverns |
| preview_passed(2) | python、circuit-breakers |

其余 18 图状态逐项不变(量具未变的旁证)。cloud-kingdom/destination/
fighting-spirit 各有 `proposal_pending_user_review` 提案待用户审阅;
ohana v2 提案待审(本片附 advisory 定量评估);whirlwind 提案已失对象
建议驳回归档。

## 边界

- 本片是预览/校准级验收,**不是产品准出**:Room/Rules/Agent 同版接线、
  部署卡坐标接入、生产路由切换均属 Codex。LT/Frost 的 R8-2/R8-3、R8-4/
  R8-5 旧接线证据基于 v2 绑定,对 v3 已过时,集成时以 v3 重新接线。
- v2 绑定、v2/v1 美术、R8-2 时代 LT 调整提案全部保留为不可变历史;v3
  为显示/评估默认。历史 254r7 gallery verifier 未提交改动原样保留。
- 未降官方 4.6 门宽、底盘碰撞、覆盖率合同或公平门槛;未画与美术无关
  的几何体;0 Provider 调用、0 凭据、0 Room 变更。
