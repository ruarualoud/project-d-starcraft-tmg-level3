# Wave4 玩家房的感染机械与 Alarak 裁定

v30 的建军候选为 117/119 条记录。原始差分按卡记录和能力 ID 保存。原先的 39 个来源阻断 ID 中，玩家裁定解除了 24 个。余下 15 个都属于 Archon，该卡暂缓。计数单位是能力定义，一张卡可对应多个定义。[逐 ID 来源清单](evidence/pvp-data-candidate-player-rulings.public.json)

| 记录 | 解除的来源阻断 | 玩家房用途 |
| --- | ---: | --- |
| Infested Goliath | 10 | 原生虫族单位。沿用 Goliath 的武器、升级、属性与费用数值，印刷 CP 按等量 BM 支付。 |
| Infested Siege Tank | 13 | 原生虫族单位。沿用 Siege Tank 的模式、武器、升级和圆形盖板结算，印刷 CP 按等量 BM 支付。 |
| Alarak | 1 | Bane Blades 的印刷阶段 `Cobmbat Phase` 按 `Combat Phase` 编译。原文、来源哈希、定义 ID 均可回查。 |

两张感染卡逐字段比较武器、能力文本、激活条件、价格和属性。工程几何引用对应人族模型，歌利亚用 Ø80 mm（Terran P2P 第 7 页），坦克用 Ø150 mm（Terran Wave 2 第 1 页）。两个底座以原型引用标记入房。普通人族卡使用 CP，原生虫族卡可由 Zerg Swarm 直接选购。此次新增规则原子为 0。[逐 ID 消费者与签名支付](evidence/player-source-rulings.public.json)

定点签名中，Target Lock 和 Mode Transformation 各实付 1 BM 并耗竭所选资源卡。感染坦克进入 Siege Mode 后以 0 BM 使用 Smart Shells，Shock Cannon 主批覆盖 6 个 Marine 模型，掷 10 颗命中骰，固定 Surge 为 6。Web 两档建军均通过主、客两席读取各自清单的核对，2000 分两席提交军表并进入包含两种感染机械的同一原生房。[Web 房间回执](evidence/player-source-rulings-web.public.json)

v30 时 Alarak 整卡待接入，v31 已完成底座和规则接线。[v31 定点验收](alarak.zh-CN.md)

v30 的两个待实现原子为友军承伤支付（Sacrifice、Wrath of the Highlord、Destruction Wave、Empower Me）和受伤时献祭（Sacrifice），上桌还需绑定 Alarak 的模型底座。按 v30 当时已解决来源问题的记录统计，所需新增原子已实现 16/18。历史 v29 的 16/16 只统计当时可用的记录。[原子与能力对应](evidence/atom-admission-scope.public.json)
