# Ticket 27 / Slice 272 / P2–P4 当前草案的 Teach 事实与作者回交

本轮用隔离测试回复验证新产品链路。原生规则查询、现行调度器、角色执行器、保存与重新打开以及实际 Prompt 组装来自产品。当前样本是前一轮从空表生成的 r1／Plan v1，一支 160 矿 Marine。策略质量和正式成品等待真实生成。

## 发现与修复

上轮实际首个 Teach 请求在当前草案的计分和 Supply 回执发布前组装，因此没有这两项事实。冷打开时回执已经出版，确实看到不同正文。这是同草案直接依赖和不相关并行查询混排造成的时序问题。

正式调度现在只持有尚未发送的首个战略 Teach，直到计分与当前供给快照都已进入可读目录且匹配当前军表、规则、地图和场景。请求投影与调度共用同一个选源器；不相关的工作未列入持有集合。仅修订 Plan 可复用同一事实，另图、另军表或不可读来源不得复用。已有调用和恢复中的请求使用留存原件。

## 可复核步骤

| 步骤 | 隔离产品的实际结果 |
| --- | --- |
| 缺当期计分 | 保留 r0 的计分记录和 r1 的可用池记录，移开隔离副本的 r1 计分回执。Teach 工作单被持有，进入角色请求为 0。 |
| 两项就绪 | 还原同一份已保存的原生计分回执。首个 Teach 读到 Hold Position 的起始 Supply 6、每回合 +2，同时收到 Setup 里尚未初始化的可用池 0。 |
| 局部质疑 | 注入一条可检验的路线质疑。产品先按当前计划路径读取 scoreRoute 原件并保存补读停点，后续复用该读回，保存 1 份正式角色提案。 |
| 作者回交 | 原产品阶段调度从该提案生成当前 r1 作者工作单。正式作者执行器的待发 Prompt 中，提案正文与刚保存的 Teach 提案哈希一致，军表和 Plan 绑定保持一致。 |

初次夹具把 Supply 按标量读取，实际 Native 返回分侧的池对象，已改为核对 `player1.available`。Teach 的第一次提交因指定路线段需要补读而进入 `needs_model_choice`，使用保存断点正常续行，未伪造读取。作者侧停在发出前。零真实模型、零外部发送、零建房。已有战略判断是否更好、作者会不会采纳、Teach 触发的第二次军表/Plan 提交、正式军表终审仍待。整体验收为 3/7。

- [缺件与补读、保存提案的原件](../build/slice272-p6-current-egress-29yGgv/verification.json)
- [实际 Teach Prompt、测试回复、提案和作者入队](../build/slice272-p6-current-egress-29yGgv/teach-and-author-handoff.public.json)
- [作者完整脱敏待发 Prompt](../build/slice272-p6-current-egress-zqTCVr/author-current-teach-request.public.json) · [作者收到提案的校验](../build/slice272-p6-current-egress-zqTCVr/verification.json)
- [同源复用和错误来源兼容性检查](../build/slice272-p6-current-egress-i4q8rB/scope-compatibility.json)
