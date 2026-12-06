# Ticket 27 / Slice 272 P4 首波部署与联合控点

两组都完成了声明的部署和移动，并在多个分支完成第 2 回合原生控点检查。r8 的四支 Marine 方案在部分分支拿到标记 3。两组均未找到同时控制标记 1 和 3 的见证，搜索上限用尽时还有未查分支。

| 观察 | r19 | r8 |
|---|---:|---:|
| 第 1 回合进入同一分支的 Marine | 2 支 | 4 支 |
| 完成声明动作并到原生控点检查的分支 | 6 | 6 |
| 控制标记 1 的分支 | 0 | 0 |
| 控制标记 3 的分支 | 0 | 3 |
| 两点同时控制的见证 | 0 | 0 |
| 已检查状态／原生动作尝试 | 100／99 | 100／99 |
| 到搜索上限时还有待查分支 | 4 | 7 |
| 同机并行实测单臂墙钟 | 598 秒 | 623 秒 |

## 实验和停点

- 沿用两份真实已验收军表、D6-1、Hold Position、同一凯瑞甘参考军表与 player1。工程预先把首波 Marine 均分给标记 1、3，规定第 1 回合按原顺序部署，第 2 回合各移动一次。分点和第 2 回合移动来自本次实验设计。对手只合法 pass 或做阶段选择。
- 两组首次正式产品工作流请求均因 Setup 尚未准备，在任何原生搜索前被拒绝，旧回执及输入修复停点保留。随后用错误回执提供的原生首轮准备合同，在隔离规则实验室把同一冻结快照推进到 start_of_round。实验室加载了与各自原产品工作流一致的真实规则运行时，首轮人口和激活由原生动作结算。
- 两臂的每个控点观察都沿同一状态父子链核对。r19 的 Marine 到标记 1 最近模型中心距仍为 5 英寸，r8 的两支对应单位为 8.652 和 5.099 英寸。任务规则要求 3 英寸底盘边距、同高度及视线同时成立。r8 第四支 Marine 在三条分支进入标记 3 的有效控制范围。控点回执未包含第 2 回合分数授予。
- 每臂仅尝试有限队形，仍有未查分支。分支数受同一搜索遍历影响，不能换算为成功率。这次观察能定位需重写的部署或移动假设。实战优劣、修订后是否更好、对手反制和伤亡均尚未测量。
- 短性能采样看到原生分支执行、合同序列化和哈希反复占据热点。该采样覆盖局部时段，无法估算端到端的改进幅度。本轮未修改搜索算法。

全程零模型调用、零真实开房。原军表与 Plan 保持只读，旧实验已有五份查证回执未重复执行。P0–P6 整体验收仍为 3/7。

- [原开局军表与人口对照](ticket-27-slice-272-p4-matched-opening-2026-11-21.md)
- [两组原生控点与坐标证据](../build/slice272-p4-joint-opening-ffScPR/paired-joint-check.json)
- [r19 实验单](../build/slice272-p4-joint-opening-ffScPR/r19-design.json) · [r8 实验单](../build/slice272-p4-joint-opening-ffScPR/r8-design.json)
- [r19 首次产品停点](../build/slice272-p4-joint-opening-ffScPR/r19-result.json) · [r8 首次产品停点](../build/slice272-p4-joint-opening-ffScPR/r8-result.json)
- [r19 完整原生回执](../build/slice272-p4-joint-opening-ffScPR/r19-joint-receipt.json.gz) · [r8 完整原生回执](../build/slice272-p4-joint-opening-ffScPR/r8-joint-receipt.json.gz)
- [计算时的短样本](../build/slice272-p4-joint-opening-ffScPR/active-cpu-sample.json)
