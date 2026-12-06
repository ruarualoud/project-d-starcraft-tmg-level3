# T23 / Slice 249 · F5 VISTA 策略程序工程交付

2026-11-11（北京时间）。**本项在下述有界适配范围内工程完成；尚无真实学习效果结论。** F6 四路产品整合、F7 真实策略效果仍待完成，四路完整准出仍为 0/4。

## 交付了什么

固定参考 AgenticEI/VISTA@62eab4e6c4d6b413a7a8d653fe6e9ba1f5c50486。12份核心文件共166958字节按 Git blob 原字节核对；SHA256及用途见 learning-flow-review-2026-11-10/original-sources/VISTA/source-manifest.json。未安装或执行原机器人依赖。

Meta 可以读取历史棋盘与PNG、指定已登记场景进行主动诊断、提交有父版本的策略程序、或保留并结束。工程负责来源、席位、状态、版本及执行身份。程序在正式 Planner 请求前执行当前棋盘观察、本席记忆检索和当前关系查询，正文与图片实际送入 Planner；Action 和 Native 继续使用原产品链路。

候选冻结后，通过已登记的独立场景、种子与对手资产进行自主配对评价。诊断结果不当作正式评价；持平保留原版本，失败候选也保存谱系。既有对局未加载实验候选。

```mermaid
flowchart LR
  A[历史轨迹与棋盘图片] --> B[Meta选择读取或主动探索]
  B --> C[同产品隔离分支执行与结果]
  C --> B
  B --> D[冻结策略程序与父版本]
  D --> E[独立配对评价矩阵]
  E --> F{严格改善}
  F -->|是| G[选择候选版本]
  F -->|否或证据不足| H[保留基线与候选历史]
  G --> B
  H --> B
  D --> I[观察/记忆/关系查询]
  I --> J[实际Planner及Action]
  J --> K[Native规则执行]
```

## 生产者、消费者与故障边界

|生产者|实际消费者|恢复与权限|
|---|---|---|
|Meta语义操作|vista-evolution-runtime-v1|先保存原回复；错误选择只交回当前操作，保留已有证据；连续三次无效操作停止|
|开发资料/诊断分支|vista-product-development-port-v1|Host绑定本席和开发源；结果先存操作记录，再交父流程；冷启不重做探索|
|冻结策略程序|vista-planner-policy-v1|只执行已声明的只读操作；状态/席位不匹配拒绝；工具的unknown不改写成事实|
|策略上下文、图片|live-flash-decision-port-v1、live-opponent-provider-stack-v1|可选port进入真实Planner请求；没有port的既有游戏不增加查询|
|独立评价矩阵|VISTA父流程|整矩阵保存后再选择；父级写入失败时复用完成结果，不重打两臂|

## 实际验收证据

1. **主链路5项通过**：build/ticket-23-slice-249-vista-engineering-v1/result.json。实际开发读图→主动探索→冻结→独立配对→保留基线→冷读。共3个隔离Native动作、4份对战Provider注入回复、0真实学习模型请求。候选Planner实际收到PNG、条件经验及查询回执。
2. **剩余恢复6项一次通过**：同目录 recovery/result.json。读取结果已保存/父级中断；探索结果已保存/父级中断；错误来源局部纠正与三次停止；评价完成/父级中断；发送结果未知不重复发送；任务点采用实际 spatialObservation.markers 绑定且Host来源不能被历史正文覆盖。新增Native为0，真实模型调用为0。
3. 已通过的F1–F4及主链路未重跑。故障注入使用新的隔离SQLite，旧对局不写入、不复制全量房间历史。

早期工程失败保留：开发探索席位误设；PNG缺少hash；记忆查询漏传gameId。前者为夹具问题，后两项已在产品适配器补齐，并沿实际Planner/Action/Native通过。最后收口还移除了未接真实主体合同的active_unit选择器，避免宣称可用却读不到对象；当前可选主体为本席场上单位。

## 与原版的差异及不能声称的结果

- 原版可演化任意Python Harness；本版是有界声明式策略程序，包含条件文字、记忆、只读查询顺序和技能阅读顺序建议。skillOrder目前是模型可见建议，不是Host强制改变Skill路由。
- 当前没有执行任意新工具代码、自由修改恢复代码或裁判Rules。主动探索从登记的产品场景和窗口开始，模型不能改隐藏评价场景或对手。
- 本次独立评价是一个动作窗口，得到持平保留；不是完整自主比赛、总体胜率提升，也不是原机器人论文指标复现。
- F4的状态特征仍是有限聚合量；F5加了当前棋盘图像，但不能据此声称模型已理解所有空间关系。
- F6需要把RW、RS、RMV、RH和两席轮流学习统一到产品入口；F7才发出真实学习请求并比较策略、成本和性能。

## 修改文件

新增 vista-planner-policy-v1.mjs、vista-evolution-runtime-v1.mjs、vista-product-development-port-v1.mjs；接入 live-flash-decision-port-v1.mjs、live-opponent-provider-stack-v1.mjs 和 slice249-product-branch-factory-v1.mjs。验证入口为 verify-slice249-vista-product-v1.mjs、verify-slice249-vista-recovery-v1.mjs。
