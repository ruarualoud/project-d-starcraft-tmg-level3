# Ticket 24 / Slice 254-R8-14 — 七项可达失败精确归因

本次只在既有 75 个地图×官方部署几何审计中，定向复查原报 `SEMANTIC_RULES_REACHABILITY_FAILED` 的 7 项。旧报告自哈希验证通过；重新加载的是同一冻结官方来源，`sourceHashes` 与旧报告相同；没有下载或刷新数据。最新只读诊断报告为 `build/ticket-24-slice-254r8-14-semantic-task-coverage-v1/reachability-diagnostic.json`，Hash `323f2aeaef9d8bde6f92532d00fe711a35161871e8fc298e0f809931e110f7c7`。运行仍以 exit 1 如实表示 7/7 未通过，不是脚本异常。此前启动的全 75 项重算因成本过高在写新报告前取消（exit 130）；原 47/75 基线未被覆盖。

| 地图 | 部署 | 失败的硬条件 |
| --- | --- | --- |
| Andromeda | Proving Grounds | player1 入口没有任一当前底盘见证；双方不连通；player1 到所有 5 个标记和 4 个区域目标不可达 |
| Andromeda | Breach | 至少一侧无入口见证；双方不连通；两侧到所有标记和区域目标不可达 |
| Antiga Shipyard | Proving Grounds | 同 Andromeda 的 player1 全域失败 |
| Antiga Shipyard | Breach | 同 Andromeda 的两侧全域失败 |
| Antiga Shipyard | Typhoon | 两侧虽各有入口见证但互不连通；player2 到所有标记和区域目标不可达 |
| Daybreak | Breach | 两侧可进、互通；只有双方到 marker 4 不可达 |
| Daybreak | Typhoon | 两侧可进、互通；只有双方到 marker 3 不可达 |

因此这 7 项不是同一种错误：前五项应先核对官方部署边段与美术轮廓上的入口、阻挡/高地及坡道门，若存在实际通道，修正同版美术与语义边界；若没有，必须编辑桌面转化图形成合法通道，不能挪动官方部署线或伪造可达。Daybreak 两项则定位到指定标记附近的孤岛/坡道或底盘净空，先对标记周围图像与规则格做叠加，再做局部地形修正。不能把目标从 Rules 里删掉、把大底盘无法通过当普遍硬失败，或降低“至少一种当前底盘可达”的合同。

第二轮诊断保留了每种底盘、每侧、每个失败目标的失败码，以及坡道两端是否位于该侧实际可达集合；它只作为失败回执，不改变验收判定或证书哈希。以 32 mm 底盘为例，Andromeda 的 Proving Grounds 中 player1 **0/10** 个坡道可达、Breach 双方 **0/10**；Antiga Shipyard 的 Proving Grounds 中 player1 **0/14**、Breach 双方 **0/14**、Typhoon 中 player2 **0/14**。这与整侧目标失败相符。Daybreak 的两个指定计分点在语义高地上；相关的 `ramp_pnc_south` 和 `ramp_pse2_north` 虽可配对为坡道，但 Breach 双方到这两个坡道均不可达，Typhoon 到东南坡道也均不可达。因此“坡道可配对”不等于“部署后能走到坡道”。曾尝试用一个合成测试证明高地路径漏算，但合成案例原本就可达，已删除，**不能将验收器误判当作已证根因**。Daybreak 的西南坡道标在图像下边缘附近，而可见的坡道/平台连接并不在该位置；应以美术与语义同步修正坡道/平台轮廓后复测，而不是改可达门槛。

另 21 项是官方任务标记直接压入语义不可通过区，需要逐图核对官方标记坐标与艺术轮廓；若桌面转化图确有冲突，则重绘并同步碰撞层。20 图正式准出仍需全部可选部署/任务几何、真实 Room/Rules 加载和视觉签收；5 张 Grand 仍缺冻结同规模任务/部署卡。当前这一步只产生精确诊断，不增加通过数：**47/75**。
