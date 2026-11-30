# W4-02 Scarab 回合末移除与 Reaver 再召唤

三种 Scarab 的 Timed Life 复用轮末移除合同。三个工程签名房分别完成 21、22、21 个动作，均实际召唤、执行或放弃立即移动、结算计分、移除子单位、刷新并进入第二轮移动阶段。移除只结算一次，释放父单位容量，不计对手击杀或阵营 Supply 损失。[三房原生回执](evidence/scarab-timed-life.public.json)

Web 从三条已签名的轮末状态分别建工程房，在 390 px 手机和 1500 px 桌面双席核对行动归属、只读 Preview、显式确认及重新进房。三个房各确认 4 次，完成实际移除、轮末刷新、先手结算和第二轮开始。独立冷验涵盖三原生、三 Web 和两个旧房，共 129 个原动作。[Web 回执](evidence/scarab-timed-life-web.public.json) · [独立冷验](evidence/scarab-timed-life-cold.public.json)

| 逐 ID 定义 | 类型 | 实际消费者 |
|---|---|---|
| `unit:scarab/timed-life-any-phase@1` | 复用原子 | `createOfficialHoloRoundEndSourceV1` 精确接收源定义，`createOfficialHoloRoundEndRuntimeV1` 提供受控移除，`createOfficialEngineeringScopedRoundRuntimeV1` 的原生 Match 队列执行 |
| `unit:solarite_scarab/timed-life-any-phase@1` | 复用原子 | 同一轮末队列，绑定 Solarite 模型和来源 |
| `unit:phasing_scarab/timed-life-any-phase@1` | 复用原子 | 同一轮末队列，绑定 Phasing 模型和来源 |
| `unit:reaver/microfactory-movement-phase@1` | 新增 `round-once-game-override` | `isOfficialReaverMicrofactorySourceV1` 校验原件，`createOfficialUnitLifecycleFamilyAdapterV1` 结算付费并保存使用，`hasOfficialRoundOnceGameOverrideV1` 在原生菜单和实例化按轮、按父单位及基础 Scarab 定义核对再用 |

Microfactory 在第二轮从合法选项实际支付 2 PE，恢复这位 Reaver 的基础 Scarab。第二次召唤使用新模型 ID 和新的触发哈希，第一次使用记录、同名能力每轮限制和父单位容量仍参与判断。两个付费变体和其他 Reaver 不继承授权。原房在 23 个签名动作处恢复，最终累积 25 个。独立冷验覆盖 Microfactory、旧 Reaver Large 和旧 Terran IMPACT，三房合计 78 个原动作。[官方说明](https://starcraft-tmg.com/news/rules/double-the-action-with-the-new-starcraft-tabletop-miniatures-game-2-player-starter-set) · [Microfactory 原生回执](evidence/reaver-microfactory.public.json) · [独立冷验](evidence/reaver-microfactory-cold.public.json)

Reaver 的 Indomitable 已通过实际跨交战射击，Crawl Over 已通过原生近战命中、护甲和闪避后继。两者复用已有执行链，在同一房完成计分及下一轮，累积 27 个签名动作并通过只读冷恢复。[Reaver 攻击回执](evidence/reaver-combat.public.json)

本批新增完整原子 1 个，累计 9/18。Siege Triangulation、Shuttle、近战触发及其他 Wave4 单位仍待接线。Scarab Ø50 mm 和炮塔 Ø80 mm 仅用于工程房。39 条来源隔离，主 Builder 102/119，整版建军、建房与 500／2000 分双席仍待验收。模型调用为 0，既有暂停项继续暂停。
