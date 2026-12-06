# P6 新鲜真实生成：启动准备

状态：**输入准备完成，未启动工作流，未联网，未读取凭据。** 上轮隔离工程交付已通过；尚未得到本轮真实模型联网启动确认。准备文件不是生成结果，不增加正式Plan数量。

## 已核对的实际入口

`scripts/run-slice272-product-generation-v645.mjs` 经 `createRosterPlanningProductModuleV1` 调用与Web/App相同的 `/starcraft-tmg-level3/roster-planning/v1/workflows`：创建→run→状态观察。没有另写Teach循环、注入结果或历史Plan导入。新运行不传 `--resume` 或任何旧轮恢复参数。

- **A / fixed**：仅复制现有合法军表的 `candidateInput`，9支单位、目标2000；Plan从头生成，不能带旧Plan或隔离接受包。
- **B / editable**：请求不携带candidateInput，从空表联合形成军表和Plan；不能把中间低分表当最终结果。
- 两者均Terran Armed Forces对Kerrigan's Swarm、Standard、2000分、open_roster。
- 冻结地图：Official TMG `standard-d6-1`、54×36寸，配置含43个语义区域。该数字是配置区域数，不等于原生编译后的地形元素数，也不代表本轮重新验收地图。
- 冻结数据仍使用既有source lock及原缓存；不下载更新。

准备包：`build/slice272-fresh-production-preparation-c12-20261028/`：

1. `launch-manifest.json`：明确入口、源路径、模型公开配置、步骤及证据要求。
2. `fixed-generation-input.json`：现有军表的精确candidateInput，不含旧Plan。
3. `editable-generation-input.json`：空表生成的产品请求。

当前启动器自己构造这两类输入，尚不读取本准备包。授权启动时须将实际 `generation-input.json` 与对应准备输入逐值比较；若固定种子已改变，停止解释差异，不悄悄替换，也不修改旧工作流。准备包用于固定本轮意图，不引入第二套生成实现。

## 模型和运行边界

本机公开配置为 `deepseek-flash`，profile `starcraft-tmg.roster-teach.deepseek-v4-1-flash.v2` / `2026.09.25-roster-teach.2`；temperature0、top_p1、输出上限32768、单请求传输上限240000ms。这里只核对已有配置，未联网确认型号当前可用，也未声称它是最新版本。不得擅自切到旧试验的600秒profile或换模型。

启动后保留实际用量和费用；未知费用保持未知。网络故障、格式错误、工具错误和策略证据不足仍走各自产品恢复流程。相同审核循环不收敛时停下归因，不无限追加轮数或清失败历史。

本轮不执行命令；取得联网确认后使用现有入口的新运行模式。不要重跑已通过的离线验收，也不要启动旧A–F、B/209、E7Jbhw或对局。C–F扩展条件和最终对局矩阵仍属于原目标，未被这份A/B准备取代。

## 验收看什么

真实模型从初步目标形成表与Plan，经工具证据、Teach、明确取舍、联合提交和受影响审核，最终由同产品accept交付。逐步保存脱敏prompt、公开回复、工具原件、修改前后与理由、失败自动恢复及人工干预。达到2000分只是机械条件，不是策略优势；无必要工程未知、完整论证和与旧版比较仍须实际证明。

上轮离线成果只证明工程连接，不导入正式Plan、Skill、对局记忆或训练材料。`harnessLoopUsed=true`，targetGames=StarCraft；本轮仅只读核对入口与保存准备输入，harnessToolsCalled/真实模型/Native/生产工作流创建均0，trainingTruth=false。没有UI验证或策略效果新增结论。若实际输入或来源不符，应拒绝按此准备包启动。
