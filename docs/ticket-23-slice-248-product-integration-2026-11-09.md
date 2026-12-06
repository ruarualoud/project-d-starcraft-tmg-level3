# T23/S248 · 独立 Web 产品集成验收（2026-11-09）

用户目标：沿用已有前端入口，将手写军表、当前 P0–P6 Plan、人人／人机房间及浮动副官接为一个产品，真实用户视角验收后交付。

## 接口与责任

|生产者|消费者|约束／验收|
|---|---|---|
|现有 ArmyList 页面|产品 room host → 官方 Standard room factory|只传单位、规模、升级、卡牌选择；Host 由冻结 catalogue 绑定记录，Native 审计，不接收前端成本或规则结论|
|P0–P6 已发布草案|roster-planning-product-module.launchDecisionWorkflowRoom → 同一 room host|原 Plan/军表/地图准出不变，增加用户选择的模式；不复制旧 Plan 当新结果|
|开局模式|共享 hosted opponent runtime + 当前 live provider stack|人人不挂模型；人机仅 player2 自动运行；人类席位不得被自动操作|
|房间权威投影／席位|既有 companion product module + SQLite + secure Worker|同席可读、敌方私有不可读；副官不修改房间；真实回复，不用验收占位符|
|现有 Web 面板|统一同源 HTTP 路由|写表、创建、部署、移动、射击/近战、分伤、HP、标记、计分、邀请和副官逐项页面验收及截图|

## 范围与验证

不改规则、策略 prompt、现有实验原房及已通过证据。新增产品集成验收由用户明确要求。先通过真实工厂/HTTP/持久化路径，Provider 只在工程门之后连接；只验证受影响路径一次。手写军表允许合法未满分，不将未花资源误作非法。当前官方工厂只支持 Standard 2000/Hold Position 的事实需在 UI 如实标示，不能把未支持配置静默改为此配置。

实现／工程路径／浏览器真实产物分别记录，未完成不得宣称可交付。T23仍33/36，T27仍5/6，P0–P6仍3/7。
