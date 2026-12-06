# 波兰首轮军表与本地战桌

[打开实装军表战桌](http://127.0.0.1:18946/desk?scene=equipped) · [完整军表与视频章节](../../../content/adversarial-search/poland-r1.json) · [后续开发与工期](full-match-roadmap.zh-CN.md)

## 验收表

| 子项 | 可以在什么地方检查 | 通过条件 |
|---|---|---|
| 同场实战参照 | 战桌底部的赛事提交与录像 | 两张军表属于同一轮对阵，视频可定位到两位参赛者的军表和五轮交战章节。 |
| 标准输入 | 战桌的参赛军表与建军审计 | 双方各 2000 矿、200 气，逐队核对模型数、费用、升级与所带卡牌。 |
| 实际完整对局 | 从开局拖到终局，查看首个交火节点 | 从全军在预备区开始，权威引擎产生交战事件和骰点，并在第五回合正式检查胜负。 |
| 逐步回放 | 战桌的步数、模型、战场与比分；独立重放记录 | 从新建初态重算每步，匹配合法动作、裁判签名、事件、骰点、模型坐标和终态哈希。 |
| 关键局面比较 | 关键走法中的部署、交火和收官节点 | 同一根哈希验证不同合法行动，显示对手真实可执行回应、胜率界及可证明的最强回应。未知局面显示未知。 |
| 实际页面 | Battle Lab 入口、步进、滑块、跳转、分支、军表及录像链接 | 无需登录即可离线逐步查看。最终浏览器验收使用实际生成的本局数据。 |
| 固定双表面对最强对手已求解 | 初态的人族独胜区间、规则覆盖及全部可能改变根值的分支 | **未通过。** 初态区间为 0%–100%。需要让全体合法行动、对手回应和条件骰路都进入证明，或用等价性、支配与上下界证明剩余分支无法改变根值。 |

## 当前实装双表的五回合对局

Mass Von BonkTable 的人族 9 队、Renon 的神族 10 队全部实际入场。原裁判在第 295 步按五回合上限判定人族 11 比 7 获胜。全局结算了 16 次远程攻击。两位选手的赛事回顾记录为和局，以下比分来自采用同一对军表的本地引擎实跑。[当前比赛房终局](../../../build/fixed-match-budget/equipped-match/match.public.json) · [比赛回顾片段](https://www.youtube.com/watch?v=pqa9jF_6AOw&t=1629s)

| 回合 | 计分步 | 人族累计 | 神族累计 |
|---|---:|---:|---:|
| 1 | 32 | 0 | 0 |
| 2 | 98 | 1 | 1 |
| 3 | 158 | 3 | 2 |
| 4 | 232 | 8 | 5 |
| 5 | 294 | 11 | 7 |

## 早期裁判配置的五回合实测

本节的 240 步与比分属于早期裁判配置。当前比赛房按选手实际装备和卡牌接入 88 项定义，另行保存每一步的收据和搜索树。[当前比赛房独立重放进度](../../../build/fixed-match-budget/equipped-match/verified-head.public.json) · [早期实跑页面](../../../apps/starcraft-tmg-battle-lab/search-replay.html)

工程裁判在第 240 步按第五回合上限判定神族获胜，终场人族 8∶9 神族。双方全部 19 个编队都实际登场。14 次完整远程攻击中人族发动 5 次、神族 9 次，共移除人族 5 个、神族 1 个模型。主线的 166 个骰点包含命中、防御及争先等用途。[终局记录](../../../build/poland-r1-acropolis/match.public.json)

| 回合 | 主线计分步 | 人族累计 | 神族累计 |
|---|---:|---:|---:|
| 1 | 32 | 0 | 0 |
| 2 | 82 | 1 | 1 |
| 3 | 139 | 2 | 3 |
| 4 | 192 | 4 | 6 |
| 5 | 239 | 8 | 9 |

第 119 步不朽者击杀雷诺。第 220 步人族掠夺者击毁不朽者，第 225 步神族追猎者打掉这个人族掠夺者编队的剩余模型。最后一轮双方各得 2 分目标点分，人族另得 2 分、神族另得 1 分敌方补给损失分。首次部署前至正式终局，本机从初态文件生成算起约 77 分钟，期间同时运行了独立复算和分支验证。

### 验收结果

| 子项 | 结果 | 证据 |
|---|---|---|
| 同场军表与实战参照 | 通过。两张赛事提交与该首轮两位选手对应，回顾视频可逐回合定位。 | [来源与时间点](../../../content/adversarial-search/poland-r1.json) |
| 标准多单位输入 | 通过。工厂核验两方各 2000 矿、200 气，以及 19 队的模型、升级、卡牌与初态。 | [建局和整局审计](../../../build/poland-r1-acropolis/audit.public.json) |
| 五回合整局及交战 | 通过。正式计分 5 次，共 14 次已结算攻击。 | [正式终局](../../../build/poland-r1-acropolis/match.public.json) |
| 逐步回放 | 通过。独立进程从相同初态重算 240 步、166 个骰点，终态哈希一致。 | [回放核验](../../../build/poland-r1-acropolis/replay.public.json) |
| 比较关键走法 | 通过。部署 3 种、首次交火 2 种、收官 2 种，共独立重放 39 条分支裁判记录。三个节点的正向余项和反推结果均可见。 | [部署](../../../build/poland-r1-acropolis/kit-deployment.public.json) · [交火](../../../build/poland-r1-acropolis/kit-attack.public.json) · [收官](../../../build/poland-r1-acropolis/kit-late.public.json) |
| 实际战桌 | 通过。浏览器验收军表展开、部署与回应切换、射击及伤亡、步进与滑块、终局计分、反推跳转、收官两种先手和胜率。 | [页面](../../../apps/starcraft-tmg-battle-lab/search-replay.html) · [验收记录](../../../build/poland-r1-acropolis/browser.public.json) · [截图](../../../build/poland-r1-acropolis/battle-table.jpg) |
| 从固定开局求解全局最强对抗 | 早期裁判配置的部署和首次交火区间均为 0%–100%。当前使用双方实装装备与卡牌的比赛房已接入全部 88 项开局能力，仍在搜索各落点、队形、骰路和双方回应。 | [当前比赛房逐项登记](http://127.0.0.1:18946/equipped-receipts/roster.json) · [分项验收](deployment-to-outcome.zh-CN.md) |

第 234 步是可以严格回答的局面。第五回合射击结束后，人族可选择自己或神族先行，两种选择在当前规则引擎中都导向神族获胜。以人族独胜和神族独胜为目标分别计算，结果为 0% 和 100%。从这一步反推神族获胜有 12 条前驱，正向会合的见证长 6 步。收官子树覆盖了当时全部合法菜单及概率质量。这个结论的适用范围从第 234 步起。[收官搜索与回放](../../../build/poland-r1-acropolis/kit-late.public.json)

## 比赛来源

首届波兰冠军赛于 2026 年 11 月 14–15 日举行，参赛人数超过 100 人。本次选用第一轮 Mass Von BonkTable 对 Renon。参赛者 BonkTable 发布了分章的赛后解说与战桌照片。[赛事官方报道](https://starcraft-tmg.com/news/tournaments/first-polish-starcraft-tmg-championship) · [第一轮对阵](https://championshub.app/starcraft/events/865c8da9-9462-4918-9d5c-9ddb22b5d6ea/round/22d93c12-327f-4ebb-bed4-a13cb9adfb16) · [整场录像](https://www.youtube.com/watch?v=pqa9jF_6AOw)

| 席位 | 实际参赛军表 | 录像 |
|---|---|---|
| 人族，Mass Von BonkTable | Nova Covert Ops。3 队 Marauder、2 队 Marine、2 队 Medic、Raven 与 Jim Raynor，共 9 队、34 个模型。赛事表还注明两种召唤物。 | [1:56 军表](https://www.youtube.com/watch?v=pqa9jF_6AOw&t=116s) |
| 神族，Renon | Daelaam。Tassadar、Sentry、Immortal、2 队 Stalker、2 队 Adept、3 队 Zealot，共 10 队、23 个模型。 | [6:06 军表](https://www.youtube.com/watch?v=pqa9jF_6AOw&t=366s) |

| 视频章节 | 第一回合 | 第二回合 | 第三回合 | 第四回合 | 第五回合 |
|---|---|---|---|---|---|
| 移动 | [8:41](https://www.youtube.com/watch?v=pqa9jF_6AOw&t=521s) | [14:02](https://www.youtube.com/watch?v=pqa9jF_6AOw&t=842s) | [17:37](https://www.youtube.com/watch?v=pqa9jF_6AOw&t=1057s) | [21:37](https://www.youtube.com/watch?v=pqa9jF_6AOw&t=1297s) | [24:48](https://www.youtube.com/watch?v=pqa9jF_6AOw&t=1488s) |
| 交战 | [12:21](https://www.youtube.com/watch?v=pqa9jF_6AOw&t=741s) | [15:55](https://www.youtube.com/watch?v=pqa9jF_6AOw&t=955s) | [19:24](https://www.youtube.com/watch?v=pqa9jF_6AOw&t=1164s) | [23:32](https://www.youtube.com/watch?v=pqa9jF_6AOw&t=1412s) | [26:25](https://www.youtube.com/watch?v=pqa9jF_6AOw&t=1585s) |

BonkTable 说明首轮用赛事 5 号地图。第一回合他把掠夺者后撤以避开不朽者射程。第二回合 Renon 用塔萨达尔布墙挡坡道。第五回合结束后，BonkTable 确认双方和局，表示想不起确切比分。[地图 8:43](https://www.youtube.com/watch?v=pqa9jF_6AOw&t=523s) · [人族后撤 12:24](https://www.youtube.com/watch?v=pqa9jF_6AOw&t=744s) · [神族布墙 16:12](https://www.youtube.com/watch?v=pqa9jF_6AOw&t=972s) · [结果 27:09](https://www.youtube.com/watch?v=pqa9jF_6AOw&t=1629s)

表上任务与部署卡也可在战桌展开。人族提交 Fire in the Sky、Gather the Resources、Breach、Meeting Engagement。神族提交 Fire in the Sky、Hold Position、Meeting Engagement、Acropolis。首次试跑使用工厂默认的 Gauntlet，核对部署卡后将验收场景改为神族表上同时存在的 Acropolis 和 Hold Position。

## 如何解读结果

两份赛事表由冻结版本的标准建军工厂重新计费。验收场景使用 54 × 36 英寸的 Acropolis 部署和 Hold Position 任务。两张选用卡均见于 Renon 的赛事表。工程工厂按预选场景完成开局，双方赛事选卡淘汰过程及 5 号地图地形尚未重建。录像提供实战章节参照。

当前赛事双表的原比赛房按实际装备、阵营牌和战术牌解析出 88 个不同的开局能力定义。88 项全部登记为可执行，待接入 0 项。渡鸦拥有 Internal Tech Module 和 Seeker Missile。本房使用已裁定新增规则原子 18/18 的 Wave4 v31，军表中没有该版暂缓的 Archon。已有战报和搜索走法都按所属房间的局面与动作凭据估值。[比赛房逐项登记](http://127.0.0.1:18946/equipped-receipts/roster.json) · [Wave4 验收](../wave4/alarak.zh-CN.md)

早期回放配置 `scoped_native_abilities_v31` 的诊断目录按小队列了 197 个条目，其中 152 条带有 `unsupported_explicit` 标记。其含义是旧目录缺少该条目的显式登记。对照原裁判签名，已有 18 条带此标记的条目实际执行成功，包括渡鸦移动和雷诺射击。这个数只用于追溯旧报告。当前双表能力看上面的 88 项逐项结果，某个落点的终局胜率看该落点后已展开的双方行动和骰路。[旧目录与实际执行记录](../../../build/fixed-match-budget/roster-route-evidence.public.json) · [当前固定双表验收](deployment-to-outcome.zh-CN.md)

本次 Hold Position 开局所绑定的 Standard 部署目录可以解析 Acropolis 和 Breach，其中没有与两张表上的 Meeting Engagement 同名的条目。任意军表导入需要按发行版核对每张任务及部署卡，返回具体缺项。录像地图的墙、坡道和通道也会改变塔萨达尔的战术价值。

主线由本地确定性策略在原生合法动作中选子，由裁判执行。部署与移动只搜索部分坐标。策略按每轮每方三步移动、三条射击相关决策记录限制主动选子；同一射击的宣告、伤害结算和防守方伤亡选择可以占用多个记录，所以各方主动射击次数会不同。战桌根据裁判事件把伤亡选择单独显示。每一步的公开回放由裁判确认后的状态生成。胜率以人族单独获胜为 1、和局及神族获胜为 0；人族最大化该值，神族最小化该值。地图上的圆圈虚线表示被选中候选的部署坐标。

未展开的合法行动、坐标及随机结果保留为 [0,1]。展示一个已兑现的投骰结果只说明该条实际延续。两个宽区间之间的胜率变化仍为未知。若一项回应在给定目标下已达到理论最优值，或者完整合法菜单可证明它支配其他回应，页面可标示最强。全局最优与发布版全部规则覆盖仍需独立证明。所有轨迹为工程证据，训练真值标记为 false。

若验收要求报告胜、和、负三个概率，还需先约定双方如何权衡争胜与保和，以及同值策略如何选择。仅求得一方独胜机会为零时，仍可能存在和局。收官另外以神族独胜为目标独立求界。

原有独立搜索内核 `portable-search-kit` 接收本局的席位、合法选项、骰子分布与终局判定。适配器从同一关键局面独立重放每条签名分支后求界。对已经看到的一组有序 D6 结果，只计其原生概率质量，其余骰路与未搜索的合法动作保留未知。主线和分支子树分别核验。

## 如何从胜负反推

正向主线为每一步保存裁判记录。反推从已结算胜负往回找前驱，在原搜索框架内分段和正向记录会合。两段之间用完整局面哈希衔接。这样能从终局一路追到初始部署，验证一条路线确实可达。对于没有找到获胜前驱的一方，开局区间仍保留未知。

另一项反推直接使用 Hold Position 的计分规则。固定第五回合开局比分和当回合实际摧毁补给所得的分数，逐一计算五个目标点由人族、神族或双方都未占领时可能产生的终局。反推给出各方要独胜至少改变哪些点位。将其中一个条件作为目标，生成与原实跑不同的首个部署，再由原生裁判检查双方具体落点与回应。把初始部署延伸成能在对手阻止下达成目标的完整路线，还需继续搜索。战桌上可直接从计分条件跳到该部署。

实算了全部 243 种计分归属。只改一个点，人族从神族手中接管 2 号或 4 号均会得到 10∶8。仅拿下无主的 5 号点会得到 9∶9，只让神族失去 2 号或 4 号的控制会得到 8∶8。这些分数以本局第五回合的补给损失为条件。初始部署时选手无法预知这些损失，复盘生成的动作属于待检验候选，不能把该场未来信息放入部署样本的输入。[反推记录与条件](../../../build/poland-r1-acropolis/match-regression.public.json)

针对 2 号点反推后，搜索器向裁判提交了雷诺从另一侧进场的部署（42, 4.7 英寸）。原实跑首个部署为（10.8, 31.3）。对新落点也试了三种不朽者回应，其中包括从对面（42, 31.3）进场。双方落点都获裁判接受。这个新分支的整场独胜机会仍为 0%–100%。[同根部署与回应](../../../build/poland-r1-acropolis/deployment-analysis.public.json)

## 本地复验

在本外接盘工作树使用 Node 24，依次执行以下脚本。验收场景的签名记录留在 `build/poland-r1-acropolis/`，后续操作从最近一个完整写入的局面继续。早期 Gauntlet 试跑单独保存在 `build/poland-r1/`。

```sh
node scripts/adversarial-search/poland-setup.mjs
node scripts/adversarial-search/poland-play.mjs
node scripts/adversarial-search/poland-replay.mjs
node scripts/adversarial-search/poland-match-regression.mjs
node scripts/adversarial-search/poland-branches.mjs deployment
node scripts/adversarial-search/poland-branches.mjs attack
node scripts/adversarial-search/poland-branches.mjs late
node scripts/adversarial-search/poland-search.mjs deployment
node scripts/adversarial-search/poland-search.mjs attack
node scripts/adversarial-search/poland-search.mjs late
node scripts/adversarial-search/poland-audit.mjs
node scripts/adversarial-search/poland-export.mjs
```

战桌和相邻的 CSS、JavaScript、公开回放数据均可通过文件直接打开。验证签名所用的离线工程凭证与完整裁判日志只供本地复验。公开文件包含双方公开军表、落子、投骰及局面数据。
