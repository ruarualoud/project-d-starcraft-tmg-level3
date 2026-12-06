# T27/S272 P6 已保存过程片段：C r24→r25、D 队形修复

2026-11-05，只读原运行记录整理。**这不是最终报告，也不是准出结论**。C/D 均未 accepted；新 A2/B2 与对局未启动。此记录为最终中文报告保留可追踪的真实过程，不新增模型调用、工具执行或测试。

## C：审核提出问题，作者实际修改了什么

军表仍为 2000 矿、195 气，共8支单位：Marine×3（small、large、small），Goliath×2，Medic×3。本次没有换卡、改表、改变行动顺序或产生新的路线实验。

| 步骤 | 输入／要求 | 实际输出 | 可支持的结论 |
|---|---|---|---|
| r24 地图审核 | 核对已读地图几何、计分口径、到达证据与 Plan 声明 | 地图／计分已对齐；单单位条件见证不足以证明全军同时到达。审核还要求作者明确未控点后的计划调整 | 审核提出了“事实证据”和“作者选择”两类不同事项；不能把未来计分计划当已发生的得分 |
| 作者处理 | 当前完整 Plan、地图审核和已有证据 | 作者选择 revise；不再授权全军模拟。声明全军见证是可选调查，因为当前没有采纳“全军必定到达”主张 | 本次是作者对条件性计划的明确选择，不是工程补写策略 |
| 联合提交 r25 | 原军表＋部署章节修订 | 只改 deploymentConcept；新增“若第二回合未控点则修订前出部署和第2／3／4／5回合得分计划” | 实际提交成功，表不变；尚未证明该触发会在实战执行或提高胜率 |

原计划的主要安排：Marine 前出争点，Goliath在后方或侧方提供反装甲火力，Medic分布支援。行动顺序仍是三支Marine→两台Goliath→三支Medic。

新增触发在部署说明和控点说明中均出现。作者保留单单位到达见证作为限定条件的示例，明确不代表最早到达、全军时序或真实控点／胜利点。**没有新的几何／火力结果，因此不能将这轮计作量化策略改善或军表优化。**

原件：
- [r24军表／Plan](../build/slice272-resource-author-c28-hRrUeR/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/f7b12ae652fefebba9b6dd78be6979e25d0edc3931ab3128723c2bf39b6005eb.json)
- [地图审核实际结果](../build/slice272-resource-author-c28-hRrUeR/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/9f30f2cb35e7d9099eed13c496bd70e82e6211affbb11ed81ff74cfffccc7d39.json)
- [作者最后请求：prompt与Schema](../build/slice272-resource-author-c28-hRrUeR/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/7daed54ca35440ab78ffacdcb164b5478847ff2ff2eeb3289147520addcee2f2.json)
- [作者实际回复及公开理由](../build/slice272-resource-author-c28-hRrUeR/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/c4944e3f9cdd38c1cce9fcba52f1d883079fbcebf9bc55544831daaac5631a66.json)
- [实际提交回执：armyChanged=false，revisedSectionKeys=deploymentConcept](../build/slice272-resource-author-c28-hRrUeR/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/d50ce532fc92e2278025eb3133d825e6e9c84b3d81c31b2faceef2820916eb6c.json)
- [r25军表／Plan](../build/slice272-resource-author-c28-hRrUeR/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/73c7f58670afc4afdf0c0566404ac9c0e15745cf0109d99b3e0cfb5788f2e38b.json)

## D：已经查到的队形与尚未执行的测量

目的仍是比较当前Goliath方案与替代第五支Marine方案在指定Stalker场景中的Supply损失效果。本段只是为替代臂修复几何，不是新战略比较，也没有把私有实验写入真实战史。

| 步骤 | 实际内容 | 结果／范围 |
|---|---|---|
| 替代候选审计 | 保存的替代候选替换Goliath为第五支Marine | Native审计合法，1990矿／110气；这是私有比较候选，不是已提交的最终2000分表 |
| 初始场景 | Marine5与Stalker2置于原选择的固定锚点 | 有界编队搜索未找到合法摆放；不是证明整个场景不可能 |
| 静态几何修复 | 联合求解两单位，要求底盘边缘间距6–8英寸且不接战 | 实际返回6个静态队形；不证明移动／进场合法，也不证明战略最优 |
| 模型选择 | 明确选择来源2818的选项0，并要求保位、重查全部在场单位，维持Assault／player1 | 有明确来源和选项；射击测量仍是父任务后继 |
| 传输失败 | formation_scene和scenario都标成内部scene_tool | 原Schema连拒三次，尚未执行这批步骤；问题不是没有合法队形 |
| 当前工程处理 | Host根据操作和参数结构派生step.kind；原付费回复不改 | 首入口归位检查通过；编辑和正式产品恢复余项待补验，不能声称修复已全链通过 |

原件：
- [合法替代候选审计](../build/slice272-provider-convergence-e158-zB9Dje/deepseek/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/70493ef59de2366316f6ed5bf39a8eec84603d663efce17fc5575d12f6f39760.json)
- [原几何失败](../build/slice272-provider-convergence-e158-zB9Dje/deepseek/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/dd2eb9717df7b138f4b04979387b5cc408464b455c11401ee18cbb0d8e2c9cd2.json)
- [六个静态队形的Native原件](../build/slice272-provider-convergence-e158-zB9Dje/deepseek/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/4cebe4020b643750b53abf2156b342f56f540ae2d4ffd3087b72111b13533592.json)
- [最后方法请求：prompt与Schema](../build/slice272-provider-convergence-e158-zB9Dje/deepseek/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/5f4f7a4e5dbd8153772c32ff08b1ac076c7d70db84dc41e0a28c74a73ca6a1c0.json)
- [模型选择与公开理由](../build/slice272-provider-convergence-e158-zB9Dje/deepseek/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/207d9357f21dacb796eda8d484a953da8f25040cec43fe53a813418290372b0d.json)
- [实际Schema拒绝](../build/slice272-provider-convergence-e158-zB9Dje/deepseek/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/fe6e0b0ab557194fe24feaf038c8322ab6bc845521c29523d58c7ff92bbc2b90.json)

## 下一观察点与仍未证明事项

C：r25受影响审核及正式accept；不能把条件性计划写得更完整称作已赢得实战。
D：旧付费选择经正式入口消费、执行所选队形和保位复查，再完成同场景比较；没有射击结果前，不给出谁更优的结论。
K3：用户已解除暂停，原C r22/D r32可沿原目录恢复；当前等待共享工程余项，不重建旧流程。
六项能力中的整体策略改善、新鲜稳定产出、最终完整过程图及约定对局仍未完成。本页仅保存公开决策和原件索引，不导出凭据或隐藏思维链。
