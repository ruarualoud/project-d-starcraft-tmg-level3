# E153：发送前故障的准确恢复

T27/S272，P5；不新增业务角色或审核要求。当前 D 作者 r30 的来源确认请求在 Host onRequest 中误比较上一阶段 prompt 而抛异常。Kimi 会话仅有初始化事件，模型请求为 0，产品发送账无当前 context；原失败却保存为 unknown。

## 生产者与消费者

1. Read-role 在 onRequest 前保存 prepared；进入 deliberate/retry 前先保存 provider_entered。保存失败不得发送。准备状态不代表已发生模型调用。
2. Core 冷恢复只接受同 work/input/request 的 prepared 状态；保留原请求、失败和计数。provider_entered、旧无阶段断点不能据状态猜测未发送。
3. 旧断点由 Host 读取已结束控制器报告、相同 Kimi 会话元数据、当前上下文发送账，形成明确的未发送观察；不是 Provider/Native 回执。产品恢复命令逐项核对当前请求与观察，保留原 pending 至恢复历史，再允许当前角色重新组装请求。此命令不暴露给模型。
4. 控制器根据实际请求生成 Kimi 角色指令，禁止沿用上一回合指令；一个有界调用后回产品。保留来源确认、已付费首答与所有必要未知。

## 本次唯一验证范围

旧真实断点复现错误 unknown；隔离同 Product 验证旧未发送观察恢复、拒绝含实际请求/错身份的观察；注入同一 onRequest 故障，验证 prepared 与冷恢复；再停于实际来源确认请求准备边界，核当前指令，Provider/Native 均不调用、草案/旧账不变、原 D 字节不变。已过 E150/E151/E152 不重跑。

通过后仅沿同产品恢复原 D 并续当前来源确认；不重发已付费首答，不把该工程门当策略比较通过。

## 工程结果：一次 GREEN，3/3

证据：`build/slice272-pre-provider-e153-dB4zQE/result.json`。已保存的两份真实请求复现旧指令比较错误；新门没有重跑 E150–E152。

- 同 Product 旧断点恢复：拒绝已有模型请求、不同会话、已存在发送回执三种情况；正确观察只恢复当前未发送请求，保留所有旧调用、失败与草案。
- 注入 onRequest 异常：持久化 prepared／not_dispatched，零 Provider；冷 Product 自动恢复 ready。相同请求若标记 provider_entered 则拒绝无依据恢复。
- 当前来源确认请求：使用本阶段实际指令，已读证据、结果、草案不变；停在 Provider 前。原 D workflow 字节一致。

0 真实 Provider，0 Native，0 原 D 写入，48279 已退出。未证明新模型回复正确或策略优越。

生产改动：dispatch-control 增加 Host 观察验证；read-role 记录两阶段；workflow 保存并恢复未发送请求；workspace-run 暴露 Host 恢复命令。单次 K3 控制器按实际请求惰性初始化，允许使用本门已证的旧断点恢复。不向模型开放恢复权限。

## 原 D 实际应用

52305 同产品控制器已用观察 e8aa50f7 恢复当前未发请求；11:06:57Z Kimi 会话 70a2ebd5 发出 source_confirmation，context df8e8157 与原准备请求相同。原已付费首答未重发，正常旧失败和未知费保留。当前请求约 1.52 MB，实际是否收口待模型与产品返回；不把通信恢复当策略有效。导航 build/e153-live-current.json、build/e152-live-current.json。

## 真实结果：已提交 r31，未正式验收

K3公开命令6657dc6a为decide/revise，同产品提交r31/cb0dc518，原作者superseded、pending为空、calls=3（保留旧两答）。52305/53625已退出，0新Native。

本次422558输入＋8847输出＝431405units，178728ms；人民币未报告。E152首答与此次来源确认合计730255units；此前DS未知账保留，不计为零。

军表保持2000分、110气、8单位、32模型、9Supply；八个单位用途补36升级的来源/成本/使用目的。五个路线问题显式保留未证条件，不把有界无见证当不可达，不重开相同搜索。该变更主要是解释完善，并非已证明策略优越；理由仍使用“满2000/没有证据更好”，尚未做真实替代候选比较。下一共享stage必须进入候选比较，不能以本次作者修订代替它。

## 共享比较阶段已实际推进

E150共享stage在r31排入原Teach对应的question:decision；59809/60908已正常退出，K3一次301522units/270349ms返回9921f682，产品保存5d08fd86为evidence_ready，军表Plan未变。

作者主动指出1145仅纯添加，不能据此断言删除Goliath后替换失败；冻结Daelaam确有装甲Stalker，不能再把组成当未来未知。选择Goliath对第五支同配Marine，声明同Stalker条件下expectedActivationSupplyLoss及0.5阈值和三种结果对应取舍。该阈值是作者偏好，尚非事实审通过。

未完成：具体替代候选Builder审计、比较场景/指标适用性、实际概率结果、采用或保留；Marauder仍未比较。模型关于六模型占点优势、Supply损失与歼灭分关系等是待验证理由，不能直接当规则事实。旧路线问题被作者再次称为necessary，须按当前Plan和本次比较责任处理，不自动重开旧搜索。

67028只做下一shared stage/close，日志e153-comparison-design-stage.log；不另写实验或手填结果。此次两条新真实请求合计732927units；含E152首答累计1031777units，人民币未报告，旧DS未知费不清。正式3/7、余4片、新局0/12。

价值审查首答bdc9cd22（186500units/83716ms）请求1920/1939/2063/2065的历史火力相关原件和683工具合同；同产品f29af490读取5/5，无格式纠错、新Native或草案变更。73703只续同审查正常来源返回，未重发首答。
