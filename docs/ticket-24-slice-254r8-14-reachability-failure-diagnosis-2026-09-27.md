# Ticket 24 / Slice 254-R8-14 — 七项可达失败精确归因

本次只在既有 75 个地图×官方部署几何审计中，定向复查原报 `SEMANTIC_RULES_REACHABILITY_FAILED` 的 7 项。旧报告自哈希验证通过；重新加载的是同一冻结官方来源，`sourceHashes` 与旧报告相同；没有下载或刷新数据。诊断报告为 `build/ticket-24-slice-254r8-14-semantic-task-coverage-v1/reachability-diagnostic.json`，Hash `736f5ac982006b426f79d557dab054f034f72533070a66e517fd1ea0eaabaf3b`。运行仍以 exit 1 如实表示 7/7 未通过，不是脚本异常。此前启动的全 75 项重算因成本过高在写新报告前取消（exit 130）；原 47/75 基线未被覆盖。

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

另 21 项是官方任务标记直接压入语义不可通过区，需要逐图核对官方标记坐标与艺术轮廓；若桌面转化图确有冲突，则重绘并同步碰撞层。20 图正式准出仍需全部可选部署/任务几何、真实 Room/Rules 加载和视觉签收；5 张 Grand 仍缺冻结同规模任务/部署卡。当前这一步只产生精确诊断，不增加通过数：**47/75**。
