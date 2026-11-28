# Reaver 圆底座与 Large 移动

Wave4 候选军表已能按 Reaver 的冻结记录构造单模型棋子。官方预售公告把 150 mm 指定给 Reaver，官方模型图标有直径符号。几何 2.4 保存发布者来源、记录哈希及 150 mm 圆形底座。候选军表的 Supply 和底座投影沿用这条来源，原生战桌使用直径 5.906 英寸。[官方公告](https://starcraft-tmg.com/news/development/starcraft-tabletop-miniatures-game-wave-4-pre-orders-now-open) · [官方标注图](https://starcraft-tmg.com/files/scaled-thumbs/news/double-the-action-with-the-new-starcraft-tabletop-miniatures-game-2-player-starter-set/10%20w4%20-%20content%20-%2016x9.png.jpg/1920_1080.webp?ts=1795704275)

`unit:reaver/large-any-phase@1` 复用现有 Large 地形与移动规则，本批新增完整原子 0，累计 7/18。几何由 `createOfficialReviewedReaverModelGeometryV1` 绑定，军表通过 `createOfficialReleaseRosterStateV2` 产生模型和 Large 来源，`inspectOfficialLargeMovementSourceV1` 与原生空间行动运行时校验后才结算。Root 3.251 将该来源接入完整回合的原生生命周期。

在合法候选军表构造的签名房间中，整块底座越界的移动提议被拒绝。合法的 6 英寸 Move 从 x=8 移到 x=14，按来源移除了实际穿越的 Size 1 地形。该房通过 19 个签名动作推进至第二轮 Movement，完成计分和只读冷回放。Terran Charge 的三个旧房共 21 个原动作也通过兼容冷读。[Reaver 原生证据](evidence/reaver-foundation.public.json) · [旧房证据](evidence/terran-charge-legacy-cold.public.json)

Reaver 局部候选为 103 条，主 Builder 为 102/119。三种 Scarab 的底座尺寸仍待对应来源，召唤、子单位后继、Reaver 全能力准入和 500／2000 分 Web 双席仍在接续。39 条来源阻断保持隔离，炮塔 80 mm 仍按工程估算处理。[更新总清单](../../../coordination/wave4/implementation-plan.json)
