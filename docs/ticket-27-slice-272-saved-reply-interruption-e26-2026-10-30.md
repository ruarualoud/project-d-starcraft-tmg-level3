# E26：已收模型回复的进程中断恢复

T27/S272，P5。清理已经结束，本项不再删除或压缩文件。

## 实际边界与原因

E25的独立审核正确驳回“单位未进场意味着地图不可用”。原方法角色随后返回部署→检查后态→有界到达/控点查询工作单。第二份修订回复dd8a07e已经落盘，calls=2、pending=null，但本地诊断Node会话因保留多份约25MB的工作流快照而OOM；PID51556退出，工作仍为running。今后大工作流只在短命隔离进程内读取并输出必要字段，主会话不保留整份历史。

原产品冷打开到e5231时将其标成DISPATCH_OUTCOME_UNKNOWN。已有恢复器仅为几类特定异常开放“已收回复后处理”，普通进程退出未覆盖；后续冷打开也未重新检查自己生成的此类停点。模型回复和费用没有丢失，不应重发请求或手改生产断点。

## 工程合同

| 来源 | 消费者 | 准入/拒绝与恢复范围 |
|---|---|---|
| 当前dispatch、input、scope、call账和原request/reply | 既有中断恢复投影 | 只有同工作/角色/轮次/上下文、完整原回执、无pending、未被当前结果消费且未恢复过的回复可进入本地重验 |
| 投影的read_role_saved_reply | 既有工作流冷构造 | 保留原稿、调用、费用与失败；设置原回复重验标记，不重调Provider/Native、不授事实或策略通过 |
| 缺原件、身份冲突、请求仍在途或重复恢复 | 同一投影 | 保持停点；不能把无证明的未知请求当作未发请求 |
| 已保存原回复 | 正常角色解析/工作单编译 | 照常检查参数与来源；恢复成功不等于工作单或整个Plan合格 |

仅修改`roster-workflow-read-role-v1.mjs`与`roster-decision-workflow-v1.mjs`，新增精确bug脚本；不改规则、原模型输出、军表、Plan和生产状态文件。

## 工程检查

- pgLVfc：实际e5231投影为null，RED，0Provider/Native/生产写。
- RYUkEo：身份与负例检查通过；产品夹具遗漏历史Native场景恢复接口失败，非生产修复失败。已过部分不重跑。
- 产品尾部夹具仅排除无关历史Native result_saved事件，保留本角色原派发/回复/读取；这不是Native场景恢复证明。真实Product Module冷打开另行验证，不造游戏回执。

- S6DWlA：仅补未通过的同Product角色消费尾门，GREEN；0Provider/Native/生产写。原calls、费用、稿与后续冷构造不变，不重跑先前通过的身份负例。
- 真实产品验证：PID70146用同Product Module/原全部Native历史打开，e5232确实将原dd8a07e置为本地重验，随后e5240保存c9cbe285、evidence_ready、calls仍2、无pending，exit0。0新增Provider/Native，非测试夹具代替生产结论。
- 下一唯一可运行是修订工作单的deploy-marine-1；编译成功不证明空部署参数可执行，也不证明到达/控点。继续前需检查该参数合同，不能宣布整个D已通过。

harnessLoopUsed=true，targetGames=starcraft，P5恢复；不作为UI、完整P6或战略优越性证据。T27 5/6、关联余4片、正式2/6、新局0/12。
