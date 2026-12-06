# T23 / S249 Wiki多轮提案与新策略单元：本次交付

本次按[七项补齐计划](ticket-23-slice-249-faithful-method-development-plan-2026-11-10.md)完成F2a及F2b的新Skill创建/产品消费部分。F2整体尚未完成，四路整链仍0/4；没有调用真实复盘模型，没有证明策略提升。

## 已交付的流程

现有V2产品start/advance → 已保存Wiki → 资料索引 → 模型选择要读的Wiki/原轨迹/Skill → Host返回真实正文 → 模型单Skill修改、创建或保留 → Host绑定来源/版本/适用势力 → 候选原子保存 → 评价包 → 正式Room/HostedOpponent → 实际Planner与retrieve_strategy_skill。

模型不填写内部身份/哈希/路径。旧一次性保存协议继续按原格式读；多轮编辑是wiki_react_navigation_v1，新增创建是v2。一次advance消费一个导航选择，后继由外层自动推进。未知外部请求走原readCall恢复，保存答只消费一次；重复无新内容停在原断点，不制造保留结论。

新Skill为procedure类别，三个基础角色总规则/本族/对抗仍必需。新Skill按已读依据继承势力或对抗范围，Host绑定规则来源及basis依赖；只是隔离候选。新增过程在Planner完整可见，可按skillId再次读取，Wiki研究页不发送给对战Agent。

## 实际验收

- [导航结果](../../build/ticket-23-slice-249-wiki-navigation-v1/result.json)：6组定点检查一次通过；正常读页/读原件/单Skill编辑、保留、保存答及读结果冷恢复、隐藏句柄和跨Skill拒绝、语义纠正保留旧答、重复无进展、Provider已存答恢复。对应目录保存每轮实际request/reply与最终candidate-assets。
- [创建与产品消费](../../build/ticket-23-slice-249-procedural-skill-v1/result.json)：新建1个，旧11个完全保留；创建后父级未收尾冷恢复到评价包。实际产品路由、实际LiveDecisionPort构造Planner，2个外部回复注入形成一次Skill查询和下一Planner。没有真实模型或Native行动。
- [实际Planner请求](../../build/ticket-23-slice-249-procedural-skill-v1/planner-prompts.json)及[消费证明](../../build/ticket-23-slice-249-procedural-skill-v1/delivery-proof.json)：完整新策略步骤可见，对手不消费本席候选；原房0写，隔离房r0全态冷读仍等于来源。
- 首次创建门最后断言误将外层进入次数写死为1，注入停止会被既有外层重新进入，所以实际为2。不是重复Provider发送（保存证据仅2个注入回复）。[原失败](../../build/ticket-23-slice-249-procedural-skill-v1/initial-fixture-failure.json)保留；只执行finish-saved-consumer检查剩余冷读，未重复创建/请求。
- 新编译器曾把步骤数组按集合去重。用重复步骤通过真实外层复现[RED](../../build/ticket-23-slice-249-procedural-skill-v1/step-order-red/result.json)，修复后[GREEN](../../build/ticket-23-slice-249-procedural-skill-v1/step-order-green/result.json)通过。模型步骤和顺序保留，其它已过门未重跑。

上述回复是明确标记的工程注入，不是正式策略生成，不可以把示例Skill发布给用户。已有配对/Rules/候选版本选择门直接引用，没有全量测试或重复房间历史。

## 文件改动

1. postgame-wiki-navigation-v1：索引、按需读取、语义编辑/保留/创建合同。
2. postgame-scenario-review-runtime-v2：保存导航回合、恢复与后继，复用既有候选流程。
3. postgame-procedural-skill-v1：Host编译新策略单元、来源/适用范围与共享选择器。
4. postgame-learning-assets-v1、postgame-evaluation-bundle-v1：保存新Skill、依赖绑定和评价包。
5. current-product-strategy-routing-v1、live-opponent-provider-stack-v1：基础路线外读取适用的新增过程。
6. live-flash-decision-port-v1：新增过程全文进入Planner，查询说明不再错误写死三个Skill。
7. 三个本项验收脚本；计划/源版本/状态记录。未改变Rules、地图、对局计分和任何已有原件。

## 未覆盖的边界

- Wiki完整知识维护、历史影响日志和跨迭代原件导航还需补齐。
- 完整独立自主评价、有效晋升分支及下一代循环尚未与本次新创建整链接通；旧保留/回退证明不能冒充本条晋升通过。
- 正式Web入口、旧online-strategy-registry接受发布接口在F6，未完成；当前证明是现行实验/产品对局同链路的隔离消费。
- 原SkillOpt优化器接入、Memento2数值检索、VISTA策略钩子、混合与双边学习、四路真实试验仍待。

## 两局续跑

HTTP500根因与原房恢复见计划。最新读取：Daelaam R1 assault r34，running；Daybreak R1 combat r36，running。R2初始化停点不变。状态时间2026-11-10T10:58:23.205Z；实时以round1-restarts/run-status.json为准。

## 本轮补齐：跨轮知识维护、评价保留回用、作者定点纠正

1. **旧结论可以回到原件。** 新增可导航的修订索引、旧主题页和原始动作页。新行只保存引用的最小原件；老行读取原所属 review 的 development 材料，不从新轮补造来源。找不到时明确列为 unavailable。
2. **知识可以维护。** 模型选择同名修订、关联、矛盾或合并；Host 绑定关系。合并不删除旧解释及原始观察。矛盾仍是研究解释，不是规则事实。
3. **评价保留也能继续。** 新 continuation 服务读取真实保存的 selection 和对应配对候选，确定下一轮 Skill 版本，保留 Wiki，记录评价范围及结果类别，再自动进入同 V2 Wiki→提案→候选。调用者不能覆盖 targetSkills 或内部绑定。
4. **Wiki 误选关系由本角色纠正。** 此前 stageWiki 异常会抛出并持续遇到同一保存答；现仅把缺失语义、无效选择交回 Wiki 作者，提供当前错误、原答及可选主题。存储、权限、绑定错误仍归工程。修正答保存后冷恢复只消费，成功后自动进入提案；三次语义失败保留停点。

~~~mermaid
flowchart LR
  A[真实来源与持续Wiki] --> B[Wiki作者维护主题和关系]
  B --> C[Host保存原件引用与修订历史]
  B -->|误选句柄| X[仅交回Wiki作者定点纠正]
  X --> B
  C --> D[按索引读取Wiki/旧原件/Skill]
  D --> E[单Skill修改或创建 / 保留]
  E --> F[隔离候选与独立产品评价]
  F --> G[按真实评价选用或保留整包]
  G --> H[记录影响类别和范围]
  H --> I[下一轮实际Wiki及提案入口]
  C --> I
~~~

### 本轮验收

|证据|结果及范围|
|---|---|
|build/ticket-23-slice-249-wiki-maintenance-v1/green/result.json|5组通过：跨代原件一致、Wiki保存后恢复、关系与保留、合并历史、缺源/隐藏/跨席拒绝|
|build/ticket-23-slice-249-wiki-continuation-v1/result.json|3组通过：真实旧评价保留→下一轮、影响记录后中断恢复、知识保留与原记录不变；复用此前2个Native动作|
|build/ticket-23-slice-249-wiki-owner-repair-v1/{red,green}/result.json|具体错误先失败后修复；2组通过：角色归属、修正答保存后冷恢复到候选后继|

本轮全部为0复盘真实模型、0新增Native、0原房写入；没重跑已有通过的两臂、没跑全量测试。当前实现字节清单在 maintenance-v1/implementation-files.json。

维护首次复现夹具把旧 development 源改成了本轮 heldout，这不是合法的来源隔离方式；正式 green 改用同一真实记录的后一动作作为本轮输入，旧原动作才是历史来源。另外补了继承 Wiki 与 heldout 源重叠的拒绝。此夹具修正不算游戏规则修复。后加作者纠正门覆盖其影响的有效保存答→后继路径，不重复来源和评价检查。

### 未完成边界

- 复用评价实际是“来源不合格，因此保留”。没有伪造胜出候选；有效晋升分支仍需合格的独立评价。
- 完整自主评价矩阵与对应选择尚未补齐，单动作窗口不代表整局有效。
- 正式 Web/CLI 统一入口及旧 Registry 发布仍属 F6；新续代服务工程可用不等于全部端上可用。
- F2整体未完；F1完成，F3–F7待。四路完整准出0/4，T23仍33/36，余248/249/250。
