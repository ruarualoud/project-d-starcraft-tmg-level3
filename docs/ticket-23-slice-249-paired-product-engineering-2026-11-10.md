# Slice 249：配对分支与评价工程交付

Ticket 23 仍为 **33/36**，剩余 Slice 248、249、250。本次补齐的是复盘的执行基础；不等于五种学习方案已全部完成，不等于已证明策略提升。

## 本次可用能力

| 缺口 | 实现与实际证据 | 尚未证明 |
|---|---|---|
| 旧战史受到工程问题影响 | Host 按首次影响 revision 标记来源；未审计和受影响来源不得支持策略采纳；旧 V2 新执行和恢复读取都检查 | 旧战报2不能仅删掉异常动作就被视为干净战史 |
| 完整产品分支执行 | 同 Native 状态分别执行 Pass、真实历史移动意图；当前规则重新实例化完整队形，Preview/Apply/Replay 均通过 | 工程选择不是真实模型的策略比较；此次没有证明反制或整回合效果 |
| 固定比较条件 | 两臂同规则、地图、军表、冻结开局 Plan、初始状态和随机序列；候选资产独立路由至本席 | 当前模式不复制历史局中所有中途记忆/重规划，必须显式选 `fresh_memory_frozen_roster_plans`，不能称逐字复现旧决策 |
| 重启重复行动/付费 | 已落分支结果直接复用；Native 已落房而比较账本未收尾时，冷恢复从实际 revision 继续 | 不能推断服务商未返回正文的未知费用会自动消失；该状态仍由正式 Provider 恢复策略处理 |
| 独立评价 | 同祖先拒绝、开发样本拒绝、候选冻结、保留集隐藏、原生指标及“不确定”结果持久化 | 尚未使用真实独立场景证明某个候选更好；本次评价入口检查注入了 split 元数据，不能包装成真实保留集实验 |

## 实际单步流程

```mermaid
flowchart TD
  A[读取真实 known r112 状态与冻结开局 Plan] --> B[Host 冻结两臂资产和实验条件]
  B --> C[基准臂：正式菜单 Pass]
  C --> D[Native 提交、签名回放、保存结果]
  D --> E[注入调用方中断]
  E --> F[冷读取回结果，不重复决策或行动]
  F --> G[候选臂：历史移动意图绑定当前域]
  G --> H[当前规则重新计算路径及完整队形]
  H --> I[Native 提交、签名回放、比较落盘]
  I --> J[未审计来源：不能证明策略收益]
  D --> K[独立冷副本：保留已提交 Native，去掉比较完成记录]
  K --> L[真实产品冷挂载，读取 r1，0请求、0重放动作]
  J --> M[评价隔离检查与冷读，不发布 Skill]
```

### 两臂原生结果

来源：`repair-20261109-r1-known-enemy-a1` 的真实 r112，R2 Movement。两臂分别执行 1 个真实动作；均原生计分 0、在场 Supply 11、38 模型、9 单位。这些总量相同不表示走位无价值：本次只验收交接与执行，并未观察后续交战和计分。

候选臂使用的是该状态历史保存的移动**输入意图**，不是复用旧成功回执。当前域重新绑定、完整队形重新检验。源房与源状态文件没有修改。

随机配对曾暴露实际缺陷：原 HMAC 除局面外也含裁判 keyId，独立签名身份使同种子不同骰。现仅离线 `postgame_common_action_counter_v1` 使用固定机会序列；普通房间签名与封印不变。Native create/reveal 验证的 12 个相同序位结果为 `4,2,2,5,2,1,1,4,1,6,2,5`，篡改承诺拒绝。动作分歧后相同序位不等于相同语义事件，单个种子不是概率期望或胜率证明。

## 验证记录

1. [主工程门](../build/ticket-23-slice-249-paired-product-engineering-v1/result.json)：6 项通过。包含来源/泄漏拒绝、真实两臂、保存后调用方中断、冷读取回与终态幂等。
2. [评价交接余项](../build/ticket-23-slice-249-paired-product-engineering-v1/handoff-result.json)：4 项通过。包含 V2 新执行/缓存资格一致、Native 随机揭示、两臂已存但比较未存时续接、独立评价入口“不确定”落盘与冷读。评价 split 是明确的工程注入，不是真实保留集实验。
3. [Native 已提交边界](../build/ticket-23-slice-249-paired-product-engineering-v1/native-commit-recovery/result.json)：2 项通过。完整产品冷挂载后，模型请求 0、重复 Native 动作 0；Plan 身份、指标、回放与源文件保持。

本次新增真实模型请求 **0**，真实隔离游戏动作 **2**，源房写入 **0**。已过检查没有重跑。主门历史失败保留：一次随机身份实际缺陷、一次菜单假设、一次注入回复遗漏现有 PlanAssessment；后两项仅修夹具，未放宽正式合同。按已有“明确修复可补一次”的授权完成余项，不清失败或费用。

## 使用入口与边界

`scripts/run-slice249-product-comparison-v1.mjs config.json outputDir prepare|run-live|status|evaluate`

- `prepare` 保存明确场景、候选资产、对手资产、完成条件与评价指标，不调用模型。
- `run-live` 使用正式 Flash Planner/Action、完整空间查询、双席 HostedOpponent 与 Native 执行；每臂持久化。一次只有一个 Host 写同一输出目录；不同实验使用不同目录。无法确认提交时停止并保存原因，不自动重购未知答复。
- `status` 对保留集只输出公开状态；`evaluate` 为评估者内部入口，不把保留集细节交给提案者。
- `postgame-product-review-experiment-adapter-v1.mjs` 提供旧 V2 Room-backed 端口的结构适配。新执行和恢复都拒绝不合格来源；尚未证明完整旧 V2 discover→propose 与本适配器的真实模型全链运行。

实现主要在 `postgame-paired-product-runtime-v1.mjs`、`postgame-product-branch-executor-v1.mjs`、`postgame-paired-randomness-v1.mjs` 与 `scripts/support/slice249-product-branch-factory-v1.mjs`。既有双席 fixture 仅增加可选的按席冻结 Skill 输入，默认路由保留。

## 下一项

选择一个有明确可改变决策的真实候选，将其与原版放入同一完成窗口；随后在未用于候选设计的真实场景进行独立评价。候选若只总结“动作可执行”、或仍携带旧 unknown 的错误解释，应先保留为未验证观察，不能为跑完比较随意编造策略改动。正式 Web 画面同步、条件经验到下一代 Skill 的真实更新，以及五组多局复盘仍属 S249 剩余工作。

## 达拉姆看板

原四组看板现显示“达拉姆 · 修复版逐回合重跑”，指向 `retry-20261110-daelaam-rounds-v2`。保留旧版战报入口，并备份原 manifest/运行配置；只重启监控进程，未重启对局。30 秒刷新。看板路径：`build/systematic-repair-20261109/four-room-rewind/status.html`。
