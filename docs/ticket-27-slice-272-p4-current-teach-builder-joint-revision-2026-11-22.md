# Ticket 27 / Slice 272 / P4 当前 Teach 提案到军表与 Plan 联合提交

通过同一个 r1 隔离产品工作流，Codex 按候选作者实际收到的 Prompt 代作两次结构化回应。第一次只请求读取，第二次使用实际返回的值作出有条件的军表与 Plan 选择。真正消费的是产品角色执行器、Builder、提交与冷读。零付费模型、零建房。

## 实际顺序

1. 读取同一 r1 Teach 保存的局部质疑。原军表为一支小编制 Marine，160 矿、0 气。原 Plan 只安排尝试第一条争点路线。
2. 在本轮可见的预算候选目录中选择两个均为 680 矿的候选，按实际编号和指针读取二者。候选 3 包含两支小编制 Marine、一支小编制 Marauder 和一支小编制 Medic；候选 6 包含一支小编制 Marine、一支大编制 Marauder 和一支小编制 Medic。实际地区可达、火力收益和对局得分未测量。
3. 模拟作者选择候选 3。采用 Teach 的路线需核对这一点，保留第二支独立 Marine 作备选角度。取舍是减小 Marauder 编制，如果反装甲更关键或只存在一条合法争点路线则重新比较。路线未获证据前，保留预备并不预填未来得分。
4. 作者提交的是已经读过的候选引用和 Plan 改动。产品解析原始 Builder 来源，重新审计并在同一个提交事件里保存 r2 军表及 Plan v2。冷读核对候选身份、Plan、矿气、提交原件和旧记录。

| 内容 | r1 | r2 |
| --- | --- | --- |
| 军表 | 1 支小编制 Marine | 2 支小编制 Marine、1 支小编制 Marauder、1 支小编制 Medic |
| 预算 | 160 矿、0 气 | 680 矿、0 气，仍差 1320 矿 |
| 争点计划 | 核对首条路线 | 先核对首条路线，阻塞时按可达证据切换第二支 Marine 的角度 |
| 其他用途 | 尚未购买 | Marauder 条件性反装甲，Medic 支持已确认的争点投入 |
| 证据状态 | 未来路线和分数待查 | 明确保留未知，军表通过中间草案审计，整稿未发布 |

通过两个有效的测试回复完成这一条证据链。两处测试夹具先后读错地址字段和 Teach 的引用编号。其中第一次没有产生有效回复，第二次保留了两条成功读取，只补提交。原产品逻辑保持原样，隔离断点和失败证据已保存。此项证明可证据驱动地提交军表和 Plan，当前选择属于离线示例，真实模型取舍、独立策略比较、正式军表终审和对局仍待。P0–P6 整体验收维持 3/7。

- [实际首个作者 Prompt 与读取回应](../build/slice272-p6-current-egress-9YixiR/author-1.public.json)
- [实际读回后的作者 Prompt 与提交回应](../build/slice272-p6-current-egress-lNiIkL/author-2.public.json)
- [军表与 Plan 前后值、两套候选、Builder 与提交回执](../build/slice272-p6-current-egress-lNiIkL/joint-revision-public.json)
- [冷读验收](../build/slice272-p6-current-egress-lNiIkL/verification.json)
- [第一处夹具停点](../build/slice272-p6-current-egress-GG7sEG/verification.json) · [已读两套候选后的夹具停点](../build/slice272-p6-current-egress-9YixiR/verification.json)
