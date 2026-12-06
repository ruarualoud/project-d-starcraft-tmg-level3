# T23 / S248、S249：VISTA 与 Daybreak 定点恢复（2026-11-11）

本次按用户要求恢复停止的 VISTA 候选实验及慢速 Daybreak。没有把“投入全部资源进攻”或“争夺空点”加入学习目标、提示词或验收答案。可学习带条件的经验，但必须由真实轨迹、模型假设和后续对照证明；本次恢复不是策略提升证明。

## 改动与证据

- VISTA 的已保存政策上下文包含原始关系图，绕过普通工具回复的展示投影，实际旧请求 HTTP 400。原附加上下文 3,874,897 字节。共享规划发送入口改用已有 compactQueryReceiptForPrompt；实际产品输入降至 673,450 字节，整个提示约 1,316,840 字节，1 张图像保留。原关系图、政策、请求和未知费用均不修改。不能仅凭大小推断服务商未保存的 HTTP 错误正文。
- VISTA 产品门通过：原政策→真实 Planner/Action 入口→1 个隔离 Native→回放→完成后的冷恢复。3 次外部回复注入、0 真实模型费。首个夹具误把 Action 阶段当规划阶段检查，续验又缺少“尚未发送”观察器；均记录于原日志，已通过的规划投影没有重跑。原 RMV 研究从同一候选分支恢复，已出现真实成功回复和新 Native 动作，基线没有重做。
- Daybreak CPU 采样确认：伤亡动作已选定后，执行和回放又构造多次完整战略选项目录。Apply 使用已有精确参数实例化和相同结算器，保留当前 pending、合法选择、完整动作相等校验。
- 第二次采样发现回放的上游 instantiate 仍需严格核对整个域。未放宽该校验；对 engagement graph 的地形接触增加保守包围盒粗筛，潜在接触仍走原精算，保留舍入和非法输入拒绝。2,448 新旧结果完全一致，精算次数 2448→628。实际地图通常有更多远离模型的单元，本测试不是整局提速百分比。
- 包含慢动作 r239 的原历史 14 条尾部回放到 r246，约 115.507 秒；完整状态、签名、当前哈希一致。错误 pending 身份拒绝与冷读均通过。此前只核对最近4条的50秒检查不冒充覆盖r239；后续慢速探针因采样发现额外热点而取消，没有伪称通过。

## 恢复及边界

VISTA：原目录 build/ticket-23-slice-249-three-goals-20261111/RMV，恢复 PID 11357；实际状态须继续读取进程与产品记录，旧 resume-stop 仍保留。

Daybreak：旧 server 收到 SIGTERM 后等当前已付费动作及 Apply/Replay 完成，原房停于 r246。新 launcher 15020 / driver 15021 从同目录续跑，checkpoint-after-round-initialized=6。没有重新开局、改军表或 Plan、清计数、改骰子或账本。

新的独立停止：RS SkillOpt 于 12:03:06Z 在 analyst 发出优化请求前被本地合同拒绝，chargedUnits=0；原 user-message 938,186 字符。不是模型已经总结失败。该项本次仅定位并保存，下一需接入无损长材料编码与已知本地拒绝恢复，并验证原 Trainer 后继/冷恢复后再调模型；不得重做已完成 rollout。

## 改动文件

生产：live-flash-decision-port-v1.mjs、official-selected-roster-ranged-action-runtime-v1.mjs、official-engagement-graph-v2.mjs。工程辅助：slice249-f6-engineering-decision-v1.mjs 仅增加可注入的原调用观察器；新增定点验证脚本。未修改其他既有未提交改动，未提交Git。

证据目录：build/ticket-23-slice-249-vista-daybreak-recovery-20261111。主要结果：vista-product/result.json、vista-projection-evidence.json、broadphase-result.json、daybreak-r239-fixed-product/result.json、daybreak-stale-result.json；恢复记录 rmv-live-run.json、daybreak-live-run.json；新RS停点 skillopt-new-stop.json。全部原始失败保留，工程注入与真实调用分开记。

T23 仍33/36，余 S248/S249/S250；学习六步仍3/6工程完成、第4真实学习/评价进行中，四路策略提升0/4。工程恢复不增加策略效果完成度。

最终观测（2026-11-11T12:10:11.223Z）：Daybreak新driver15021/server15051，原r246→r248已正式提交，新Provider回复完成；RMV候选12Native。RS两个rollout为57/63Native，原件保留待续分析。
