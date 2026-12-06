# C/D 当前预算修订及 C 双模型对照

T27/S272，2026-11-04。当前仍在执行，本文不是最终验收报告。

## 对照输入

C固定起点是已验收的r21、2000矿/170气、Native气限额200；Terran Armed Forces对Zerg Swarm，地图/任务/Skill/已有Plan相同。原件及旧验收保持。两个隔离修订副本仅选择不同外部Provider；不从头写表，不复制旧acceptance，也不互相借用本轮补卡结果。

- DS：`/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-resource-author-c28-hRrUeR`。已实际170→195气并联合提交r22；随后请求保留剩余5气，被未满资源目标拦住，另有旧作者选择缺当前Plan引用，已保留三轮失败并停止。只证明有改表推进，未完成。
- K3：`/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-resource-author-c28-9CK6an`。从相同r21开始，已通过同源字节核对和产品注册，当前真实执行中。
- D：`/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-provider-convergence-e158-zB9Dje/kimi`，沿已保存方法继续；首臂256/256不重算，替代臂尚未完成。DS49读进度接缝仍单独保留，不冒称双模型已过。

## 本次入口改动

`scripts/run-slice272-product-generation-v645.mjs`增加显式Provider选择和恢复时Provider一致性检查。K3复用已有Kimi Code CLI适配器，每个真实请求沿Product生成的原prompt/原返回合同；没有另写角色、工具、事实或验收器。默认DS行为保留。

已有E152同Product/冷恢复3/3和E175预算门复用，不重跑。新增入口只做一次零Provider的真实产品注册与同源核对：`build/e176-c-provider-binding.json`。K3每次调用记录在隔离目录kimi-call-*，不直接请求K3 API。当前规则源码未改变，运行中的D不需要重建。

## 后续准出

当前要求下C/D完成合法满资源军表、同步Plan和必要审核后，才全新生成A2/B2。比较各路最终卡片/单位变动、Plan目的与取舍、失败及恢复、实际Provider用量；不以字数或更贵视为策略更优。历史正式3/7；T27 5/6、T23 33/36；关联余272/248/249/250。

## K3初始化纠正

首个支线jSxo4r因新增CLI重复创建适配器目录而EEXIST，0模型调用，没有产出被丢弃。旧失败保留；不能称为成功恢复原pending。只修目录所有权后，实际Kimi初始化/关闭0调用检查通过（build/slice272-kimi-startup-e176-LLcM4g/result.json）。9CK6an从同一原C r21继续，已真实发送模型。原军表与Plan均复用，无旧验收导入或DS补卡结果导入。

## E177 用户最新要求覆盖

上文“满资源”只保留为历史要求。当前气是上限，允许理由充分地保留；不能因此忽略有益且不挤掉现有配置的追加卡。DS r22 已原生合法追加 Orbital Command 到195气；K3独立r21保留170正在审核。E177局部2/2、同Product3/3已通过。真实续行又发现旧纠错提示未同步，E178修复中；见 resource-policy-e177 报告，尚未新增正式验收。
