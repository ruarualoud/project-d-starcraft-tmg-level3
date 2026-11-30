# Wave4 Firebat 喷火模板尺寸复核

截至 2026-11-30，Archon 的商品说明列出 Flame Template，毫米数值标在底座一栏。官方下载页仍只列 Wave1–3 的 P2P 卡纸。按官方商品图量测，工程占位取**长 190 mm、最宽 60 mm**，以长 170–210 mm、最宽 50–70 mm 做边界敏感性检查。正式尺寸和覆盖轮廓继续待核。Firebat 模型的 Ø40 mm 底座与 Fire Wall 的 40 × 100 mm 底座有独立来源。[官方 Firebat 商品页](https://starcraft-tmg.com/shop/pre-orders/starcraft-firebat-terran-expansion-set) · [Archon 商品规格](https://b2b.archon-studio.com/en/starcraft-firebat/3-54-1618) · [官方下载](https://starcraft-tmg.com/downloads) · [冻结底座证明](../../../content/source-releases/wave4-20261127/firebat-product-20261128/unit-base-source.json)

## 商品图量测

冻结的官方商品图 #3 为 732 × 732 px。图右下是独立的半透明泪滴形组件，右上有带长底座的火墙。下沿和中右侧两个 Firebat 圆底座可用于标尺。图 #4 提供火墙和 Firebat 底座的辨认参照。[商品图 #3](../../../content/source-releases/wave4-20261127/firebat-product-20261128/official-product-3.png) · [商品图 #4](../../../content/source-releases/wave4-20261127/firebat-product-20261128/official-product-4.png)

1. 取靠近 FT 的 `Barracks (Reactor)` 战术卡外缘拟合四条直线，交点约为 `(342,525)`、`(464,541)`、`(442,683)`、`(299,659)`。坐标原点为原图左上。用单应变换把四角映射到单位矩形，再分别从圆底座的横纵直径恢复两轴尺度。
2. 拟合左下底座在原图 `y=613–657` 的外缘弧，以及中右底座在 `y=490–531` 的外缘弧。两枚 Ø40 mm 底座各自校准后，FT 的长宽约为 **189 × 58 mm** 和 **184 × 60 mm**。圆弧遮挡较多的远端底座和与卡片相叠的底座未纳入这个估计。
3. FT 掩模取右下橙色组件。用 `415 ≤ y ≤ 672`、`max(496, 620 − 0.8 × (y − 420)) ≤ x ≤ 654` 限定区域，再以 `R − G > 22`、`G − B > 17`、`B < 204` 取色。将像素与轴向两端参考点 `(638,420)`、`(568,658)` 一起矫正，分别求轴向和垂直方向的最大跨度。
4. 同一图改用社区所报的战术卡 63.5 × 88–88.9 mm 标定，得到约 **198–200 × 60 mm**。这是同图的尺度交叉检查。商品图可能经过合成，喷火组件有立体起伏，圆弧和色彩边缘也受遮挡影响。工程范围留出了比像素拟合误差更大的余量，毫米结果只表示量级。[玩家的尺寸讨论](https://www.reddit.com/r/StarCraftTMG/comments/1sli6s3/looking_for_pictures_of_tokens_beside_a_ruler/) · [BGG 卡尺寸记录](https://boardgamegeek.com/cardset/117051/archon-studio-english-edition-2026)

## 交叉来源

| 来源 | 核对结果 |
| --- | --- |
| 现行规则书与截图 | §8.7.6 和印刷页 65 展示细端贴攻击模型底座、宽端覆盖目标。冻结 PDF 的物理第 67 页含俯视插图。社区辨认为用红色 Marauder 演示，Marauder 的成品底座是 Ø50 mm，Zergling 是 Ø32 mm。插图能复核方向与轮廓，图中底座身份和示意缩放不足以独立确认 Wave4 实件长度。[官方规则书](https://starcraft-tmg.com/files/downloads/StarCraft-TMG_EN.pdf#page=67) · [页 65 模型辨识](https://www.reddit.com/r/StarCraftTMG/comments/1wq053j/firebat_or_marauder/) · [官方 Marauder 装配说明](https://starcraft-tmg.com/files/downloads/StarCraft-Terran-Marauder_EN.pdf) · [官方 Zergling 卡纸](https://starcraft-tmg.com/files/downloads/StarCraft-Zerg-P2P-Card-Sheets-A4_EN.pdf) |
| 早期规则书 | 2026-02-28 Beta v0.1 的公开镜像已描述 FT 细端贴底座、依模板覆盖判定。该节没有长度或宽度数值。[Beta v0.1 公开镜像](https://www.scribd.com/document/1034642233/StarCraft-TMG-Rules-28-02-26) |
| 新闻与下载 | Archon 的 Wave4 新闻确认 Firebat 扩展与发货计划，未标 FT 尺寸。核对当日下载页，没有 Firebat 装配单、Wave4 P2P 或等比例 FT。同期媒体将火墙和喷火模板描述为两个组件，未提供实物尺照。[Archon Wave4 新闻](https://archon-studio.com/blog/starcraft-tmg/starcraft-tabletop-miniatures-game-wave-4-pre-orders-now-open) · [官方资源下载](https://starcraft-tmg.com/downloads) · [同期媒体](https://sc-tabletop-news.de/2026/11/19/starcraft-tmg-welle-4-startet-nur-mit-box-und-firebats/) |
| 社区与 Discord 公开转帖 | 社区 Firebat 规则贴和署名来自 Archon Discord 的公开卡照讨论提供了规则及底座线索。可公开查看的条目未给 FT 尺寸或实物尺照。Discord 的核对限于公开索引及转帖。[Firebat 规则讨论](https://www.reddit.com/r/StarCraftTMG/comments/1xwv6am/do_we_have_all_the_rules_for_firebats_yet/) · [Discord 卡照公开转帖](https://www.reddit.com/r/StarCraftTMG/comments/1xx27yt/wave_4_cards_spoilers/) |
| 视频 | 核对了 Archon 11 月 AMA 的公开链接及报道，以及 Photon Tactics 的 Firebat 章节与来源说明。两个 Photon 章节使用商品摄影或 Discord 卡照。浏览器中 Firebat 价格视频只加载出封面，未取得可独立量测的实物视频帧。[Archon AMA](https://www.youtube.com/watch?v=ufj0nX1qV6c) · [AMA 报道](https://www.dailyquest.it/starcraft-2/starcraft-tabletop-miniatures-game-ama/) · [商品图章节 03:35](https://www.youtube.com/watch?v=1bS9RQaASZE&t=215s) · [Discord 卡照章节 00:33](https://www.youtube.com/watch?v=HNIaQOtxyC4&t=33s) |
| Infinity 与旧版 Warhammer | Infinity 官方 N5 标注小泪滴长 212 mm、大泪滴长 260 mm。合作配件商标注的长宽分别为 213 × 61 mm、260 × 106 mm。旧版《Warhammer 40,000》第 7 版规则描述约 8 英寸长的泪滴火焰模板。两者用于比较轮廓和尺寸量级，工程估算取自 StarCraft 商品图。[Corvus Belli 官方 N5](https://downloads.corvusbelli.com/infinity/rules/infinity-rules-n5-en-v5.1.1.pdf) · [Infinity 合作配件](https://www.customeeple.com/product/infinity-3d-tear-drop-template/) · [Warhammer 40,000 第 7 版规则书镜像](https://rpg.loremaster.dk/files/warhammer/7thed_rules.pdf) |

正式核定需要等比例官方图纸，或一张在同一平面放置量尺并完整显示实件俯视轮廓的照片。190 × 60 mm 估算用于显式开启的工程覆盖预览及远近战签名结算。[工程预览](evidence/firebat-flamer-coverage.public.json) · [远程签名结算](evidence/firebat-flamer-attack.public.json) · [近战签名结算](evidence/firebat-flamer-melee.public.json)
