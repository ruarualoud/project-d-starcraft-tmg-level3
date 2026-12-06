# E39：Provider拒绝的持久诊断与旧请求有界恢复

T27/S272，P5。同产品C的e4788新失败，不恢复旧调查。状态：工程验收已通过；真实C一次受控恢复已返回，原source-batch:0七项来源检查全部supported；完整C尚未准出。

## 生产者与消费者

- Secure Adapter已经产生非秘密的dispatch记录和providerRejection分类；Provider boundary自己接收这些事件，不能依赖调用者是否传onEvent来保存失败身份。
- Boundary在异常上附带同context的最后实际dispatch；workflow core将它和已生成的拒绝分类保存到work_failed及work.failure。仅保留Adapter的结构化诊断，不保存headers、凭据或任意响应正文。
- Product Journey恢复优先读持久化失败中的实际dispatch，也兼容以前的trace；两者均缺失的旧记录仍是缺失，不能以当前代码反推旧HTTP状态或传输bodyHash。

## C遗留缺记录的明确处理

只对已停止的Provider RESPONSE_REJECTED、原请求已保存、没有可用回复、没有实际dispatch/rejection元数据、原scope仍有效的记录，允许调用者显式授权一次语义请求重发。必须指定原requestRef/context、authorizationId，并接受旧费用未知；保留全部旧失败、pending原件、计数与费用。复用原已保存请求，重新编码的传输不是旧回执，不声称逐字节重放旧网络包。

它不是普通网络自动重试，不允许冷启动自行触发、不恢复Native、不重做Teach/清计数。后续有新的诊断则按新诊断处理；同一旧请求不能再次走缺记录通道。认证错误、已知容量拒绝、有实际dispatch的失败、已付费成功回复或仍在途请求均不进入这条旧记录通道。

## 工程准入

用实际C状态和具名停止请求，先复现安全拒绝分类丢失；再在隔离同Product Run注入拒绝/成功回复。验证持久失败与冷读取、旧请求单次显式重发、错误身份和重复恢复拒绝、补读及原稿/旧调用保留。注入不冒充真实Provider。工程通过前不恢复C。

## 已执行证据

- 具体失败：`build/slice272-provider-rejection-e39-rYDEB8/result.json`，注入拒绝分类在旧链路丢失，RED。
- 一次修后产品验证：`build/slice272-provider-rejection-e39-J8JZQS/result.json`，同Product Run、Product Journey API及冷恢复GREEN。2次注入dispatch，0真实Provider、0Native、0原生产写入。已过门不重跑。
- 已证无外部observer也保存拒绝分类和同请求dispatch；传输失败不消耗语义纠错轮次。旧缺记录恢复保留原请求逐值内容、旧调用、军表与Plan；错误身份、缺未知费用授权、已有实际诊断、重复恢复均拒绝。
- 产品入口固定写入`provider-dispatches.jsonl`；恢复读取新日志、历史trace及已持久的失败字段。不是依赖每一个控制器自己接日志。
- C控制器PID69272，日志`build/slice272-product-generation-v645-4NftZx/runtime-e39-source-review-1793350721149.log`；08:59:09Z通过产品API登记`standing-source-fix-once-C-e39-20261030`，08:59:18Z在r15/e4789 ready。随后向同一控制器发送一次advance，继续原source-batch:0；不重做候选审计或预算搜索。
- 原请求`3cd085c7…`费用仍未知，旧HTTP类别无法追溯，不制造旧回执。第六次比较价值审核尚未消耗；C正式稿`0384f27b…`未变。

## 变更范围与限制

### 真实恢复结果（09:06Z）

同一PID69272的唯一advance已完成，未重建流程。保存请求context仍为`a3200a8b…`，真实回复`b5995227…`，结果`f58da457…`；source-batch:0七项全部supported，包含删除候选合法性、1780矿/145气/余220、7单位29模型10Supply24升级，以及结论仅覆盖删除候选、不证明策略更优的范围。新增一次真实调用86905units（85923输入＋982输出），Provider 10299ms；旧拒绝费用未知继续保留。

现在C r15/e4792、pending0、正式稿0384f27b不变。控制器在边界等待，无在途请求；下一具名来源任务为同方法的`source-review:v2:claim:4`。此来源批次通过不替代剩余声明审核、作者取舍或第六次价值审核；不得启动旧c29或最终六审。方法公开描述32→29却称减少4的算术错述仍须正常审核处理，不手改原回复。

修改Provider boundary、Product composition、workflow core、workspace Run、Product Journey五处共享传递/恢复入口；新增具体缺陷注入脚本和本记录。未修改策略评价标准、Native规则或模型策略内容。已知新拒绝仍应按实际分类处理；本次没有证明所有Provider错误均可自动恢复，也没有证明C策略已收敛。
