# E192：已交回作者的可选比较收尾

T27 / Slice272。源问题：E188让当前作者读到历史保留及旧审核，并显式挂起同一可选实验；作者已保存retain，但hypothesis cycle只在不存在purpose时消费initial retention。旧purpose仍保留，造成NO_READY。

合同：当前版本作者非修改retain → 核对同cycle、当前草案、旧设计来源、显式hold的责任人和报告 → 进入现有三个独立保留检查 → 检查失败仅沿现有局部作者修订 → 检查通过才关闭这项可选比较；其它Plan事实/机会成本审核继续。

不得删除旧设计/失败/费用，不自动选择保留，不把未测当支持，不恢复K3或执行Native。普通已设计实验、未明确交回当前作者的旧保留不能套用本路径。先真实停点RED，再同Product入队/实际审核prompt/冷恢复，之后才真实C续行。

## 验收结果

真实RED build/e192-red.log：已返回retain但cycle awaiting_owner。GREEN build/slice272-retention-stage-e192-ArrDKq/result.json，4/4。通过当前绑定与错误hold拒绝、同Product实际审核prompt、注入通过审核后的原子关闭、冷恢复幂等；0Provider/Native、原生产SHA未变。注入审核不是正式策略证据。

首次夹具误比较wire q1/q2/q3与内部id；第二次把公共inspect投影误存成工作流；第三次重建后的新任务无operationState，被夹具错误访问。均保留失败，未重跑已通过检查，最后按用户“明确修复后追加一次”常设授权仅补两项通过。生产接口未因此放松。

C原r23恢复现有Product真实独立审核，保持2000矿/195气。K3不启动；其它Plan事实/机会成本问题仍需正常流程处理，不因本门通过宣布成品。
