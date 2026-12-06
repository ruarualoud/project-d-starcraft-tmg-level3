# C30：候选合法性归属与剩余气体可选项事实

## 最新实际结果：B r8未过，C保留审查通过，D作者重新选候选

- **B40183已自然退出**，同FQEHDv真实提交r8，draft `535b9d3dd57de28f9ab1abdc6f5a85c0d78e631d9dce28d6f5a068815ee1774c`，作者结果 `b8cbd489…`、回执 `e61def57…`。表仍2000矿/150气。已真正读取六类未选卡、纠正“追加必改变矿物”部分前提，但仍没有审计实际追加候选，以“条件性收益/无证据更优”保留，并将Academy的`slots.Support=2`写成“需Support槽2”。原文确为提供槽位字段；不能接受这个混淆。r6/r7/r8连续三次资源修订未收敛，**不追加同类付费循环、不放行r8**，不把列举备选等同有效机会成本分析。当前剩余是作者/评价器语义质量问题；传输是否收到清单已在真实请求确认，不能再归咎于未传菜单。
- **C40169原目录继续**，r14/2000矿145气。保留审核结果 `eb35cafb…` 的tradeoff/premises/scope三项supported、无必要未解，实际允许不强迫重做已非法替代的实验；不代表证明三Medic最优。全局域审查仍有地图Round2到达必要事实、损耗后果及量化主张选择要处理，不能称完整Plan通过。约event4077，最新状态需探活。
- **D40176原目录继续**，r18/1720矿65气。策略作者结果 `6459e9ae…` 已实际拒绝旧TechLab换卡，选择保留Proxy、移除一支Marine后的新基线，并授权一次预算分支查询。该选择由作者作出，非Host或参数修复器代选；当前新Native分支正在执行，军表尚未提交到2000。

本轮diff摘要：冻结菜单未选资源事实→共享角色输入；Native非法候选→明确作者职责；旧排队纠错同源重分类；父级从精确原回交恢复控制类型；最新保留结果优先于历史设计；操作脚本仅追加具名一次修订，不重置账本。C29、C30、C31各相关门已过，不复跑；无子代理/安装/清理/提交/推送/新对局。正式历史A/B 2/6，B当前质量修订未过；T27 5/6、T23 33/36，关联剩四片，新局0/12。

## C31实际续行发现与修复（覆盖下方启动记录）

C30局部门已过，但实际父级接线仍有两处遗漏，不能以局部门假称全链路成功：

- C新候选 Native 审表 `84de1751…` 判 Core5/4；来源审核后作者 `b762ad40…` 有据保留原案、未宣称替代更差。当前保留结论已被cycle正确识别，调度仍搜索更早的设计提案，导致保留审核未入队并报 `ROSTER_DECISION_NO_READY_WORK`。改为先消费已验证的最新保留结果。
- D局部 typed 回交 `6ad340ea…` 已正确，但父级只读事实摘要的 coordination；实际控制类型存于摘要引用的原回交报告和原模型work。聚合器也未登记 `author_candidate_input_return`，故又派方法角色换卡。现沿精确 report→originalModelWorkId/resultRef 恢复控制类型并核对来源，聚合到作者职责；不按摘要文字猜测、不批准原候选。

`scripts/debug-slice272-parent-routing-c31.mjs`：实际C/D只读原件 **4ZkBdr RED→NZ1KVG GREEN** 一次，含父级续行角色和错ref拒绝，0Provider/Native/生产写。已过不重跑。对应改动为 `roster-hypothesis-cycle-v1.mjs`、`roster-workflow-experiment-owner-v1.mjs`、`roster-decision-workspace-run-v1.mjs`。

B r7单域审核仍误接受“追加已选补给站会破坏矿结构”，虽实际请求已经收到未选卡事实；保留错误审核 `ecba3456…`，不计策略通过。作者从同FQEHDv以具名一次 `--source-feedback-c30` 修订（保留r7、旧计数/费用）。第一真实请求 `32f51414…` 确认包含未选卡事实，回复 `3983f537…` 实际选择读取未选卡原规则及当前预算。未手写Plan或军表。

旧31885/31892/35128均已确认退出；现 **B40183、C40169、D40176** 同版原目录续行，日志均 `runtime-parent-routing-c31-20261029.log`。B到首个实际提交检查；C保留审核和D新候选最终结果待。启动PID不是活性保证，恢复先探活；历史2/6、B质量修订待、余四片/新局0/12不变。

## 本轮范围与真实停点

T27/S272；仅推进当前 B 资源修订及 C/D 原工作流，不恢复旧对局、不清计数、不改模型原文。

- B `slice272-resource-author-c28-FQEHDv` 已由作者提交 r7，但仍只比较已选的第二张 Supply Depot，未回答未选卡的机会成本，不能算问题解决。2000矿/150气、剩50；原 accepted B 不动。
- C `slice272-product-generation-v645-4NftZx` r14 已实际收到 C29 历史审核，新作者改为第三 Medic 与新增 Marine 的具体配置比较，而非重复 Medpack 使用开关。新的 Native 审表和价值审核仍待。
- D `slice272-product-generation-v645-SHfF8N` r18/1720矿/65气。真实作者换卡候选被 Native 判 Core 6/5；结果 `5333c7d44af3961c9a52e0592587a335f45aeaa867b09ad1d16979ebc17fa265`。旧调度却把候选非法交给无换卡权的参数修复角色，重复同一候选。

## 修改

1. `roster-builder-inquiry-v1.mjs`：原生审表已经执行但候选非法，和未执行的参数错误明确区分；核对作者来源、候选差分、实际 Native 候选及拒绝回执后，返回作者选择职责，不让参数修复器改表。
2. `roster-workflow-tool-return-v1.mjs`、`roster-workflow-order-failure-v1.mjs`：新失败与已经排队的旧纠错都走确定性转交；后者只沿明确 repairOf/orderRepairOf 追到真实失败工具，不进行模型或 Native 重试。负面审表并不等于预算分支查询成功。
3. `army-builder-query-port-v1.mjs`、`roster-workflow-read-role-v1.mjs`：从同一冻结菜单和当前绑定草案生成已选/未选可负担卡事实，传给当前资源职责请求。B 当前未选 Dropship40 在剩50内；这是费用事实，不是合法购买证明或策略排名。是否买、为何买仍由作者判断，实际合法性仍由 Native 判断。

## 单次相关验证记录

脚本 `scripts/debug-slice272-candidate-ownership-c30.mjs` 使用保存的 B/D 原件，0 Provider、0 Native、0 生产写。

- `slice272-candidate-ownership-c30-sAPDcH`：RED，D 无原生非法候选转交，B 无未选卡投影。
- `…-roeaYW`：B 已通过；D 测试将已回交的历史 work 当作新失败入口，因此返回 null。保留该失败；只在内存夹具恢复新失败入口状态，真实排队旧纠错另用原件不变验证。
- `…-vV5Ykh`：GREEN。新/旧转交正确；改动候选差分或缺失 Native 来源则拒绝；B 可选卡不包含已选卡，错势力拒绝；两份原 workflow 字节不变。此门已经通过，不重跑。

## 恢复与验收边界

旧 C14848/D14855 已安全退出并探活确认，B16074 已自然退出。C31885、D31892 于原目录以 `runtime-candidate-ownership-c30-20261029.log` 同版续行；B31899 在 `slice272-resource-review-c26-amak92` 只读复核当前 r7，日志位于 B 分支 `runtime-resource-facts-c30-review-20261029.log`。句柄仅为启动记录，恢复必须探活。

实际请求是否收到新事实、D 是否真正交回作者、C 的新比较是否有效、B 是否最终形成有据取舍，均需本轮真实结果，不能用工程门代替。正式历史2/6；B当前质量修订未验收，T27 5/6、T23 33/36，关联剩S272/S248/S249/S250四片，新局0/12。
