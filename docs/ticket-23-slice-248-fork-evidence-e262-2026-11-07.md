# E262：恢复分支时保留完整对局证据

## 真实问题与影响
E260前缀分支再次启动时，浏览器驱动先判断entry.fork并重写actions.ndjson，再加载已有记录；此时actions仍为空，因此覆盖了前缀之后的报告索引。已知敌军房间实际r67没有回退，但索引降到24条。恢复中的在途动作又完成了r68。权威房间、原生两席轨迹、原截图、模型记录和费用都保留。

## 修复范围
仅调整scripts/run-ticket-23-slice-248-agent-agent-web-v1.mjs的执行顺序：先加载恢复目录已有actions，再决定是否第一次初始化fork前缀。没有改变规则、Planner、Plan、模型参数、游戏状态、费用或旧失败。空新前缀分支路径不变，复用E260已通过证据；本次覆盖实际attach/resume产品入口。

## 原件恢复
原前缀16行保留；r17–68共52行根据原生traceId/traceHash、signed journalHash/postStateHash、original截图绑定重建。公开决策字段直接取原生轨迹；没有重新调用模型或执行Native。每行标记evidenceRecovered，不声称恢复了原索引逐字节内容；回合字段注明来自签名动作/生命周期事件，并非重造历史状态。损坏索引保留为original-overwritten-index-before-restoration.ndjson。

## 验收
/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice248-fork-evidence-e262-9ZY8R1/result.json：实际HTTP服务＋浏览器--reconcile-only通过，68行索引逐字节保留，房间权威和Provider费用不变，0浏览器写请求、0模型、0Native。此次门只执行一次。reconstruction-evidence.json绑定52行来源和原截图；restoration-applied.json记录索引写回，原room.sqlite未改。

E261实际续行也已证明原DS r180→181移动→182结束激活，两条回执replay一致，见上一证据目录live-crossed-180.json。

## 当前
三场原房从DS182、K3 32、known68继续；K3 r32不完整Action只恢复一次，未知费用保留，网络监控不再重复该版本的恢复。最多3场，Daybreak新r13继续排队，Daelaam仍等E252余项许可。无实际DS额度耗尽，真实额度耗尽仍停所有模型。T27/S2725/6、P0–P6 3/7、T23/S24833/36，终局0/5，余272/248/249/250。
