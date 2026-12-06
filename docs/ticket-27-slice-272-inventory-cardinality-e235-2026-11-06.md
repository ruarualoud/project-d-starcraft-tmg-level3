# E235：具名单位数量被错当全军数量

Ticket27/Slice272；P0–P6 3/7、T27 5/6、T23 33/36不变。原未知表工作流r9，旧A2/B2/C/D不动。

## 失败与归属

r8后作者把摘要写为“共9单位——Marine小×4…”，r9抽取仍输出subject=roster, field=unitCount, expected=4，Host错拿全军9比较。源审计与军表没错，错误由模型抽取与Host未区分明确子集主语共同导致；不能要求作者继续重写正确策略。安全SIGTERM排空PID98595后修复，原记录和费用保留。

## 唯一实现与消费边界

- roster-inventory-claims-v1.mjs：精确名称/规模×数量语法，依照当前Native recordKey和composition计数；原quote、模型数量和Plan不变，派生结果保存memberPointers。只处理unitCount，不推断模型数、升级或伤亡。未知/复杂语法仍用原处理，不能宣称解决所有语义歧义。
- 同一projectRosterInventoryClaimsV1由首次、纠错、原回复重消费共用；合同说明与比较版本更新至7。
- roster-decision-product-journey-v1.mjs：原未汇合库存检查若命中已修正子集语法，且Native/Plan引用当前一致，自动通过已有reinterpret_inventory_claims入口消费旧答；父级已汇合、正在dispatch、已用版本7均不自动重判。
- 无Web/CLI特殊旁路、无军表/Plan手工修补、无新审核角色。

## 证据

目录：/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-inventory-cardinality-e235-Q0Fd6m

- red.json：实际保存请求/回复复现requires_revision（4对9）。
- green.json：3项通过，正确子集计数、错误子集/全军仍拦截、不同类型/规模按Native计数；0Provider/Native。
- product.json：2项通过，HTTP run自动重用旧答并父级汇合；冷读保留原军表/Plan/费用/历史，原工作流字节不变。

原工作流以plain resume续行PID17312，日志build/slice272-unknown-product-e235-resume.log。真实准出需另读后继结果；工程通过不代表策略改善。

## 真实结果

原workflow以同产品恢复，r9 ready_for_release，PID17312 exit0，无活动/阻塞工作；库存比较version7 supported、父级已汇合。没有Plan10，没有重买作者抽取答；最终仍同2000矿120气9单位军表。保留策略效果未证、未开局边界。
