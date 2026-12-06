# E92：整份原生回执地址的合同一致性

归属T27/S272 P1/P3/P5。D原r24，方法df868c88d381eaf7的付费回复f6042f57选择两个已读工具视图的/receipt。视图解析器接受并解析到原件同一地址，但Native事实验证只接受/receipt/子路径，产生两条native_fact_receipt_path_invalid。不是原件数值冲突。

## 最小修复

仅把已存在的实验室receipt对象根纳入同一Native事实地址边界。仍要求当前已执行工具来源、原件追踪、已读取、值存在且不是unknown/失败。根/或/request、同前缀/receipt_fake仍不合格。不改模型原回复、不抄写数值、不把来源绑定当作问题覆盖或Plan通过。

## 产品验收

1. 用真实f6042f57和1817/1820原件复现根地址误拒。
2. 修复后整个值来自Host原件，保留视图来源解析；未读、过期、unknown、非receipt地址继续拒绝。
3. 同Product对原paid回复执行现有revalidateRoleReply；零Provider/Native、不清计数、不改变草案。保存冷恢复后事实与原账保持；原问题仍由来源/覆盖审核负责，不能据基线自动批准损耗推断。

C的E90余项仍等待确认；不在本项补验。

## 工程实测

- qdzs8p：真实原回复1817/1820两条/receipt被误拒，RED成立。
- bW6txj：一次GREEN通过完整根绑定、未读/过期/unknown/非receipt负例、同Product原paid重验及保存冷恢复。0Provider、0Native、0原D写，原调用记录和草案不变，questionCoverageApproved=false。已通过检查不重跑。
- 生产改动只有Native地址判定一处：精确/receipt或/receipt/子路径；不接受任意前缀。原来源解析、读取权限、存在性和已知结果校验保留。

## 原D实际恢复

原D无模型控制器53055使用同Product revalidateRoleReply→具名advance；result adeb226e23f28d222f4a2c35bb835c66eeaef946249a880d631528ba3f452b7c，evidence_ready、2条Host事实、原2次调用保留；r24/event7310、draft534b13ba不变，acceptance=false。0新增Provider/Native，控制器已退出0。后继source-batch:0与claim:1已由产品排队，不能把来源绑定成功算作最终审核通过。

后继真实来源批次aac68e4a543edcf5cc8b15921061406e8e2f4d6aeefc629734e0ab00e0bdfd33完成：4句均supported。两次请求分别读取原件和完成核对，correction=null，没有新格式纠错。原付费e91e124cb34dd2e8b380fc8485d2a87270556a8cf28dc5210b0d592ae7b298c2保留。核对只支持“未测伤亡、全兵力基线、决定归战略作者”，并明确是否采用定量比较/损耗预算仍属author_decision，不以工具重复查询代替该决定。精确占点/Supply原句claim:1下一步，最终覆盖尚未完成。

精确数值claim:1最终521d299663fed3dfcad747fd0f80ea0800852c83f64a0806a79d29c9c8ff9dca=supported，合计5句来源已过，不重买审核。父覆盖读后808a64de实际返回1条必要事实（损耗后的变化未测）与1条作者决定；因唯一checkId写成领域名而被格式门挡住，转E93工程绑定身份，不能声称父覆盖已经通过。
