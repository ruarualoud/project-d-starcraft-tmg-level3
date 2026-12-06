# E172/E173：唯一作者判据与局部事实的场景身份

Ticket 27 / Slice 272，P2–P5。正式产物仍3/7，T27 5/6、T23 33/36，关联余272/248/249/250。没有启动对局。

## 本次修复

1. 新作者输出不再自行填写 criterion.hypothesis。作者选择原始指标、相对 current 的 alternative 增减方向、阈值、条件及三种结果的取舍；Host由这些选择生成唯一公式/假设。旧付费合同原样解释，不自动翻转旧设计。方法/审核看到确定性公式与原始文字并列，发现语义冲突须交回作者。
2. 首次实验方法与增量编辑共用六阶段依赖说明：作者候选/Native审计→局部场景→真实菜单及端点覆盖→有限测量→同条件比较→作者选择。它明确正常的动态菜单停点和未执行尾部；它不是一个自动运行全部阶段的新调度器，也不声称所有策略方法已合理。
3. 真实DS47再次把初始场景setup字段当成f733 Assault场景。这次精确定位为局部字段读取携带来源编号，但未将完整场景身份贴在每个读取结果上。共享read-context现在从原件附加sourceStateIdentity，涵盖本轮新读和历史已付费读；给当前角色明确sameAsAssignedScene，不改数值、原件或读取权限。身份不同不禁止用于它自己的问题，但不得当成另一场景的事实。

## 证据

- E172局部：build/slice272-owner-criterion-e172-cGaIQz/result.json，2/2。支持/反向、缺字段、竞争公式拒绝、旧合同原义。
- E172同Product：build/slice272-owner-product-e172-Mk9EVg/result.json，2/2，1次离线注入，0Native/Provider。新作者命令→正常产品投影→父任务ready→冷恢复；原E158不变。首次脚本语法错误在加载前失败，已修正；通过项未重跑。
- E173真实RED：build/slice272-read-identity-e173-vmSgdF/result.json，取DS47确实送达的2792字段复现。GREEN：build/slice272-read-identity-e173-gr8wLf/result.json，2/2，新旧部分读均保持root身份，不把任务f733写入源。
- E173同Product：build/slice272-read-product-e173-yIWuZb/result.json，2/2、exit0。2次离线注入、0Native/Provider：部分字段读取→下一角色收到root身份→保存限定范围的交回→冷恢复；原实验不变。夹具第一次错误假设新根任务自带委派范围，第二次错读返回路径（实际为experimentConclusion）；均只修夹具并从保存边界续未过项，最终未重跑两次注入。无委派范围时sameAsAssignedScene=null，不捏造指定场景。

## 实际模型调用（同一E158隔离分支，不是新生产军表）

- DS47，deepseek-flash：64,238 units，Provider耗时10.429秒。格式通过；结论混用了root与f733场景。尚未接受为事实或比较结论，停在来源补读确认边界。已就此修共享身份投影。
- K3 turn40，Kimi Code harness：保留Goliath首臂256/256，明确候选创建→Native审计→队形→菜单→测量的剩余依赖，提交候选＋静态队形可执行前缀，正常停在两份来源读取确认。尚未生成替代臂测量，不把提交方法算完成比较。

## 全工具核对的边界

31操作来源注册表及18空间子查询源合同已记录在E171 coverage。源码核对显示写表/Plan的查询经同一SceneQueryService进入room-backed adapter/runtime；编译与执行复用Native参数校验；inch/mm由统一入口转milli-inch；未知/身份不符不是零结果。Web /workflows经decisionJourney进入同一个openDecisionWorkflow。

没有重跑全部原子/工具，也未声称legacy可选iterativeDraft、实战每个调用者、复盘/Skill晋升全通过。本次修复和模型准入只对应上述已验共享边界。空间必填字段的动态绑定仍需按合同显式声明字段，不能把只有绑定路径当作已提供值；这是待评估的接口简化项，未证明Native取数错误。当前E158使用显式字段，不扩大为无关重测。

所有原D r31、原B r23/event12227、A–C保持；没有删除、安装、刷新数据或提交Git。原模型请求/回复、费用与成功首臂保持，不导入工程注入为真实经验。

## E173后真实复验

DS48/K341实际复验已返回；原控制器句柄遗失，空闲终止后PID44141/44142同产品恢复，现均closed，无在途请求。

- DS48：89,123 units，Provider 8.680秒，总墙钟137.128秒。实际输入已准确标明2792=root、sameAsAssignedScene=false，但模型仍重复旧结论；不能称语义已修好。产品另报完整actionSpace未读：实际父对象分成156个左右的子片，读取判定只接受祖先覆盖，遗漏子片完整拼合。这个独立工程错误已作E174复现。
- K341：350,043 units，Provider113.707秒，总墙钟272.173秒，方法编译成功；K342实际Native创建comparison-alternative候选并审计legal，正式军表不变、未测第二臂。首臂256/256保留；源错误的初始场景没有被替换成K3的场景。
- 本对请求439,166 units，见build/e173-usage-ledger.json。CNY回执未提供，不虚报金额。两路处于不同检查点，不是同提示词质量对照。
