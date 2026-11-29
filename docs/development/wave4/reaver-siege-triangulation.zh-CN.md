# W4-02 Siege Triangulation 与子单位移动

`unit:reaver/siege-triangulation-assault-phase@1` 在突击阶段由 Reaver 支付 1 PE，移动此 Reaver 创建且仍在场的 Scarab，最远 5 英寸。原生域保留付费的父单位，模型选择、路径、底座和最终站位指向对应的子单位。`createOfficialRelocationFamilySourceBundleV2` 核对具名来源，`createOfficialRelocationFamilyAdapterV1` 复用扫掠路径和完整底座验证并保留父激活。其他 Reaver 的 Scarab 不出现在该域中。

三变体各完成一轮，累计 76 个签名动作。每房拒绝 5.002 英寸路径，实际执行 5 英寸，保持子单位阶段标记并回到 Reaver。子单位随后通过原有联动激活执行正常 Run，回合末 Timed Life 移除一次。三个签名房均以只读方式恢复。[原生回执](evidence/reaver-siege-triangulation.public.json)

基础和 Solarite 两个工程房从已签名的突击阶段继续，通过 390 px 手机席和 1500 px 桌面席提交实际路径和底座坐标。各确认一次，完成双席重新进房并验证 Reaver 仍持有原激活。独立冷验涵盖三原生、两 Web 以及旧 Reaver 和 Terran 房，共 131 个原动作。[Web 回执](evidence/reaver-siege-triangulation-web.public.json) · [冷验回执](evidence/reaver-siege-triangulation-cold.public.json)

这补齐了 `summoned-child-action-continuation` 的第四个具名消费者，前三个为基础、Solarite 和 Phasing 的召唤后立即 Move。累计已验原子 10/18。Scarab Ø50 mm 仍用于工程房，39 条来源隔离。

v21 满额原房第 68 签的组合回归中，通用位移完成器曾把 Siege Triangulation 的额外 Move 送入 PLACE 反应，导致合法移动被拒绝。完成器现按已验证的位移计划分派。Solarite Scarab 完成移动，激活仍由 Reaver 持有。原生回归使用原房状态并核对房间描述符。另以旧 Stalker Blink 的三份签名冷重放，确认 PLACE 后的 Veil of Shadows 治疗仍结算至原哈希。[额外 Move 与 PLACE 对照](evidence/reaver-extra-move-place-boundary.public.json)

工程服务续接原房第 68 签。玩家一通过 Web 明确确认第 69 签，Solarite Scarab 完成额外 Move。第 70 签由同一席结束 Reaver 激活。两步状态哈希逐签相接，第 69 签未开启 PLACE 反应。第 68 签前缀独立只读重放后，原生再次实例化和求值，移动事件与第 69 签 Web 回执逐字段一致。[原房签名回执](evidence/reaver-extra-move-place-boundary.public.json)

v22 满额房在旧工程服务上于第 77 签遇到同一 PLACE 拒绝。当前规则用原房第 77 签复验，Solarite Scarab 实际通过额外 Move 求值，保留 Reaver 激活，也保留房间描述符。该检查为原生只读验收。可用 `node scripts/verify-wave4-extra-move-place-boundary.mjs --v22-standard` 复核。[v22 原房第 77 签回执](evidence/reaver-extra-move-place-boundary.public.json)

同一 v22 原房由玩家一续签第 78／79 签。Web 先明确确认 Solarite Scarab 的额外 Move，再结束 Reaver 激活。两步从原第 77 签核对连续哈希，第 78 签没有开启 PLACE 反应。[v22 Web 续签](evidence/reaver-extra-move-place-boundary.public.json)
