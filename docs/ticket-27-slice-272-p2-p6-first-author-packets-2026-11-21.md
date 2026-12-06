# T27 / S272 P2、P6：四组正式首轮作者请求

四份已保存的空表 r0 经正式 `POST /workflows/:id/run` 进入角色调度。产品写出真实的角色请求、系统指令、精确编码正文和回应合同。隔离传输端在发送前触发已有的暂停信号，无网络调用、无回复、无建房。

| 分组 | 地图 | 编码正文中的真实敌军单位 ID 数 | 编码正文字节 | 完整请求包 |
| --- | --- | ---: | ---: | --- |
| R1-DS | standard-d6-1 | 0 | 270,609 | [查看](../build/slice272-p6-current-matrix-ru1xvw/R1-DS/workspace/decision-product-journeys/decision-7192e0b6-fe51-461f-9523-82f7a8ec400b/4e3a2eda-e8a0-4ca8-8e63-ddcdf5ebfae2.json) |
| R1-known-enemy | standard-d6-1 | 8 | 375,338 | [查看](../build/slice272-p6-current-matrix-ru1xvw/R1-known-enemy/workspace/decision-product-journeys/decision-672a9af8-03d5-4859-a1c7-03b579b91f35/957e5233-82b4-40d0-9736-c3c0b1435cff.json) |
| R1-other-opponent | standard-d6-1 | 0 | 270,154 | [查看](../build/slice272-p6-current-matrix-ru1xvw/R1-other-opponent/workspace/decision-product-journeys/decision-2f6eff00-2ea3-48db-a570-cf85c8070c93/fa15218d-5eeb-4c14-b98d-21bfa4fb0c50.json) |
| R1-other-map | sc2_daybreak_v1 | 0 | 270,779 | [查看](../build/slice272-p6-current-matrix-ru1xvw/R1-other-map/workspace/decision-product-journeys/decision-982e75f3-c377-49bb-b9cf-b7118b9d75a6/647f032d-f23b-44bb-b643-ed2d27c0a483.json) |

## 首轮交付给作者

1. 事实从各组当前冻结场景取得。四组都收到可购买清单、2000 矿目标、带来源地址的计分回执和地图路线查询入口。三组在请求中绑定 Standard，同一任务的换图组绑定 Daybreak。路线仍需按选择查证。
2. 作者收到可修改空表和空 Plan。用户任务要求中文公开理由、单位和升级的用途、备选、路线、对手假设与反制，允许军表与 Plan 一起修改。真实事实来源、目录和决定字段在请求中保有各自结构。
3. 已知敌表组的全部 8 个实例身份进入正式编码正文。其余三组收到势力身份和明确标为假设的公开实验军队，编码正文里没有实际敌表的实例 ID。最初从编码字符串计数时多做了一次 JSON 转义，已用正文原值重算派生统计。请求原件逐字节保留。
4. 四组均完成发送前暂停与冷读。产品保留草案身份和已完成工具回执。冷读识别未发送请求并把同一作者工作单留在待执行状态，四组的回复和实际外发计数均为零。

## 本轮可见的分块与剩余验证

已知敌表的首轮正文比对应未知组多 104,729 字节。差额包含对手具体事实及相关本地证据的扩展，字节数本身不能证明无谓重复或策略代价。按编码后子树完全相同、单份至少 5,000 字节的条件检查，各组均未找到这样的重复块。请求的最大部分仍为角色分配、已登记原生证据、工具能力合同，其中一些事实描述可能存在粒度重叠，需按消费者核实再调整。

此门证明首轮真实产品请求、信息边界和安全冷续行。后续作者回复、主动查证、Teach 回交、正式军表／Plan 及策略效果待实际执行。P0–P6 整体仍为 3/7。

[核验索引和来源地址](../build/slice272-p6-current-matrix-ru1xvw/first-author-verification.json)
