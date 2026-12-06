# F3 原 SkillOpt 的产品适配合同

状态：开始实现，尚未准出。固定原版 ccfdcdf7ab50456e2556200499f2bccf1e1b43b2，原文件不改动。

## 数据交接

1. Host持久化实验定义：初始策略文本、训练/选择/测试场景ID与祖先、对手资产、随机种子、事先指定指标与窗口。不可让模型传这些绑定。
2. Python运行原ReflACTTrainer；自定义EnvAdapter只把场景执行委托给Project D，reflect保留原基类实现。原6阶段、拒绝/step buffer、相邻epoch比较和慢更新不重写。
3. 原chat_optimizer换成Host传输端口：原system/user/参数原样发出，公开回复及usage返回；不加载原仓库的账户/CLI后端。原源未修改，替换点在适配器内显式记录。传输失败停在对应请求，不被原算法的catch(Exception)静默当成空补丁。
4. EnvAdapter→Host rollout：传语义场景ID、策略正文、split、seed、阶段目的；Host绑定真实矩阵/隔离房间。Host返回原生计量的hard/soft及公开轨迹。终局胜负只能来自真实终局，短窗口采用预登记的目标判据并显式标记，不能冒充整局胜率。规则与裁判不被优化器编辑。
5. 每次外部请求先存request，收到后先存response再交原调用栈；恢复重建原Trainer控制流，已完成外部请求只读缓存。未收到的在途请求保持unknown，不自动重复计费/Native。为保证原并行as_completed顺序不会漂移，第一适配版本明确analyst_workers=1；原算法允许的配置，不宣称并行恢复已完成。
6. 每次恢复用新的小型Trainer输出目录重建step/rejection buffers，不清除原输出；训练和评价执行由Host持久幂等键复用，不重新跑已完成场景。原文件路径不进入模型，轨迹仅公开动作/理由/工具结果，不含隐藏推理或密钥。
7. 原版gate保留；论文后新增选项（semantic density、skill-aware appendix、rewrite、meta-skill）默认关闭，配置明确。slow_update使用原版参数并启用独立selection检验，不无条件把它发布为线上策略。

## 验收边界

F3a先验证实际原Trainer→真实EnvAdapter接口→Host持久请求→原反思/合并/排序/编辑/评价→拒绝反馈及下一epoch，注入已知回复/故障，零模型费用。不把夹具rollout值当对局结果，不把F3a称整个F3完成。
F3b再接现有产品分支及策略文本编译器，原Native结果→计量→完整候选→产品Agent实际读取，冷恢复不重跑；无真实请求直到受影响的产品交接通过。
F3c真实复盘与自主评价归F7；正式Web入口归F6。

本次只改新适配模块/验收脚本；不变更当前两局Agent/规则/模型请求。

## Provider 接线补项

原版各阶段调用返回 JSON；已有产品网关要求命名频道。新增离线 SkillOpt 适配器完整保留原 system/user 文本，只增加 transport 包装：模型把原版对象置于 skillopt 频道，Host 取出对象并交回原解析器。该包装是方法差异，不能声称 HTTP prompt 字节与原 SDK 相同。原版16384输出额度使用独立研究Profile，不改正在运行对局Profile；原始调用retries保留记录，但网络重发归现有持久Provider策略，不隐藏自动重复计费。

实际链路：原Trainer请求→Host请求身份→离线持久请求记录→现有ActiveSandbox Session/Gateway/Worker→保存公开答/用量→原Trainer。Provider答已保存而Host未消费时按requestKey取回；只有发送记录而没有完整答则明确未知，不补造回复、不自动重复付费。工程验证使用现有外部Provider注入，穿过正式Session/Gateway/Transport，核对原提示全文、额度、用量、冷取回，不调用网络或原房动作。

异常退出锁已复现EEXIST，改为标准库fcntl进程锁，旧路径无主时可接续，真正活跃主人仍拒并发；退出由系统释放。证据skillopt-owner-recovery-v1/red.json与green.json，三项定点通过。
