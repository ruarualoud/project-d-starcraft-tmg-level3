# E240：新规划入口第一版 Plan 真实生产记录

2026-11-07；Ticket 27 / Slice 272。

## 结果与边界

同一 restructure 产品工作流从 r0 推进到 r1，保存第一版 Plan，后继 Teach 已读取材料。没有重新初始化、启动对局或修改旧 A2/B2/C/D、原 B r23/event12227。军表与本轮开始时完全一致，Native 审计 legal；草案 accepted=false，尚未准出，也没有证明策略优于原案。

生产状态为 first_plan_committed，进程正常退出。北京时间 02:52:54 至 02:54:39，墙钟约 104.879 秒。当前停止是预定的首版 Plan 观察边界，不是网络失败；下一操作是原 Teach 的模型决策。

## 实际军表

Native 审计：Standard，2000/2000 矿、120 气，9 单位、38 模型、起始 Supply 11、14 个升级。这里的起始 Supply 是军表审计总量，不能直接当成首回合可进场额度。

- 大型 Marauder ×1（三升级）。
- Marine ×4：三支配火箭筒，一支无升级；其中一支另带 Combat Shield。
- Medic ×3（先进医疗设施、稳定剂）。
- Goliath ×1（Haywire Missiles）。
- 战术卡：Tech Lab Barracks、Academy、Proxy Barracks。

本轮未发生军表改动、替代候选查询或新火力/路线实验。因此不能据保留军表断言已经比较过替代方案。

## Plan r1 可读内容

以下是作者的公开计划与理由，未经最终审核；不等于已经实现的效果或规则结论。

### 获胜路线

以占点为主、击杀 Supply 为辅。作者计划从第二回合起争夺 1/3 与中立 5；前排稳固且 Supply 充足时争夺对方亲和点 2/4。作者设定的累计 VP 目标为第二至第五回合 2、5、9、13。目标尚无路线或实际得分证明。

掠夺者作前排锚点；三支火箭筒 Marine 提供中排支援；无升级 Marine 灵活争夺中立点；三支 Medic 维持前排；Goliath 随对手重型单位位置调整方向。对手仍仅知道 Kerrigan's Swarm 子势力，不知道实际军表。

作者提出两种低置信度对手假设：近战虫群集中冲击，或 Hydralisk 远程消耗。相应选择收缩保护续航，或调整 Goliath/Marine 火力方向。这些是条件性预案，本轮没有实验比较其收益。

### 激活与再规划

声明移动顺序：Marauder → Marine 1 → Marine 2 → Marine 3 → 第四支 Marine → Medic 1 → Medic 2 → Medic 3 → Goliath。名单覆盖全部九单位，实际执行仍必须服从当时合法动作。

第三回合得分落后累计目标至少 3 分时重新评估争夺 2/4，转向巩固 1/3/5；伤亡接近第三回合 12 模型或第四回合 18 模型时收缩保护支援单位；观察到重型或远程对手时重排火力方向。损失阈值是作者声明的风险偏好，未由本轮比较实验推出。

### 必须处理的草案缺口

1. 增援段原文：**“本军表无预备队；所有单位在部署阶段入场。若后续规则允许增援，优先补充医疗兵与陆战队员以维持控制能力。”** 必须针对已有冻结进场/人口/增援规则查清并让作者修订，不能直接用于开局。本轮只记录疑点，没有把未经核验的怀疑冒充新的规则事实。
2. 计划有点位名称和方向，但本轮没有新执行地图路线/部署容量工具；不能声称几何可行性已证明。
3. 卡牌有用途说明，但没有完成换卡、删换单位的条件化比较；restructure 入口能提交计划，不代表重构策略已经验证。
4. VP 与损失阈值是意图，不是预测确定值。后续审核应核实事实依赖，保留模型的取舍权，不把整场预测当准出要求。

## 实际请求顺序

来源审核读取 → 来源审核结论 → 覆盖审核读取 → 覆盖审核结论 → 作者首答 → 来源送达及作者确认 → Plan r1 保存 → Teach 读取 → 本轮停点。

| 次序 | 请求 | 输入 tokens | 输出 tokens | 模型回执耗时（秒） |
| --- | --- | ---: | ---: | ---: |
| 1 | 来源批次审：读取 | 8947 | 63 | 3.101 |
| 2 | 来源批次审：结论 | 54165 | 761 | 6.514 |
| 3 | 覆盖审：读取 | 18525 | 118 | 3.469 |
| 4 | 覆盖审：结论 | 68977 | 937 | 8.581 |
| 5 | 作者首次答复（格式不符，待来源确认） | 141262 | 3922 | 25.516 |
| 6 | 作者确认：提交 Plan r1 | 187590 | 3813 | 19.381 |
| 7 | 后继 Teach：读取 | 72615 | 133 | 4.581 |

首答使用旧式 action=finish/decisions，当前合同为 roster.owner_criterion_command v1.0.0，providerSchemaValid=false、1 项问题。产品未直接将首答作为当前合法命令提交，随后完成来源读取及作者确认，第二答 decide 提交成功。第二请求的 evidence_delivery_handoff 明确是来源确认，不应把整个过程描述成一次专门格式纠错调用。没有人工修改回复，也没有 HTTP/传输失败。

总输入 552081、输出 9747、总计 561828 tokens；缓存命中 30720、未命中 521361。按项目现有冻结低谷费率（每 token：命中 3、未命中 150、输出 600 nanoUSD），本轮估算 **US$0.084144510**。这不是服务商账单；旧账未清零。单次作者输入最高 187590 tokens，不能据本轮成功宣称全流程性能达标。

## 原始证据与恢复位置

- 工作流：decision-6e3abef9-6a93-49e8-b314-47939f9851df。
- 原目录：build/slice272-planning-entry-http-e238-cCgXOd。
- 起始 r0：8bc821596d78bdf9ffbc8affa06731ea73141cee95904ea5cd4765237a22bdaf。
- 最终 r1：8bc8f41e30e387ee00e3763cb878106bfeaadac715e26616704284b5dfff038b。
- [生产结果与逐调用用量](../build/slice272-planning-production-e240-bcjQBH/result.json)。
- [完整 r1 草案](../build/slice272-planning-production-e240-bcjQBH/draft.json)。
- [Native 军表审计](../build/slice272-planning-entry-http-e238-cCgXOd/workspace/decision-workflows/decision-6e3abef9-6a93-49e8-b314-47939f9851df/artifacts/226c0cc408d2b69bba3f8427986c99341bd6d2a7cae533e1ea1531efebda9a4c.json)。
- [作者首次完整请求](../build/slice272-planning-entry-http-e238-cCgXOd/workspace/decision-workflows/decision-6e3abef9-6a93-49e8-b314-47939f9851df/artifacts/03b52d3bbde43ce7bb830507ce241dc60c825eefccb2ede7ec1957dea2401798.json) 与 [回复](../build/slice272-planning-entry-http-e238-cCgXOd/workspace/decision-workflows/decision-6e3abef9-6a93-49e8-b314-47939f9851df/artifacts/75ab84df92fcd58efbc293c10503e502736e8d7750a545cbe5c0f43d9730819c.json)。
- [作者确认完整请求](../build/slice272-planning-entry-http-e238-cCgXOd/workspace/decision-workflows/decision-6e3abef9-6a93-49e8-b314-47939f9851df/artifacts/36a8aa90a2c1c4d334a94686e7536505961d2dcfe176757560c043c6b086ac73.json) 与 [回复](../build/slice272-planning-entry-http-e238-cCgXOd/workspace/decision-workflows/decision-6e3abef9-6a93-49e8-b314-47939f9851df/artifacts/900e31e2b71db45d92ac23418cab775c36334c3c70dd68e99096feb68db9ccd8.json)。

下一待办：product:strategy-hypothesis:v1:f3159de645884431efd4:teach，needs_model_choice，failure/correction 均为空。使用同工作流继续，不能从 r0 重新开始。

## 本轮交付与整体完成度

本轮没有修改产品源码，没有新增或重跑测试；只新增薄 HTTP 运行脚本、结果/草案副本和本记录，并更新 CURRENT_WORK、TASKS。没有提交 Git、调用 K3、启用子代理或对局。

Ticket 27 为 5/6；P0–P6 为 3/7；Ticket 23 为 33/36；剩余 Slice 272、248、249、250。首次 Plan 提交是生产进展，不增加未满足验收的完成数。
