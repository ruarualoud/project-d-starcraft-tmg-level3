# Wave4 Reaver Shuttle

`unit:reaver/shuttle-movement-phase@1` 使用购入该升级的 Reaver。移动阶段可以从预备队放置阵营标记，与所有敌方模型底座的距离必须超过 10 英寸。标记和施放单位 ID 写入同一来源绑定，整局限次按该实例记录。

轮末由共享选择队列给施放方部署或放弃。Shuttle 的部署菜单只列出仍在预备队的原 Reaver。落点复用 Wave3 已有的阵营标记点接触判定，以 Reaver 官方 Ø150 mm 底座边界接触标记点。标准部署程序检查完整模型底座、敌方部署区和 Supply。正式规则书把阵营标记用作位置指示。[官方核心规则，第 53 页](https://starcraft-tmg.com/files/downloads/StarCraft-TMG_EN.pdf)

新增原子 1 个，`rule-atom:wave4/round-end-reserve-deploy@1`。`createOfficialBattlefieldAssetFamilySourceBundleV2` 核对冻结来源并编译原单位的部署资格，`prepareOfficialReserveBeaconPlacementV1` 验收落点，`createOfficialEngineeringScopedRoundRuntimeV1` 绑定原生轮末队列及恢复。

两房各完成一整轮、20 个签名动作，并独立只读恢复。正常分支实际部署 Reaver 且接触误差为 0。放弃分支保留 Reaver 在预备队，标记随清理移除，两房下一轮都拒绝再用。另一支可用预备队与模拟原来源丢失都无法进入 Shuttle 的部署菜单。[部署回执](evidence/reaver-shuttle.public.json) · [放弃回执](evidence/reaver-shuttle-decline.public.json)

## v14 人人房配置

`--reaver-abilities` 按实际军表绑定 Reaver。Shuttle 由战场资产适配器和共享轮末队列处理，Microfactory 由单位生命周期适配器授予基础 Scarab 的本轮再用，Siege Triangulation 由原生位移适配器移动该 Reaver 的子单位。Crawl Over 进入近战武器来源束，三种 Scarab 的 Nimble 进入各自的特征来源束。新增完整原子 0。

Microfactory 和 Hostile Incubation 使用单位生命周期 2.27.0 的共同来源束。已逐字段比对 v13 签名房的 2.26.0 来源束，四条旧路由和生成单位表均一致。组合编译要求基础 Scarab 来源，并拒绝额外未绑定定义。Reaver Ø150 mm 沿用已核定来源，Scarab Ø50 mm 与炮塔 Ø80 mm 用于工程房。[来源组合回执](evidence/pvp-reaver-lifecycle-composition.public.json)

桌面和 390 px 手机双席实际导表并创建两个房间，500／2000 分分别绑定 45／76 条定义。2000 分 Nerazim 军表为 Reaver 购入 Shuttle 和两种 Scarab 变体，已有签名开局。500 分房完成六签，两席恢复及开局重放通过。Shuttle 轮末实战从原 2000 分房继续。[双规模建房回执](evidence/pvp-reaver-lobby-assembly.public.json) · [500 分开局回执](evidence/pvp-engineering-web-reaver-skirmish.public.json)

原 2000 分房第 6 签实际设置 Ø80 mm 工程炮塔。磁盘恢复后按原第 6 签重新入席，沿用同一炮塔坐标、能力锁和状态哈希。桌面与手机双席核对开局重放，两规模继续整局。[2000 分开局回执](evidence/pvp-engineering-web-reaver-standard.public.json)

另以 Reaver、Zealot 和 Sentry 组成合法的 500 分军表。Templar Archives 提供 Sentry 所需的 Support 位。500／2000 分两套 Reaver 军表各通过五签原生开局和独立只读冷重放，均实签部署 Reaver 并绑定七条定义。[两规模原生回执](evidence/pvp-engineering-reaver-openings.public.json)

2000 分 Builder 导出并回读带 v14 标记的军表，并拒绝不同配置的导入。将服务默认切换为 v13 后，另一席加入时仍沿用 v14，重启后双席恢复相同战桌哈希。三项已购升级、七条定义与 Shuttle 轮末执行器均保留。[发布选择回执](evidence/pvp-reaver-release-selection-web.public.json)

2000 分原房第 8 签设置 Shuttle 标记。第 25 签由同一席在 Web 表单选择自己的预备队 Reaver 模型、填写落点、预览并确认落位。Native 将落点规范化为 `outcome: placed`，底座与标记点接触误差 0。房间已进入第二轮。回执以原房签名复核，表单提交只在 1500 px 桌面验收。[原房落点回执](evidence/pvp-engineering-web-reaver-shuttle-landing.public.json)

500 分原房在第五轮第 156 签以 0–0 结束。Particle Disruptors 的实际攻击于第 82 签移除两名 Firebat。独立 Web 服务由桌面和手机分别恢复席位，终态哈希、计分和攻击记录逐字段一致，新增签名 0。[整局回执](evidence/pvp-engineering-web-reaver-match-skirmish.public.json) · [独立冷重放](evidence/pvp-engineering-web-reaver-terminal-replay-skirmish.public.json)
