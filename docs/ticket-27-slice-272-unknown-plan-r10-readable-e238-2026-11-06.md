# 未知对手军表：Plan r10 同步修订（公开可读版）

本稿是既有 r9 的真实模型修订，不是从空白新生成；军表未改变。尚未执行终审或对局，不宣称策略变强。

## 本轮修正

| 项目 | 旧 r9 | 新 r10 |
|---|---|---|
| 矿预算 | 部署段仍写后续补410矿 | 明确2000/2000已花，局内不购买新单位 |
| 部队事实 | 损失段仍写两Marine、9 Supply | 四Marine、11 Supply，与当前Native汇总一致 |
| 激活安排 | 新增两Marine未列入 | 按实际ID列入九单位行动顺序 |
| 失效后处理 | 混入购买与改升级 | 局内调整现有单位行动；改表属于下一军表 |

## 军表与资源

Terran Armed Forces步兵核心：共9单位——Marine小×4（marine_1/2/3各加Rocket Launcher，marine_2另加Combat Shield，player1-branch-1a15f2f25a04无升级）、Marauder大（Kinetic Foam+Laser Targeting Systems+Veteran of Tarsonis）、Medic小×3（均Advanced Medic Facilities+Stabilizer Medpacks）、Goliath小（Haywire Missiles），配Barracks(Tech Lab)、Academy、Barracks(Proxy)。以Hold Position标记控制为获胜路线，第2轮起争夺中立/己方标记（1VP）并机会性夺取对方标记（2VP），避免被领先10+终结。资源分配：矿2000/2000已花（未花0，余量按lost处理）；气120/200，余80气按lost处理，非强制耗尽。选择保留上述三卡与9单位步兵群：Barracks(Tech Lab)提供Core+1/Elite+1，Academy提供Support+2，Barracks(Proxy)提供Core+2，已覆盖当前单位槽位需求。机会成本：已读Dropship规则（40气，Core+1/Support+1，Strap in!与Ready For Dust-off需距敌>10"的合法放置点），其远端投送价值依赖分散投送与地图几何，而当前集中守点路线不依赖分散投送，故不以40气替换现有卡；Armory/Factory仅增Elite容量，当前仅1个Goliath，边际较低。

## 获胜路线

Hold Position：第2轮起每控制一个中立或己方亲和标记得1VP，控制对方亲和标记得2VP；领先10+立即结束。逐轮前提：第2轮末2VP=控制己方亲和标记1、3（Marine×2与Marauder前推，Medic居中支援）；第3轮末5VP=在1、3基础上增加中立标记5（Goliath与marine_3加入）；第4轮末8VP=机会性夺取对方亲和标记2或4（Marauder+Goliath压制）；第5轮末11VP=维持1、3、5并争取第二个对方标记。条件：对手近战突入时以紧凑队形、Marine射程先手与Medic治疗维持；若第3轮末累计VP落后≥4则转保守守点。以上为作者意图与前提，非已实现VP。

后备路线：触发点：第3轮末累计VP落后≥4，或标记控制受阻。改为保守守点：Marine×2+Medic守己方亲和标记1、3，Goliath+Marauder守中立标记5，marine_3与marine_4作机动补位，确保每轮至少2VP，并以击杀敌方Supply补充VP，避免被领先10+终结。

## 部署与行动

以步兵群集中部署于己方部署区中线：marine_1、marine_2、marine_3 与 player1-branch-1a15f2f25a04 形成射程覆盖，marauder_1（large）前推压制，player1-branch-a778b39cffc2（Goliath）作为反重甲支点，medic_1、player1-branch-9a9a5c9c2009、player1-branch-9a9a5c9c2009-2 居中支援。第1轮向中线推进，第2轮起争夺中立标记5与己方亲和标记1、3，保持队形避免被分割。

与 scoreRoute 逐轮分配同步：第2轮先占己方亲和标记1、3（marine_1、marine_2 与 marauder_1 前推，medic_1 居中）；第3轮加入中立标记5（player1-branch-a778b39cffc2 与 marine_3）；第4轮起机会性争夺对方亲和标记2或4；若第3轮末累计VP落后≥4则转保守守点，marine_1、marine_2 与 medic_1 守1、3，player1-branch-a778b39cffc2 与 marauder_1 守5，marine_3 与 player1-branch-1a15f2f25a04 机动补位。

行动顺序：1. marine_1 → 2. marine_2 → 3. marine_3 → 4. player1-branch-1a15f2f25a04 → 5. marauder_1 → 6. player1-branch-a778b39cffc2 → 7. medic_1 → 8. player1-branch-9a9a5c9c2009 → 9. player1-branch-9a9a5c9c2009-2

当前军表矿 2000/2000 已满、无剩余矿，本局不新增单位；9 单位全部为已锁定军表成员，按 activationOrder 与条件性职责投入。后续补员或改升级属下一军表建议，不是本局动作。

## 损失与应对

当前军表 Native 汇总 11 Supply、38 模型、9 单位：Marine×4各1 Supply、Marauder 2、Medic×3各1、Goliath 2。若 Medic 损失，步兵群失去治疗与 Life Support，存活率下降；三 Medic 提供冗余，单 Medic 损失不致命。若 Marine 损失，射程输出与标记控制人数减少；若 Marauder 损失，反重甲与近战压制减弱；若 Goliath 损失，反重甲远程支点减弱。损失预算为作者风险意图，非预测伤亡；实际损失影响标记控制人数与 VP 节奏，触发保守守点 fallback。

- 观察：第3轮末累计VP落后≥4；调整：局内改为保守守点，集中控制己方亲和标记与中立标记，并调整已锁定军表的行动顺序。
- 观察：核心单位Supply损失超过预算（第3轮末>3）；调整：局内重规划已锁定军表的行动与标记优先级；若需增加支援单位或改升级，属下一军表建议，不是本局动作。
- 观察：观察到对手实际以重甲或空军为主；调整：局内调整目标优先级与已选升级的使用方式；更换升级或单位属下一军表建议。

## 各组件用途

- marine_1：核心射程步兵，Rocket Launcher提供反重甲远程输出，提供标记控制人数与持续输出
- marine_2：核心射程步兵，Rocket Launcher提供反重甲远程输出，Combat Shield增强存活，与marine_1形成火力与占点人数
- marauder_1：反重甲与近战压制单位（large，4模型），Kinetic Foam+Laser Targeting Systems+Veteran of Tarsonis增强生存、输出与近战压制，保护步兵群并争夺标记
- medic_1：治疗与Life Support支援，Advanced Medic Facilities+Stabilizer Medpacks增强治疗，维持步兵群存活
- player1-tactical-1：提供Core+1/Elite+1槽位并开启Tech Lab升级路径
- player1-tactical-2：提供Support+2槽位，支持Medic等支援单位
- player1-branch-a778b39cffc2：Elite反重甲远程支点，Haywire Missiles提供反重甲武器，提供重火力压制与标记争夺
- player1-branch-9a9a5c9c2009：第二支援Medic，Advanced Medic Facilities+Stabilizer Medpacks扩大治疗覆盖与Life Support冗余
- player1-branch-9a9a5c9c2009-2：第三支援Medic，Advanced Medic Facilities+Stabilizer Medpacks扩大治疗覆盖与Life Support冗余
- marine_3：第三核心射程步兵，Rocket Launcher提供反重甲远程输出，提供额外标记控制人数与持续射程输出，增强步兵群冗余
- player1-tactical-3：提供Core+2槽位，使新增marine_3合法入列；替换Armory的Elite+1，因仅1个Goliath时Elite容量边际较低
- player1-branch-1a15f2f25a04：第四核心射程步兵（small，无升级），提供额外标记控制人数与射程输出冗余，作为步兵群的人数补充

## 新入口首次试用结论

旧工作流中的入口试用保留军表和Plan，未新增候选查询或能力测量。它复用了旧Dropship机会成本理由，并再次讨论历史scoreRoute Teach主题；这不足以证明新入口能带来更好的方案。另通过正式产品创建入口新建任务，只给当前军表、不带旧Plan或Teach，观察新的规划起点。

## 可追溯材料

- 同步/旧历史入口试用：`build/slice272-planning-entry-live-e238-zxvOI2/result.json`
- 原始实际请求/公开回复：同目录 `requests.jsonl` / `replies.jsonl`（不包含隐蔽思维链）
- 完整r10：同目录 `sync-draft.json`
- 独立产品入口试用：`build/slice272-planning-entry-http-e238-cCgXOd/result.json`

## 独立入口后续结果

新任务完成Native审计，但在补读槽位/升级明细后的结论输出截断，仍r0，未形成新Plan。原因及下一工程边界见 [本轮修复与试用报告](ticket-27-slice-272-plan-sync-and-planning-entries-e236-2026-11-06.md)。所以目前只有上面的同步r10可读，不能把独立入口说成成功生成。
