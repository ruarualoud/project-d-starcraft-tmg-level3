# 独立对抗搜索路线

[从军表选模型、自由点位、搜索并确认行动](operable-table.zh-CN.md)

[波兰首轮双 2000 矿军表的录像、回放与验收](poland-r1.zh-CN.md) · [打开本地战桌](../../../apps/starcraft-tmg-battle-lab/search-replay.html)

当前整局路线见[固定军表的整局胜负搜索](full-match.zh-CN.md)及[军表输入、多表对抗与训练数据工期](full-match-roadmap.zh-CN.md)。下文记录已冻结的首期护甲窗口。

本树是 `codex/starcraft-adversarial-search`，基线 `ea0e75fe872e8b5a7613dc2b0a6e74ee1ebc6fd2`。新代码和产物全部在本外接盘任务目录。它不启动原 LLM/F7、人机房或 PPO，不使用付费模型，不发布，不提交或推送。

先看 [范围冻结](scope.zh-CN.md) 和 [实际验收报告](report.zh-CN.md)。实际 JSON 在本树 `build/adversarial-search-v4`。v1/v2 是工程尝试，v3 是已保留的未完成慢跑；均不能作为 v4 的通过证据。

本次选择 Raynor's Raiders 的单模型 Jim Raynor，与 Khalai 的单模型 Immortal + Shield Overcharge。Justice 左轮的两骰防御规格允许完整枚举 36 个原始骰面；守方转换失败护甲骰另开决策节点。本期效用仅判断这一攻击批次是否造成至少 2 点伤害。

## 已有断点的只读核对

工作目录为本工作树根。使用用户提供的 Node 24，不安装依赖。

```sh
NODE=/Users/rualoud/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node
$NODE scripts/adversarial-search/run.mjs
```

有同版本通过记录时，读取保存结果并检查当前源码身份。未完成的实验单元复用已保存 JSON；版本或预算不符时拒绝复用。不要为状态询问重跑主搜索。

需要主动重新验证原件时，以下命令在新 Node 进程内重放合法前缀、成功见证及权威签名提交；这是明确的重放操作，不是读取状态：

```sh
$NODE scripts/adversarial-search/replay.mjs
```

## 首次准备顺序

保留本任务父目录的 `frozen-inputs.public.json` 及其按 SHA256 复制的 15 份具名输入、父级兼容适配器、相邻 `portable-search-kit`。来源必须为固定 SHA `fce5678adc243940e28c4a09f1944566e21dc196`；禁止安装替代依赖或跨版本替换。

在没有当前版本已通过证据的新任务副本中：

```sh
$NODE scripts/adversarial-search/prepare.mjs
$NODE scripts/adversarial-search/freeze-sources.mjs
$NODE scripts/adversarial-search/prepare-opening.mjs
$NODE scripts/adversarial-search/native-oracle.mjs
$NODE scripts/adversarial-search/terminal-probe.mjs
$NODE scripts/adversarial-search/build-reverse.mjs
$NODE scripts/adversarial-search/delivery.mjs
$NODE scripts/adversarial-search/delivery.mjs --strong
$NODE scripts/adversarial-search/run-cli.mjs
$NODE scripts/adversarial-search/observe-storage.mjs
```

`observe-storage.mjs` 会等到验收 JSON 写入后结束；在另一个终端继续：

```sh
$NODE scripts/adversarial-search/run.mjs
$NODE scripts/adversarial-search/replay.mjs
$NODE scripts/adversarial-search/report.mjs
```

`run-cli.mjs` 实际调用固定上游 CLI，并记录耗时与峰值 RSS。它拒绝覆盖已有 `search.json`。这套命令不删除、清理或改签旧产物；如版本发生变化，应使用另一份独立任务副本，不在旧目录混写新身份。

开局配方在 `content/adversarial-search/entry-recipe-v1.json`：它只描述正式工厂初态之后的菜单选择、参数和已发生骰值，不含可直接冒充合法开局的中局状态。准备器每一步都重新查询当前 Native 菜单、实例化动作并执行。冷重放调用同一个配方消费者，并逐步核对保存动作、事件和后态。

## 实现边界

- `adapter.mjs` 导出同步 `createHost()`，实现 PORT 的全部方法。每个 Host 独立创建 Native 和 Authority，不访问生产可变房间。
- `native-context.mjs` 只组装现有原生消费者与权威引擎，复用现有元数据归一化；不写战斗、支付、反应或得分规则。447 个静态 Native 依赖和父级兼容器逐件验 SHA256。
- 完整规则态保存在 `opening.json`。分支采用通用无损 JSON 增量：所有改变/新增字段和删除都保留，基底按完整内容摘要绑定。每条边都核对增量还原与完整 Native 后态完全相等。未用骰值和日志差异仍使状态不同；没有行为抽象或血量/坐标合并。
- 合法菜单直接来自 Native。只完整展开有限 const/enum/有限索引数组；坐标、路径和其它未覆盖参数令 `complete=false`。随机规格来自 Native，逐个 D6 原始向量权重为 1，分母为 `6^count`；零骰仅有一个 1/1 强制结果。
- 反推只由实际正向见证生成候选义务，不能删掉正向合法行动。未知、预算和时域不足保持区间。
- 工程提交与搜索分支独立；工程显式确认不代表用户 UI 点击。所有产物保持 `trainingTruth:false`、`productionPromoted:false`。

完整比赛胜利搜索、开局分布、更多地图/阵容、连续几何完备性、跨回合最强对手、PPO/MCTS 训练及生产部署都在本期已验收范围之外。
