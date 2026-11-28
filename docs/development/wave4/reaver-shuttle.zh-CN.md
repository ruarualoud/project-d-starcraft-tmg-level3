# Wave4 Reaver Shuttle

`unit:reaver/shuttle-movement-phase@1` 使用购入该升级的 Reaver。移动阶段可以从预备队放置阵营标记，与所有敌方模型底座的距离必须超过 10 英寸。标记和施放单位 ID 写入同一来源绑定，整局限次按该实例记录。

轮末由共享选择队列给施放方部署或放弃。Shuttle 的部署菜单只列出仍在预备队的原 Reaver。落点复用 Wave3 已有的阵营标记点接触判定，以 Reaver 官方 Ø150 mm 底座边界接触标记点。标准部署程序检查完整模型底座、敌方部署区和 Supply。正式规则书把阵营标记用作位置指示。[官方核心规则，第 53 页](https://starcraft-tmg.com/files/downloads/StarCraft-TMG_EN.pdf)

新增原子 1 个，`rule-atom:wave4/round-end-reserve-deploy@1`。`createOfficialBattlefieldAssetFamilySourceBundleV2` 核对冻结来源并编译原单位的部署资格，`prepareOfficialReserveBeaconPlacementV1` 验收落点，`createOfficialEngineeringScopedRoundRuntimeV1` 绑定原生轮末队列及恢复。

两房各完成一整轮、20 个签名动作，并独立只读恢复。正常分支实际部署 Reaver 且接触误差为 0。放弃分支保留 Reaver 在预备队，标记随清理移除，两房下一轮都拒绝再用。另一支可用预备队与模拟原来源丢失都无法进入 Shuttle 的部署菜单。[部署回执](evidence/reaver-shuttle.public.json) · [放弃回执](evidence/reaver-shuttle-decline.public.json)
