# R1-DS r299：余额被误判为动作成本

归属 T23/S248。相关共享消费者为 `live-flash-decision-port-v1.mjs` 的 Planner 与 Action 资源叙述检查及已付费回复本地重验；Web/CLI 的在线 Agent 共用该端口。没有修改 Rules、资源数值、地图或模型策略。

## 原因与改动

真实回复选择 Queen 的 Domineering Presence，正确描述 effectiveResourceCost=1 BM，付款后剩0 BM。`falseFreeResourceClaim` 将裸数字“0 BM”一律按免费断言处理，导致三份完整回复都被拒绝。不是网络中断、额度不足或模型不懂成本。

修复区分余额／可用量／减免与实际成本；只有裸数量适用该区分，明确“pays 0 BM”等错误成本仍拦截。Planner/Action 两个本地归一化版本同时更新，原付费答通过生产 `decide` 自动消费，无须要求模型重新表述。旧失败、纠错计数、费用和原答保留。

## 针对性证据

`build/systematic-repair-20261110/r299-resource-balance`：

- `red-result.json`：原真实回复复现误拦。
- `green-result.json` 的已过部分：真实表达通过，中英文余额／减免与真正错误成本反例正确区分。
- 首产品夹具漏传 LegalSpace 绑定，补入原保存身份后外层 `decide` 实际到达 Action 请求边界；没有改正确的产品绑定门。
- 第二夹具把注册了下一请求的调用数误要求完全不变，导致最后断言失败；旧费用和token实际未变。未重演消费，只从保存SQLite冷读完成余项，`cold-result.json` passed。隔离测试拦截了下一请求，真实模型费用0、原房写入0。
- 原房恢复记录 `pre-resume-run.json`、`resume.log` 与 `rollout.json`。真实 r299 已读取原付费 Planner，进入并完成 Action 回复；动作最终 Apply 进度由现有监控记录，不把请求完成冒称棋盘已推进。

这是一处已复现的确定性误拦修复；没有重跑已通过的地图、写表、旧 r270 或其它资源检查。副作用范围仅资源文本解释及保存答按新版本本地复用。源文件还有既有未提交改动，本记录不将它们计入本次 diff。

## 同时观察到的独立停止

达拉姆在第5回合收尾 r447 后报告 `TERMINAL_EXPORT_DECISION_HISTORY_INCOMPLETE`。当前证据为导出读取完整决策历史失败，不能认定记录已经丢失，不能据停止前 manifest 冒称正式终局导出成功。没有盲目重启或补造历史，后继单独修复导出读取边界。known-enemy 本轮原本仍运行；其动作边界加载修复后继续原房，非回到开局。Daybreak 在现有动作完成边界加载。
