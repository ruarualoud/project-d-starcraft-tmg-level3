# StarCraft 工作树

## 开始工作

- 当前任务先读 CURRENT_WORK.md，优先用 scripts/inspect-development-context.mjs；状态源为 coordination/current-development.json。
- 自动续行、停点或状态询问用 `npm run context:read -- --status`。已知目标编号时加 `--goal`，先核对与当前执行项的关系。
- 开始新子项或从失败恢复，遵循 docs/development/workbench.md 的「每个子项怎么做」。该页也提供限量读取、验收断点和更新入口。
- 新代码留在本工作树；其他工作树、根目录旧规则与导入项目作为只读依赖。保留无关工作区修改。

## 按任务读取

- Wave3数据/规则/工具更新：docs/development/wave3/README.md；逐项执行 coordination/wave3/implementation-plan.json，只读当前子项材料。
- 军表/Plan/Teach 改动：docs/ticket-27-slice-272-decision-workflow-subprojects-v1-2026-10-19.md。旧运行仅作证据，恢复对象取当前状态与用户授权。
- 新角色、字段、调度或恢复：docs/ticket-27-slice-272-engineering-first-role-dataflow-v1-2026-10-29.md。真实请求前，用产品工厂走受影响交接与冷恢复。
- 工具改动及完成声明：docs/ticket-27-slice-272-implementation-standard-2026-11-04.md。逐入口覆盖；工程、真实产出和策略效果分别报告。
- Kimi/其他工作树协作仅在用户当前明确授权时启用，使用对应 coordination/slices 清单；当前禁止新代理/K3。

## 产品边界

- 唯一权威变更顺序：createEnvelope → legalSpace → preview → apply → replay。
- 模型选择语义；Host 绑定参数与状态；Rules/Referee 决定事实。Skill、角色、记忆不能覆盖规则。
- Tutor/Commentator/Companion 只读；Opponent 按房间配置的确认策略执行合法候选。
- trainingTruth 默认为 false；泄漏、来源、回放及晋升按各自适用范围验收。
- DSH 仅用于离线 Skill 生成。

## 验证与记录

- 继承根 AGENTS.md 的权限边界；暂停始终保持。已通过验证仅在本次改动确实影响它时补验。
- 本次新增验证须对应具体反例或用户要求的交付；使用实际产品工厂、已保存回复及来源。
- 写当前状态用 update-development-context.mjs；历史进具名报告。TASKS 用短条目链接结果，原子更新；新持久知识才写 PROJECT_MEMORY。
- 遵守用户三轮停止与已明确授予的定点补验规则；不换名字清零。
- Git 提交、推送以用户当前明确指令为准；本轮不提交、不推送。
