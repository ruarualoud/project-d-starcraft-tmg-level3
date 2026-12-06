# T27/S272 P5 E148：不可变字节快照替代重复整状态拷贝

## 真实缺陷与范围
E145真实保存回复后的structuredClone发生4GiB OOM；E147原D当前workflow约117MB，每个checkpoint先clone全状态，store.save再JSON.stringify。模型5秒而单步前后工程数分钟；重复拷贝已从源码确认，不宣称它解释所有耗时或其他内存保留。

## Producer/Consumer
workflow checkpoint是唯一生产者；文件store.prepareCheckpoint(state)同步捕获当前JSON字节，返回无参数persist函数。之后只排队执行persist，保持捕获时刻、写入顺序和原临时文件+rename原子发布。字节闭包不保留活state；后续状态变更不能改旧快照。传统store没有此接口仍按原clone+save执行。

事实/模型输入/审核职责/状态机/历史/计数不变；不删原件、不迁移原D、不热改当前86813。编码失败或写入失败沿原异常和冷恢复；不重试模型。仅两个运行文件。

## 工程门
具体RED：当前文件store/core没有可用的预编码快照路径。修后一次验证同步捕获、队列顺序、编码失败不损坏旧文件、注入保存失败后冷恢复、核心实际使用新接口；再用E147完整产品冻结副本进行仅enqueue的一步，核对全部原work/回复/未知/草案逐值不变及冷重建。0Provider/Native，原D并行原次调用不动，不重跑E147审核验证。不能以局部时间宣称总耗时改善或内存根因全部解决。

## 工程结果

HLA03r具体RED，qqvlHG唯一GREEN 3/3：同步不可变捕获/后续变更隔离/写序/编码拒绝不损坏旧盘/注入写失败/核心冷恢复；完整真实产品保存一步保留全部旧work身份、状态、回复、草案和未知；完整Product冷重建同值，固定E147来源fixture字节未改。0Provider/Native。一次实际产品enqueue约2635ms，不等同端到端或百分比改善；无同条件旧耗时对照，不宣称总性能达标。

生产仅workflow checkpoint和file store两文件，保留旧store兼容及原原子发布/错误路径，不改变模型输入或业务决定。原D86813仍运行此前已排队五次首答，close在队尾；须正常closed并确认进程退出后才载入，不抢断保存回复、不重新请求成功首答。
