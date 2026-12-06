# 两局第一回合动作检查

检查对象为 restart-20261110-daelaam-r1-v4 与 restart-20261110-daybreak-r1-v4。只读检查第一回合动作、已保存查询、模型公开决策说明、原生事件、检查点及截图，没有续开第二回合，没有真实模型调用。

结论：本轮未发现新的明确工程 High。已有磁盘/Provider 失败记录仍保留，实际后继已正常完成。第一回合没有战斗，因此不能据此宣称射击、近战和伤亡链已经在两局中全量验收。两局继续保留第二回合初始化停点；主线回到 S249 的 F2 独立评价。

## 达拉姆局

R1 r1–62，62个动作；随后初始化到 R2 Movement r65。分数0:0，没有射击、近战或死亡。

| 阶段 | Terran | Daelaam |
|---|---|---|
| 移动／进场 | Marauder、Goliath、Marine 2、Marine 1、Medic 1 共5队进场；使用Terran Tenacity、Go! Go! Go! | Artanis、Adept 6、Zealot 5、Zealot 4 共4队；Warp In、Zealous Charge、Psionic Transfer，以及两次Leg Enhancements |
| 突击 | 5队各Run一次 | 4队各Run一次；使用Weapons of the Firstborn |
| 战斗／回合末 | 没有射击或近战，正常Pass、结算与清理 | Adept使用Quick Strikes；r60实际执行Shade回合末重摆，未跳过所属席位机会 |

两边上场9队均执行了Run，不能解释成“第一回合完全未动”。人族在r28主动放弃后续零Supply Medic进场，是模型选择；虫族不在本局。

公开Plan在r29作过一次变更，试图优先推进南侧任务点。Plan仍残留“本回合稍后Movement继续增援”的旧阶段表述，实际合法动作没有因此越过阶段。记为策略／记忆一致性复盘项，不用新增文字审核阻断当前开发。

## Daybreak局

R1 r1–48，48个动作；随后初始化到 R2 Movement r51。分数0:0，没有射击、近战或死亡。

| 阶段 | Terran | Kerrigan's Swarm |
|---|---|---|
| 移动／进场 | Marauder、Marine 1、Marine 2、Medic 1 共4队进场；Go! Go! Go! | Kerrigan与18模型Swarmling进场；Ventral Sacs指示物、Omega Worm、Creep Tumor均实际落地 |
| 突击 | 4队各Run一次 | Kerrigan与Swarmling各Run一次；Kerrigan使用Leaping Strike重摆 |
| 战斗／回合末 | 没有攻击，正常Pass与结算 | Swarmling使用Feral Rage；Ventral Sacs的回合末进场机会确实派发，模型在无搜索结果后明确放弃 |

### 增援为什么少

r17虫族、r20人族在余下进场队形未被搜索到后选择Pass。共有12条有限搜索unknown，原因均为 RULES_QUERY_NO_LEGAL_FORMATION_OPTION，没有未知规则类型或计算异常。

原查询明确写 noLegalPositionProven=false：这是未找到可执行队形，不是“全图不可能进场”。搜索不是只试模型给的一个锚点：进场生成器也采样整条边和阻挡物边界。失败记录包含真实地形阻挡与己方模型碰撞。

额外在r16保存状态上调用同一个Native领队进场预检：Queen从底边x=2至52寸、每寸一点、终点y=2寸，共51条直线，41条被地形阻挡、10条被已进场己方底盘挡住；没有写房间或执行动作。这个有限复核支持“入口拥堵”，不构成全域不可达证明。当前没有找到可以证明求解器误拒的合法反例；更好的进场次序、释放入口和绕行策略留给后续复盘／搜索改善。

### Swarmling的Supply没有取错

本局冻结资料为 officialUnitsVersion 71。Swarmling自己的卡面编制只有18模型的small编制、Supply 1，7–18模型时为1，1–6模型时为0；不是套用Raptor的大编制。18模型Raptor在同一局实际为large／Supply 2。此处没有下载新资料或改数据。

## 工程与策略边界

- 两局第一回合全部110动作 replayMatchesCurrent=true；没有截图警告。
- 62条达拉姆查询均为exact或明确advisory；Daybreak另有上述12条有限搜索unknown和3条明确Host延期执行，不能把这些状态统称为规则计算失败。
- 两局实际Score事件均为0:0，第一回合未错误发放站点分；回合末能力、清理与第二回合初始化均发生。
- 旧ENOSPC／SQLite错误、上游HTTP500已恢复到后继，不能用仍在目录里的旧failure.json判断当前又停了。
- 没交战、拥堵、增援取舍、Plan残留旧目标均值得复盘；现有记录没有证明其由新的确定性工程错误造成。没有把次优策略强行改成工程偏好。

完整统计与只读几何结果：
[检查数据](../build/systematic-repair-20261110/round1-restarts/round1-audit/result.json)。

第一回合末截图：

![达拉姆第一回合末](../build/ticket-23-slice-248-standard-2000-aa-live-v1/restart-20261110-daelaam-r1-v4/screenshots/0381-r062-player1-resolve_current_product_next_round_initiative-complete-board-applied.png)

![Daybreak第一回合末](../build/ticket-23-slice-248-standard-2000-aa-live-v1/restart-20261110-daybreak-r1-v4/screenshots/0297-r048-player2-resolve_current_product_next_round_initiative-complete-board-applied.png)

Ticket 23仍33/36，剩余Slice 248对局、249复盘、250汇总验收；本次不是这三个Slice的完成声明。
