# T27 / S272 E113：联合搜索真实失败与预算元数据修复

2026-11-02。原D r26的首次真实joint调用已保存，结果ref `c31fa31af06476f173844968f6f2f79342dd54c95065fb3d1c3c172d0f789350`。没有重放Native或改写原模型安排。

## 实际观察

- 模型安排：四队先deploy，再同一R1 movement各move，R1 assault各run，R2 movement各move；全部preferredAnchor为0,0。
- Native检查200状态、199转换，剩10条frontier，27份观察；72次`no_legal_action_for_declared_schedule`均停scheduleIndex4（第5个安排），仍在R1 movement。未达到R2控点检查。
- 返回`bounded_search_no_witness`，不是全局不可达；没有witness、没有VP或真实战史。模型原案失败不等于工具没运行。
- 约10:13派发，10:43:55进入工具完成边界，10:44:22保存后正常关闭。全过程约31分钟；开始时间为操作观察时间，不宣称精确Native单独耗时。一次性能sample见E112末节，不能由1秒样本推断全程比例。
- 原产品自动派发`:input-repair`，携带原安排/真实失败/原始决策范围，由实验方法角色修订，不由Host替它选路线。

## 具体工程缺陷与修改

达到maximumStates而frontier尚非空时，原`search.boundReached`错误为false。所有完整搜索计数及negativeReachabilityProven=false均保留，但这个标记必须正确。

`pregame-joint-temporal-v1.mjs`现为1.0.3：只在未完成、未中断、frontier非空且状态或尝试预算耗尽时置boundReached=true。不改变搜索次序、规则、状态预算、动作或任何旧原件。

最小复现使用实际保存的formation原件和明确注入的只读context、maximumStates=1；不调用Native、不调用Provider、不写原D：

- RED：`build/slice272-joint-bound-e113-0GD6UZ/result.json`，准确复现false/true差异。
- GREEN：`build/slice272-joint-bound-e113-x94yne/result.json`，一次通过：有frontier的预算停止标记正确；无frontier不误报；unknown及不证明全局不可达不变。
- 只运行这条定点命令红/绿各一次；已过E109/112门不重跑。原D旧结果中的false保留，不能把新源码当旧回执已改正。

正式D准出尚未完成，E109仍3/4、正式3/7；T27 5/6、T23 33/36，余272/248/249/250、新局0/12。首次自动修订已保存为f45390a4；29941随后正常关闭，37760加载1.0.3，原D r26/event9802正在执行修订后的joint-temporal-corrected。未重建军表/Plan/原房，未重放旧工具。

## 实际纠错推进

模型f45390a4210b9b71410b771a1fd5e719f17eec36f1f9a81ed84c2cf618e14ed0自行删除四个R1 movement的普通move，16步→12步：四deploy→R1四run→R2四move。仍两队点1/两队点3，全部偏好锚点0,0，预算200状态/40路径动作；没有Host重写参数。它已基于失败修改实际方法，但不代表新安排成功或战略更优。

公开理由另有一句错误解释“四队仍在预备队、尚未部署”：原Native记录确有成功deploy/finish_activation，失败发生在完成四次部署后的第5个安排。此句是模型解释错误，不能入事实或Plan；既有原生结果不改，后续事实/作者回交必须以实际转换为准。方法本身已删除该冲突动作，未据这句说明修改军表或批准到达。

本次新增一个完整Flash返回384187units，E109累计29次/6673589units，旧账不清。第二次Native仍在运行，不复发。只读测量同一冻结源gzip1656250字节、JSON14097367字节，state11722564字节（board2786729字节等）；copy/GC样本与这一体积一起保留，尚未证明全程耗时比例，也未在途修改Native算法。
