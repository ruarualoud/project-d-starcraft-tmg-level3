# Ticket 24 / Slice 254-R8-8 — 剩余四隔离图(cloud-kingdom / destination / fighting-spirit / ohana)桌面化美术+语义几何同步改造

2026-09-25。承接 r8-7(LT/Frost 已改造登记),本片把 r8-5 已在最终量具下
验证为硬失败清零、但美术未动的四个 `proposal_pending_user_review` 提案,
按用户"为了桌面任务公平性可修改原图"的授权,逐一转为**美术+几何同步**
的 v3 正式改造。每图:原图/调整图规则叠加、双方路线叠加、前后裁片、定
量报告、r8-7 聚焦门一次、按图提交。预存脏文件(254r7 gallery verifier)
原样保留。

## 改造与结果(同一量具)

所有几何与已验证提案**逐点一致**;本片的新增工作是把对应美术改到同步,
并复核真实规则属性加载(合同/分离/编译、规则查询+负对照、五底盘矩阵、
拓扑公平、双尺寸截图)。

| 图 | 几何(=r8-5 提案) | 美术同步 | 硬失败 | advisory | 提交 |
|---|---|---|---|---|---|
| cloud-kingdom | temple_ne_base_mist L 环裁至西柱(西桥落点走廊 1.3→≥3.2in) | 雾带重绘灰台地(cloud-kingdom-display-v2.png) | 2→0 | 0 越界(**preview_passed**) | `4ad1034` |
| destination | 通道 A 双裂谷缘 ±12 归一化单位(2.9→3.7in) | 白岩缘条带重绘暗甲板(destination-display-v3.png) | 3→0 | 3 越界(与 art-true 相同,如实) | `948eb07` |
| fighting-spirit | 河湾接缘段 +90(3.24in)+主台东南凸角 (-20,+40) | 河段美术整体平移粘贴+条带/凸角重绘草地(fighting-spirit-display-v3.png) | 1→0 | 2→1(仅 turnDelta) | `6f940a3` |
| ohana | plateau_br 西缘 +25/西南缘 +27、WM 东缘 -30 | 崖缘条带重绘棕土地(ohana-display-v2.png) | 2→0 | 4 越界(地图本体性,r8-7 判不失真不可改善) | `dfc424f` |

机制:共享件 `scripts/support/ticket-24-slice-254r8-8-redesign-kit-v1.mjs`
(pip/环有效性守卫/拓扑评估/按连通域色调+纹理匹配的确定性纹理移植/整
件美术平移)。逐图生成器 `ticket-24-slice-254r8-8-<slug>-redesign-v1.mjs`,
逐图台账 `<slug>-tabletop-redesign-ledger-v1.mjs`(未列入的加宽禁止)。

证据(build/,各含 redesign-report.json 与 4+ 张图):
- `build/ticket-24-slice-254r8-8-cloud-kingdom-redesign-v1/`(reportHash `5f28eb8d…`)
- `build/ticket-24-slice-254r8-8-destination-redesign-v1/`(reportHash `cea1ad17…`)
- `build/ticket-24-slice-254r8-8-fighting-spirit-redesign-v1/`(reportHash `88f7cfda…`)
- `build/ticket-24-slice-254r8-8-ohana-redesign-v1/`(reportHash `ea6ded2e…`)

聚焦门 `scripts/verify-ticket-24-slice-254r8-7-redesign-gate-v1.mjs`(注册
表扩至 6 图):每图一次 PASS 5/5,0 浏览器错误;不变量——v2 旧绑定硬失
败原样保持(量具未变)、v3 硬失败全清零、美术文件 sha256 与绑定一致、
台账可解析。门报告合并 30 项(LT/Frost/CK/dest/FS/ohana),
reportHash `d3ce232f…`。

## 验收登记(重算一次,reportHash `b4dbddd0…`)

| 状态 | 数量 | 图 |
|---|---|---|
| isolated_hard_fail | **0** | — |
| preview_passed | 3 | circuit-breakers、cloud-kingdom、python |
| preview_passed_with_advisories | 17 | 其余全部(含 lost-temple/frost/destination/fighting-spirit/ohana 的 v3) |

20/20 经典图在 fail-closed 预览登记下**再无换席可达硬失败**;所有
advisory 越界逐项公开(ohana 4 项为地图本体性,其余各图 1-4 项)。

## 边界(重要)

- 这**不是**全图集产品准出:本登记是预览/校准级验收。Room/Rules/Agent
  同版接线、部署卡坐标接入、生产路由切换均属 Codex;六张 v3 图的旧接
  线证据(R8-2/R8-3/R8-4/R8-5/R8-6/R8-7 各浏览器/接线门)基于 v2 绑定,
  对 v3 已过时,集成时以 v3 重新接线。在 Codex 完成同版接线与正式
  Room 认证之前,不宣称 20/20 图集完成。
- v2/v1 绑定与美术全部保留为不可变历史;v3 为显示/评估默认。旧
  `proposal_pending_user_review` 变体文件保留在库(其几何已并入 v3),
  供对照;whirlwind 提案维持"已失对象、建议驳回归档"。
- 未降官方 4.6 门宽、底盘碰撞、覆盖率合同或公平门槛;未画与美术无关
  的几何体(纹理移植只落在旧环内、新环外的腾出区域,FS 河段为整件平
  移);0 Provider 调用、0 凭据、0 Room 变更。
