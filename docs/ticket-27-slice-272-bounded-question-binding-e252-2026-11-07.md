## 2026-11-07 03:13Z 获准余验已通过

用户明确允许仅补冲突拒绝和冷恢复一次。remaining-authorized.json exit0：缺显式意图拒绝、错误 preserve_assigned 拒绝；HTTP冷读保留作者 evidence_ready、子调查绑定和 draft r2，formalPlanAccepted=false。0模型、0Native、未重跑已过前缀；原workflow未修改。E252工程已准出，后续生产须等待共享E267工程暂停解除。下文待授权文字为历史，不再作为当前状态。

# E252：显式新实验由 Host 分配子问题身份

T27/S272 P2/P3；不是新增 Slice。原 Daelaam r2 不改，暂停等待余项补验授权。

## 已定位原因

原 map_geometry/source_fact 问题已有授权范围。作者读到地图路线后，明确提出 marine_1 从 red-entry-1 到 mission-marker-3、throughRound=1、对手只合法 pass 的 conditional_witness。它使用 new_bounded 但沿用旧问题编号，合同要求再手抄一个 newQuestions 项并自算编号，连续拒绝。这是可由工程处理的身份装配，不是缺失实验选择。原 paid reply：4f9cfff648a5b08b943b5bdc62a7b896143482435123fbd1d9a8a05807cd9158；请求：c38ec0f5e19090591eb41816f2776661120a73d80dd0c2815eddf1678301c91a。

## 实现及边界

- roster-workflow-author-command-v1.mjs 1.11.0：显式 new_bounded 指向已有问题时，以作者原样 expectedNewObservation、proof scope 和缺证据理由创建独立未解子项，编译 nextInvestigation/proofContract 编号；旧问题、旧证明范围、历史原答不覆盖。相同范围沿用原授权；缺意图或一父多义拒绝，不选单位/目标/收益。
- roster-workflow-read-role-v1.mjs：只对同绑定、确切 author_scope_new_question_required 的保存答做一次本地重验，不清计数、不重买答复；发布和事实审核仍保留。
- 消费入口：普通作者纠错、owner-criterion 包装、来源确认共享 author-command 投影；HTTP/Web/CLI 外层产品重验同 read-role；首次没有旧授权的 ordinary finish 不改。

## 工程证据

build/slice272-bounded-question-e252-cldZd0。真实 RED 已复现；原回复完整内容未改。外层 HTTP 自动重验已保存 evidence_ready，父问题保留，新子项 #5 仍 necessary_fact/无证据，后继 experiment_planner 已实际请求；没有 Native 执行、模型费用或 Plan 准出。成功前缀见 passed-prefix.json、after.json、request.json。

夹具错误依次为状态名 complete/evidence_ready、把 evidence 引用当 literal、比较内部包 hash 与发布正文 hash；已确认发布正文等于内部 value。补验又过度要求空 observation 必须报特定错误码，实际先被 Schema 拒绝；尚未完成负例结论与冷读，不声称全部工程验收通过。三轮与一次授权已用完，已通过异步问题请求仅余项一次，不继续真实 Daelaam。

## 并行对局

R1-DS r43、known-enemy r26 在同一时段分别遇 provider_response_stream_failed，均在发送后约15–17秒，无完整答/用量，不能推断免费；非额度错误。按已有网络恢复授权各原房恢复一次，wrapper 64240/64241，旧未知费用与动作保留。K3继续，Daybreak accepted 后排队。各真实状态读 matrix queue-status 和 battle-run→progress。

T27 5/6、P0–P6 3/7、T23 33/36；完整终局0/5，余272/248/249/250。不证明策略优越性。

## 2026-11-07 报告导出适配（E253，仅展示）

机机终局report使用agents.combinedUsage，旧PDF仅访问agent会失败；generate-ticket-23-match-evidence-pdf-v1.mjs已支持双方模型/合计用量，移除过时固定80元说明；新增--language=zh-CN --single-document --label=组名，优先boardScreenshot，取消公开理由38mm裁剪，补全部备选/预测/应对/重规划说明。只改报告脚本，不动对局运行或Plan。一次Node语法检查通过；尚无终局，未渲染/未声称PDF验收。PDF操作标记已成功一次，预计五份完整报告，后续不要重复标记。
