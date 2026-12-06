# v31 塔达林与斯图科夫机机对战

本轮指定 GPT-5.4 mini 和原 OpenAI key。最初的 4 次能力预检及 5 次正文请求从副官房的保存项取得凭据。该房的凭据接口仅授权副官用途。这条路径已从生产、资格验收和预检脚本中移除。原 key 已通过本机系统密码框保存到独立的开发钥匙串项目；系统 API 已确认该项目存在。两次钥匙串读取授权超时后，操作者通过一次性密码框把原 key 交给独立生产会话；真实 OpenAI 调用已成功。

| 顺序 | Skill | 工作 |
|---|---|---|
| 1 | 通用对战 | 从旧发布的 7 章逐字段更新 |
| 2 | 塔达林 | 新建势力 Skill |
| 3 | 斯图科夫部队 | 新建独立子势力 Skill |
| 4 | 塔达林对斯图科夫 | 新建塔达林席的对局 Skill |
| 5 | 斯图科夫对塔达林 | 新建斯图科夫席的对局 Skill |
| 6 | 凯瑞甘虫群 | 从已有子势力 Skill 增量更新，单独验收 |

第一项的父版本为 e06b28c385c12d278d5e3d6ff2a777ef8d20cd520ea8e27e4449afa26218b10b。来源输入含 15 章核心规则、98 条 FAQ、任务卡与卡牌记录。每章存有旧定位符与当前版本的映射。验收材料含父版 7 项留出回归，以及 v31 先手与任务计分 2 项。留出题与参考答案在生产上下文之外。

## 第一项进度

[旧版与 v31.1 的逐章字段 diff](../../../build/wave4-stukov-taldarim-skills-v31/general/parent-to-v31-policy.diff) 已将两个版本里的步骤与开发案例字段对齐。任务计分、走位、威胁交换、资源时机四章改变了决策正文，其余三章的变化限于来源或案例绑定。

v31.1 通用 Skill 已于 2026-12-01 通过独立验收，正文为 `a59f9d56fff16da81bb9cba194ff5e21286bde3e4e544a3778ab3b6f948c8478`。7 章均有独立来源审核回执，9 项决策评测均通过。[合格正文](../../../build/wave4-stukov-taldarim-skills-v31/general/skill.public.json) · [资格报告](../../../build/wave4-stukov-taldarim-skills-v31/general/qualification.public.json)

任务计分章最初的 5 次正文请求都已收到回应，累计 555,154 tokens。第三次审核留下 3 项意见，已对照任务卡、8.9.1 标记控制、8.9.2 同时计分及 FAQ 89 修正。候选文字分列每轮敌方 Supply 损失分和第二轮起的控点分，区分火力削弱与实际得分，并逐项检查争夺标记资格。来源复核绑定了 5 条出处；更换父策略或移除来源均会被拒绝。随后又按回执处理了计分特胜时点与旧开发案例归属。资源时机章也补充了主动与反应的窗口、卡牌准备状态和足额支付的核对步骤。[逐字段修正及原文依据](../../../build/wave4-stukov-taldarim-skills-v31/general/objective_plan.source-patch.eaaacf712995374c.public.json)

生产输入把 Hold Position 列入复核范围时错误地附上了本次卡牌变更的标签。现已按 v31 卡牌目录订正，任务卡原文与哈希相同，历史请求保留。[来源标签勘误](../../../build/wave4-stukov-taldarim-skills-v31/general/source-selection-erratum.public.json)

已复查 7 章的 58 个来源定位符，全部可以定位到 v31 来源，其中 10 个 FAQ 定位符已更新。

9 个评测项来自 8 个独立局面，其中一个旧版移动局面分别检验走位与资源支出。索引已在首个正文请求前冻结，已核对重建结果及漏项拒绝行为。模型实际答题 9/9 通过，覆盖先手、计分、目标、资源、走位与对手回应等决策。第二份塔达林 Skill 已绑定上述合格版本并开始生产。整场对局待所需 Skill 齐备后执行。

## 塔达林与斯图科夫离线验收

两份势力 Skill 均绑定 v31 合格通用 Skill，规则发布为 `wave4-u98-c88-r50-pvp-data-engineering-v5`。塔达林验收结果先交付，随后才启动斯图科夫的独立势力工作。

| 势力与独立记录 | 来源复审 | 首轮决策 | 修订稿原题 | 新局面 | 交付物 |
|---|---|---|---|---|---|
| 塔达林 `tactical_cards:tal_darim` | 六章通过，卡面补充复审通过 | 5/7 | 7/7 | 2/2 | [正文](../../../build/wave4-stukov-taldarim-skills-v31/tal-darim/skill.public.json) · [资格报告](../../../build/wave4-stukov-taldarim-skills-v31/tal-darim/qualification.public.json) · [首轮报告](../../../build/wave4-stukov-taldarim-skills-v31/tal-darim/qualification-75af127dc948870e167924c6239761cb51d6cc33bd04ced1d629c3773f95c198.public.json) |
| 斯图科夫 `tactical_cards:stukov_s_forces` | 六章通过，卡面补充复审通过 | 6/7 | 7/7 | 2/2 | [正文](../../../build/wave4-stukov-taldarim-skills-v31/stukov/skill.public.json) · [资格报告](../../../build/wave4-stukov-taldarim-skills-v31/stukov/qualification.public.json) · [首轮报告](../../../build/wave4-stukov-taldarim-skills-v31/stukov/qualification-b02fb57b3b5e98c06c3cace1d764f98ff380a56e550df014e1cae55fc730f4af.public.json) |

塔达林修订稿按实际友军 Supply 损失计算升格门槛，并按卡面检查 Alarak 的另一支友方 Biological 目标。新局面分别检验控点修正消失后发生真实伤亡的结算和另一项能力的目标资格。[新局面索引](../../../build/wave4-stukov-taldarim-skills-v31/tal-darim/remediation-transfer-index.public.json)

斯图科夫的独立资源章同时适用于建军及对局内的付费窗口。对普通人族单位先核对 Ashes of the UED 进口身份，再将其自身特殊能力的印刷 CP 换为等量 BM，并用实际报价筛选 Ready 资源。其余章节涉及导弹塔的放置轮限制、任务用 Supply、保留或消耗 INFESTATION 以及互斥的三张 Virus。新局面检查进口 Goliath 缺少 BM 时的选择和同一种单位在两种军表中的报价。[新局面索引](../../../build/wave4-stukov-taldarim-skills-v31/stukov/remediation-transfer-index.public.json)

两份资格报告均绑定实际交付正文哈希、逐章独立复审回执及每题选项、理由和判分。离线重新组合两份正文并重放全部 18 份最终答卷，正文哈希及每题评分哈希均一致。塔达林和斯图科夫两份对局方向稿已完成离线比较。两席三层实际加载仍须用整场机机对局验证。[双方对局策略对照](../../../build/wave4-stukov-taldarim-skills-v31/skill-diffs/四份对局Skill对照.md)

## 四个对局方向与两个旧势力的离线对照

人族和凯瑞甘两个势力、双方原有正反手均生成父版增量。塔达林与斯图科夫新增两个独立方向。六份交付稿共 18/18 个选项通过，四份旧版同题共 10/12。六份最终来源复审均为零项意见。两次独立进程读取同一开发钥匙串及后续真实复审已通过。

[两个势力增量](../../../build/wave4-stukov-taldarim-skills-v31/skill-diffs/旧势力增量.md) · [两个对局的换席差异](../../../build/wave4-stukov-taldarim-skills-v31/skill-diffs/四份对局Skill对照.md) · [六份模型回执与判分](../../../build/wave4-stukov-taldarim-skills-v31/skill-diffs/离线复审.md)

## 续跑入口

生产、资格验收与对局 Skill 复审都复用本机已保存的 Project D 开发钥匙串项目 `com.project-d.starcraft-tmg.openai.dev`，账户为 `project-d-starcraft-tmg-dev`。读取端和原保存端使用同一 macOS 客户端；每次查询先关闭系统交互，再通过私有文件描述符 3 将凭据交给 worker。常规入口为 `scripts/run-wave4-skill-session.mjs`，历史命令 `scripts/run-wave4-one-time-skill-session.mjs` 也走相同入口。两次独立新进程均已静默读取并验证格式，之后用常规入口启动了真实模型复审。系统拒读时，入口返回错误码 `WAVE4_SAVED_DEVELOPMENT_KEY_UNAVAILABLE` 并结束。

生产入口为 `scripts/run-wave4-skill-production.mjs`。参数依次为实验确认名、Skill 名、DSH 源目录、校验过的现有投影及旧用例根目录。首份使用 `general`。生产过程复用了先前已结算的请求。逐章完成后，`scripts/qualify-wave4-skill.mjs` 按冻结用例评分，并验证每章正文与审核回执绑定。

每一份 Skill 的资格报告都要通过后才可成为后续依赖。全场验收需将各席实际模型请求的三层内容绑定到对应发布哈希，并核对动作提交、终局与引擎重放。

[生产与资格结果目录](../../../build/wave4-stukov-taldarim-skills-v31/) · [通用 Skill 冻结输入](../../../build/wave4-stukov-taldarim-skills-v31/general/input.public.json) · [留出用例索引](../../../build/wave4-stukov-taldarim-skills-v31/general/heldout-index.public.json)
