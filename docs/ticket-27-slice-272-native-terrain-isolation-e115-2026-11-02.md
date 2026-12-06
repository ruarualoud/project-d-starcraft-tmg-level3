# E115：合法 Native 草丛移除与工程隔离

T27/S272 P3/P5，E109关联缺口。原D r26/event9805暂停，旧B不动。正式3/7，余272/248/249/250。

## 已复现

原D第二联合结果87cedbb0：第10安排R2第二Marine移动75次被TERRAIN_CHANGED拒绝。单路径复现eOgOzM，35步状态hash及事件逐项等同；失败动作真实Native成功，移除两个逻辑草丛组的99个网格单元，只改变isRemoved/removedBy，入口和几何未变。原实验错误的“地图完全不变”断言误拦规则副作用。第一次诊断夹具漏恢复mission-start保存回执（无新Native），补齐40e666ba后成功；不再重放35步。

另一个产品RED：J4V7lJ注入明确工程异常，实际Product派发仍保存returned_to_model结果，而非工程停止。这会把Host问题交给模型改策略。

## 修改合同

- Producer：同Native执行器已验证的action、events和前后状态。Consumer：单/联合时序共享隔离检查。允许对应move/deploy/run或已准入额外移动Native明确记录的草丛移除，只允许移除状态及其归因元数据变化；地形身份/几何/入口不变。无对应原生证明仍拒绝。这里不重算规则、不产生战略偏好。
- 真隔离失败由共享端口抛typed工程错误，携带原生回执/精确父后态身份；搜索第一次即中止。Product保存工程停止、清在途但不伪造完成结果、不排模型修复。冷执行读取同停点，不重放。
- 原D旧失败原件、费用、Plan不改；未获得R2控制见证。先过实际产品单步与冷恢复，才考虑真实后续。

## 定点门

1. 用已保存真实失败动作前后态证明合法草丛移除可通过单/联合边界；不重放Native。
2. 注入无原生证明/改几何/改入口/移动他人仍拒绝。
3. 搜索遇typed不变量失败仅尝试一次；实际Product保存失败且不交模型。
4. 序列化后冷执行不再派发。

状态：源码修改及GREEN待执行，不把设计当通过。

## 已完成工程证据

6ghvcd唯一GREEN六项全过：单/联合真实副作用、四类非法变化、实际共享端口原件读取、首次错误停止、实际Product停止、不调用Native/Provider的冷恢复。0新Native/Provider/原D写。已过门不重跑。源码：新增pregame-native-temporal-invariant-v1；修改single-unit-temporal v1.6.6、joint-temporal v1.0.4、native-temporal-ports、workflow-laboratory。Native Rules未修改。

原D旧结果已完成且误入未派发input-repair，不能用“修改prompt”消除工程错误，也不能修改旧回执为成功。下一补同产品具名恢复：仅对准确旧版本/精确隔离错误/无人消费的原查询，保留原件和次数，退休未派发模型修复，按原作者参数派出新版只读查询；成功经已有repairFor回收原任务，unknown仍保留未解。先验恢复/父级/冷恢复，不重跑上述六门。

恢复余门：dmTT92 RED证实产品缺命令，Ki5L7E一次GREEN三门已过。实际D状态上同参数/同绑定派新查询，原任务/计数/草案逐值不变；退休唯一未派发模型修复；冷恢复幂等；错结果身份和已派发修复拒绝。使用既有repairFor回交，不清旧结果。新增roster-temporal-invariant-recovery-v1，接core/Run及原控制器。未重跑上述六门。现正在以--no-model打开原D，只恢复同参数Native查询，不调用模型。

实际恢复：原D99534 --no-model，具名命令已完成，原未派发修复superseded；新work末尾native-scope:1.0.4已唯一advance。r26/event9809，running/attempt1/pending=true/resultRef=null，草案不变。等待同次Native结果，不得重发；还未证明四队R2联合控制。

等待期间只读参数来源核对：build/e115-d-original-parameter-provenance.json，原始公开回复3ab5e46a与编译f45390a4的arguments逐值相同；12步preferredAnchor全(0,0)、maximumStates200/path40确实由模型选择，未见工程默认覆盖。只作下一步解释依据，不改在途方法、不把它判为规则非法或不可达证明。

12:21Z对在途99534做一次1秒只读sample，见build/e115-live-native-sample.txt。捕获主线程StructuredClone/ValueDeserializer，内存footprint1.8GiB、峰值3.3GiB；这只是短时截面，不能据此分配整次搜索耗时。12:23左右同进程仍R，累计CPU27:25、墙钟23:22，未有终态日志。未重发/停止/修改在途查询。

12:24:55Z原D新查询已保存：1c5d0e963d2af1a24f7adac0828ca7cd2bab53115f6d9d2cca540dde39e84120。199原生转换/200状态/0失败，34未展开frontier，最大到R2 movement，0控点检查与见证。原生合法草丛移除不再误拒；原模型200states/40path界限耗尽，仍unknown，非不可达。现有诊断保留search预算及原件路径目录，下一沿同产品方法修复/作者回交，不代改锚点/安排/预算。未新增模型费用或测试。

真实方法回交已执行：原控制器99534正常close，33827同Product载安全Provider。592b4b9f实际正确保留boundReached/unknown/不可外推，选择同12步与(0,0)偏好，仅预算200→2000、40→60；未人工改参数。1次完整Flash379774units/33851ms，E109累计30次/7053363units。新查询末尾native-scope:1.0.4:input-repair:order0:joint-temporal-larger-budget已唯一派发，尚未返回。0新生产代码/测试；这不是四队控制成立或整稿准出。

在途只读检查27b10581请求：repairSource0确实给出marker1=(12,24)、marker3=(36,24)英寸；当前方法合同允许不同明确前提或回交，不是只能扩预算。0,0来自模型原安排，未查到Host覆盖或当前合同强制零坐标。模型“only remaining lever”不作为规则/工程事实。检查摘要build/e115-d-method-input-inspection.json。局部请求376966输入units；最大源正文493604字符，包括127179动作菜单、110225棋盘、108727能力参考，记录为后续P2输入审视材料，不据字符数宣称策略无损优化。未改变在途方法。
