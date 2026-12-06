# T27/S272：候选联合提交与混合义务交接单步记录

2026-10-29。归属P2/P4/P5，延续工程先行设计，不新增Slice。

## 结论

这次确实完成了两处下游交接的工程检查，不是正式生成结果：

1. D的真实Builder分支经过同产品作者读取、注入选择、**实际Native审表/新上下文构建**，隔离军表与Plan一起由r18提交到r19；新原生参与方逐项等于新军表，对手不变，冷打开不重复作者或提交。
2. 修复混合义务漏传：事实调查完成并不代表作者已经解释了取舍。多域汇合现在沿已读当前来源的ownership取回原审核义务，必要事实和作者责任分别送达，不依赖摘要重述。

0次真实Provider、0对局、0原生产写入、0计费；没有改原B/C/D、重置次数、删除失败或重跑已过门。Native是实际产品实现，非手造回执。不能据本次注入声称模型理解、战略更优或正式产物已通过。

## 先定数据流，再执行

| 环节 | 输入与责任 | 可观察输出 |
|---|---|---|
| 候选读取 | D实际返回的移除第四Marine后Builder分支；作者读取确切候选 | 正式role读取回执，不把目录当读值 |
| 作者选择 | **标注的工程注入**选择其中一个Marauder分支，同时改单位用途和总述 | 模型形状的revise命令，不能直接写Native结论 |
| 联合提交 | 产品原Builder重审候选；新军表构造Native；同一次commit_draft | 隔离r18→r19；表、Plan、army/source绑定一致 |
| 新稿后继 | 真实Native参与方、冻结地图/Builder、仍缺预算/审核 | 当前来源指向新军表；未通过最终准出 |
| 冷打开 | 同一个已保存隔离工作流 | 不重发作者、不新增场景快照、不重复提交 |
| 混合义务 | 原审核必要事实＋已声明但理由不足的选择；真实D控制返回 | 当前作者收到原两类问题/理由/来源，不自动判“已解决” |

前面已经通过的E1事实投影、E2解码/权限、E3控制返回、E4分项审核及Plan-only提交不重做。本门补它们未证明的军表变化和职责交汇。

## D实际单步及一次夹具错误

来源为`slice272-product-generation-v645-SHfF8N`的原r18及实际Builder回执`ef59575e…`。原模型只授权调查，并未选择本次测试分支；**分支选择是离线注入**，不得作为D正式策略。

| 次序 | 实际发生了什么 | 状态 |
|---|---|---|
| 1 | 隔离当前草案/证据，保留原文件；从同Product Module打开 | 非恢复生产、非重新调查 |
| 2 | 注入作者要求读取具体分支候选 | 正式读取路径返回原字节对应数据 |
| 3 | 注入revise，替换一个Marine为未升级Marauder并同步用途 | 当前Native实际重审、构造新场景，提交r19成功 |
| 4 | 测试错误地要求新旧`rulesRuntimeHash`相等 | **夹具断言失败，不是提交失败**；原记录保留 |
| 5 | 源码核对：runtime hash包含军表的actionComposition/dataWiring；应比较新Native绑定和冻结Builder来源 | 定点修正测试断言，不改产品规则 |
| 6 | 从已提交r19续接，0作者请求、0重复提交 | 新参与方/对手/冻结来源检查及冷打开通过 |

真实分支只有1600矿，不是假装2000矿完成。产品`readyForRelease=false`、`acceptanceGranted=false`保持；本门没有完成D写表，也不批准其Plan。

证据：[首段记录及夹具失败](../build/slice272-candidate-commit-e5-Sgl4l5/result.json)、[两次注入请求prompt](../build/slice272-candidate-commit-e5-Sgl4l5/requests.json)、[从提交停点继续的通过记录](../build/slice272-candidate-commit-e5-PDYrDa/result.json)。后段引用首段原件，不重跑已过前缀。原Native工具事实不是模拟结果；作者公开理由带“离线工程注入”标识。

## 混合事实与理由：源头修复

问题不在模型忘记，而在共享作者输入仅恢复typed控制，未从相关调查root恢复原`reviewIssues`。调查结果可以正确答完事实，却根本没有抄回作者仍需解释的取舍。

修改`roster-workflow-experiment-owner-v1.mjs`的共享输入投影：

- 仅处理已读、当前绑定的role来源；沿已有ownership定位相应root，不遍历无关历史。
- 复用原question route，不另造自然语言分类器。原问题、分类、审核理由原样保留；补`author_rationale_revision`责任。
- 同一root去重，事实角色不获作者权限，历史来源不重新创建当前义务。
- 明确`factsApprovedByProjection=false`、`authorObligationsResolved=false`；数据送达不是批准，也不强制作者买卡/换表。

该门使用真实D控制返回和**标注的混合审核注入**，不是伪造原审核。实际产品请求：[RED xAVBZU](../build/slice272-mixed-obligations-e5-xAVBZU/result.json)→一次[GREEN tdO5sn](../build/slice272-mixed-obligations-e5-tdO5sn/result.json)；[通过请求prompt](../build/slice272-mixed-obligations-e5-tdO5sn/requests.json)。止于作者输入边界，后续作者选择/保留及复审沿既有E4门，不声称本门重走了真实模型全循环。

## Diff与后续准入

生产修改只有共享作者投影这一处；两个脚本分别复现实际交汇缺口和补充D下游Native提交路径。工程设计更新了producer/consumer、失败归属及正确身份口径；没有新增Provider、角色数量、回执签名门或测试专用规则。

下一项是把已通过的有限工程门整理成B/C/D各自的同产品真实恢复准入，随后观察真实作者采用及独立审核。不得继续为“全面完善”扩展无关验证，也不得把当前的工程注入改名为正式模型产物。P6最终中文生成报告和策略性对比仍待真实流程。

状态：T27 5/6，T23 33/36；关联剩S272/S248/S249/S250四片，新局0/12。历史有效产出2/6但B质量修订未完成；原B r8/C r14/D r18仍停。

Harness范围：`harness_compatible=true`、game=`starcraft_tmg`；实际产品Module/Run/core/store、作者读取及共享控制投影；D Native真实执行，模型Adapter为离线注入。UI未测，memory/Skill/训练数据不晋升，不包含隐藏思维链。
