# E281：跨工作流条件经验检索与明确导入

T27/S272，P4/P6。已有正式入口只查询一个工作流，旧D/K3的已审保留决定不能通过产品导入新的写表/Plan证据目录。E280同工作流读取证据直接复用，不重跑。

## 验收卡

- 来源由同产品注册的工作流和不可变原件提供；不接收客户端伪造record、审核或事实。
- GET共享检索列出原工作流身份、记录类别、条件和依赖；不启动Run/Native/Provider。来源失败明确列出，不能伪装完整空结果。
- POST目标工作流导入明确选定的一条经验。Host取原件、绑定来源，持有已有单写入者租约；运行中/已准出目标不改。重复导入幂等，原源不改。
- 导入保留原始条件、未验证项、原证据正文；原工作流局部数字句柄不改成目标句柄。原始引用保留、已带入原件列清，未递归复制整个历史。
- 导入为hypothesis资料，非规则/新测量/已发布Skill。源事实依赖变化标为historical，匹配也不自动证明场景适用。
- 原作者/Teach/修订/纠错已有同一catalogue/read接口读取导入内容，0新prompt角色。普通产品导入后，注入明确读取命令观察原件正文进入后继模型请求，保存证据和冷恢复。
- 本项不改变当前对局或已accepted Plan，不自动复审或晋级经验；跨对局advisory Skill适用性/held-out仍未完成。

## 最少充分验证

一次同产品工程序列：实际旧来源隔离登记→workspace GET检索→新空Plan工作流→明确导入→重复导入→已有作者catalogue/read交付→冷读；包含未登记/未知来源拒绝、原件不变、不同地图绑定、在途写入拒绝。只注入模型回复，不造Native事实/审核或策略改善，不调用真实模型。

本次证据目录：build/slice272-experience-transfer-e281-5IScXN。实现和工程验证待。

## 首次产品单步与修正

workspace检索和新空表工作流创建已过。导入在通用发布器因旧army/rules/source绑定被拒绝，未改变源或目标Plan；0模型。根因是通用发布器只接受当前依赖，不能表达历史条件记录。现仅为typed imported-experience、kind=hypothesis、原依赖一致、非事实/Skill/规则权威的记录开放原依赖登记；普通事实发布仍保留原门。继续保存断点的余项，不重跑检索/创建。

## 产品余项已通过（2026-11-07T09:14:58.526Z）

- 源头问题修正后从已创建的新工作流继续，未重跑workspace检索/创建前缀。
- 正式POST导入保持原record和15份明确来源原件，作者编号保留为源工作流局部编号；目标新分配自己的证据编号。Plan与军表不改。
- 幂等重复导入、未知来源/伪造record拒绝、单写入者冲突拒绝；普通tool_receipt错误依赖仍拒绝。
- 真实作者执行器按既有catalogue→read读取，后继请求实际包含原保留理由、未测项及0.9609375原测量正文。两次回复为显式工程注入，真实Provider=0、Native动作=0；不计策略改善。
- 冷Product读取同一记录与阅读历史；原D/K3源和隔离源checkpoint均未改。当前目标实际army依赖不同；map变更使用明确标记的只读注入反例，不能称实际另一张地图实验。

证据：[首次前缀与产品拒绝](../build/slice272-experience-transfer-e281-5IScXN/first-result.json)、[余项结果](../build/slice272-experience-transfer-e281-5IScXN/result.json)、[原件清单](../build/slice272-experience-transfer-e281-5IScXN/import-summary.json)、[后继实际请求](../build/slice272-experience-transfer-e281-5IScXN/author-after-read-request.json)。

## 最终改动范围与未完成边界

共享transfer模块生成来源绑定的publication；现有reader增加importedExperiences；Product注入source loader；Journey提供workspace检索/明确导入并复用writer lease；HTTP暴露这两个操作；核心发布器只允许严格typed历史hypothesis保留旧依赖。没有新增模型角色或修改生成策略prompt。

首调、编辑、纠错、恢复读取共用已有catalogue/read；本门证明了实际作者一次阅读交接和冷恢复，未另外重跑所有角色。自动选择外部workspace来源、线上对局advisory Skill适用性/held-out、策略提升与新鲜完整生成仍待。不能以本项给P4/P6整体准出。

## 部分原件读取的引用归属补齐

检查已生成的作者后继请求发现，读取 `/record` 时只交付原记录，包装层的来源编号说明没有一起出现。原证据编号是来源工作流局部编号，不能当目标工作流句柄；这是明确的读取上下文缺口。现核心 `read` 的 conditions 对所有 imported experience 部分读取都附原工作流身份、编号作用域和 `/sourceArtifacts` 导航，原记录不改。

[缺口原件](../build/slice272-experience-transfer-e281-5IScXN/reference-scope-red.json)与[定点读投影结果](../build/slice272-experience-transfer-e281-5IScXN/reference-scope-result.json)均保存。只验证本次变化的 conditions 与原值/草案不变，0模型/Native；先前实际作者/HTTP/冷读的条件传递证据复用，未宣称修改后再跑过完整产品序列。六文件最终hash见 source-manifest.json。
