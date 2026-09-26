# Ticket 24 / Slice 254-R8-14 — 官方标记与美术地形冲突清单

对上一份已核 hash 的 75 组合报告，仅重走 21 个 `MISSION_MARKER_IMPASSABLE_OVERLAP` 项。冻结官方任务/部署来源未刷新；新报告 `build/ticket-24-slice-254r8-14-semantic-task-coverage-v1/marker-diagnostic.json`，Hash `77693289e850c6c2e7fce568457822a6b6404d06bcc3ff114e59049fa8bb50fc`。exit 1 表示 21/21 仍拒绝，不是工具异常。其余 47/75 原通过结果不重跑、不重写。

21 项聚合为 **10 个独立的官方坐标 × 美术区域冲突**，跨 7 张图：

| 地图 | 官方坐标（英寸） | 命中美术语义区 | 失败部署数 |
| --- | --- | --- | ---: |
| Lost Temple | (36,12) | south_lake_system | 1 |
| Lost Temple | (18,24) | northwest_water_system | 1 |
| Cloud Kingdom | (42,24) | cloud_east_system | 2 |
| Cloud Kingdom | (18,30) | cloud_centre_west_inlet | 1 |
| Cloud Kingdom | (6,30) | cloud_west_system | 1 |
| Heartbreak Ridge | (6,18) | rockwall_plateau_west_ring_3 | 2 |
| Match Point | (18,18) | centre_boulder_ring | 4 |
| Ohana | (18,18) | grove_centre | 4 |
| Tau Cross | (36,6) | river_south_arm | 1 |
| Xel'Naga Caverns | (18,18) | water_center_diamond | 4 |

每项回执保留官方坐标、归一化坐标、原图像素、命中的 `regionId`/`semanticClass`/精确 0.25in 格及当前图资产路径，可直接裁图复核。可见的 Lost Temple v4 在两个点确有水面；不能只改 `impassable` 标志，也不能移动官方标记。应逐点做同一版本的美术地貌与规则轮廓编辑，并按当前及相关部署复验；尤其 Cloud Kingdom 三处空域桥接、三张中心障碍图的任务控制区，需保留原图身份和对称/计分公平性。此片仅把 21 个错误压缩为 10 个可编辑地貌问题，未修任何地貌、未增加通过数。另 7 项可达失败见同目录可达诊断；Grand 5 图仍是无同规模官方任务/部署卡的预览集。
