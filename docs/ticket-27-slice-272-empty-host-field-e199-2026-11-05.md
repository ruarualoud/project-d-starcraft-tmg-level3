# E199：候选选择的空旧字段由 Host 处理

T27/S272，P2/P3/P5。真实 D turn5（reply 8a674c32）已选 comparison-alternative，仍带 argumentsJson 空字符串和空 bindings；源处理器只清理 JSON 空对象，漏掉空字符串。上轮恢复又按整项工作封禁，导致不同新回复不能本地消费。

验收卡：模型保留候选/场景/武器/顺序选择；Host 只移除无内容旧包装，非空冲突仍拒绝。共享 projectRosterEmptyCandidateFieldsV1 被首次 experiment-operation、编辑 work-order-edit、read-role 接收使用；编辑纠错同入口；保存回复恢复由 Journey 与 Workflow 共用 projectRosterEmptyCandidateRecoveryV1。恢复幂等按具体 request/reply，禁止重复消费同一原答，不清历史次数。

一次验证入口 scripts/debug-slice272-empty-host-field-e199.mjs：真实原答 RED → 编译及冲突边界 → 公开 Product 原答消费与原调用保持 → 冷恢复；0 新 Provider/Native。复用 E197 产品工厂与实际 store，原 D 不改。已过检查保存断点后不重跑。这里只证明方法交接，不批准策略或最终 Plan。

## 实际结果

RTqUnM 最终4/4、method_compiled、0新Provider/Native，完整旧5次调用保持，原D字节不变。实际原答先复现 additional_property_forbidden；共享处理器接纳空白字符串，非空候选冲突仍拒绝。恢复按具体request/reply幂等，旧任务已有一次恢复不阻止不同新回复；同一回复仍不能重复消费。

首次诊断脚本字符串插入未命中导致plan未定义，为夹具失误，未改生产；已保存失败并改成带存在断言的插入。随后真实RED和GREEN各一次；已过项不重跑。首次、编辑、纠错共用归位器，Journey/Workflow共用恢复投影；其他工具的未迁移参数不在本项完成声明内。

## 真实续行

原D已自动消费turn5并编译三个依赖步骤。Native候选审计70493ef5为legal：私有替代候选1990矿/110气/8单位/37模型/8 Supply，不写正式军表，不把实验候选当满2000成品。随后原始(0,0)/(7,0)场景产生未完成队形，Native保留unknown与failed branch，未执行射击。修复角色首次漏选场景来源；实际有构建前与构建后两种来源，不能Host猜测。第二答1291cf38明确saved-scene-2，错误已消失且成功读取/交接。曾SIGINT排空观察，未取消请求或清次数；沿同一原断点续行。通用空间参数仍有未迁移边界，不据本次声称全覆盖。
