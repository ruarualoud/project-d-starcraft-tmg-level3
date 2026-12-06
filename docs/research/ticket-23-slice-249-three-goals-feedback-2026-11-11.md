# T23/S249 三目标、三路线及实验回流

本项先沿现有产品接线，不新增学习算法或修改在线对局。三个共同目标为细节对抗操作、单位取舍/克制、地图打法；问题是何种条件下某选择值得其代价，不预定赢家。每条路线均看到三个目标。保持原整回合98动作，后续实验是增量证据，不以四动作替代整回合。

## 交付与责任
- Host 注册 learningContext：具名学习问题、原始来源、开发实验及其事实范围；模型不填内部身份，不改指标/评价域。
- Wiki editor/Skill author 收同目标及可引用的实际 Native 结果；知识保持条件/未知，改动沿增量接口。
- SkillOpt 原分析器通过 conversation 收同目标和反馈，原 Trainer 继续编辑/执行/接受拒绝。
- Memento2 保持区间检索/实际延迟反馈，VISTA Meta 接收同目标和开发证据；记忆不是已证战术优越性。
- 产品在方法完成后运行显式开发实验，再把完整 Native 事实与模型公开解释分开交给下一次方法调用；同一席位保持父Wiki/候选，最后才独立评价和换席。
- 该开发回流不是独立验证；最终评价与全部开发来源隔离。旧研究/保存请求无该配置时行为和身份不变。

## 消费端及准出
共享 product start/advance（Web和CLI同源）→ methods → Wiki runtime/navigation/assets、SkillOpt conversation、Memento trainer/VISTA Meta。覆盖首次、保存方法结果后中断、开发结果后中断、下一总结与冷恢复。
只跑本项新增功能的产品注入验证；已有Native/提示消费检查不重跑。使用保存的真实Native结果作工程回放，模型答明确注入。通过前不发依赖新接口的模型请求。

## 完成判断
分别记录：1 工程数据送达/后继/恢复；2 三路线真实策略产物与事实范围；3 同条件执行是否改变决策/结果；4 再总结是否引用新结果修订或有据保留。无显著收益允许结论未证，不把额外规则提醒当详细战术优化。当前上述新项均待，不计新增Slice完成。


## 真实试验暴露的边界（2026-11-11）
RW旧事实修订从roundBaseline重建导致新条目丢失：新请求以当前候选为修订基底，旧已保存请求仍按原基底消费；产品三项已过，0真实调用。
RMV实际12Native后pendingAction未结算，executor一面判windowComplete=false一面缓存completed，恢复无法前进；应只续完当前动作，不开始下一自由决策，旧不完整结果保留历史。行动窗口尾部用有界故障保护，不冒充完整实验。另真实Planner未主动检索记忆，observations/feedback=0；训练与冻结记忆均须经同准备入口在planning送达检索结果，模型仍自行判断其价值，不注入战略建议。
影响面：三方法共享分支executor、学习训练工厂与已注册冻结记忆消费。先实际原生尾部/无主动工具请求下的送达与冷恢复验证；不重跑此前完整窗口测试、不把旧0学习记录改成成功。


### 已验证的增量修订与记忆送达
- candidate-preservation/red复现本轮条目丢失，green三项产品门通过；新request绑定当前candidate，旧保存request保持原基底，不重新消费旧回复。
- memory-automatic-product/result.json通过：模型不主动调用memory工具，实际Planner前准备仍送达检索结果/VOID；4隔离Native、8注入、2次真实Native区间反馈，冷调用不重放。0真实模型。没有把scoreDelta=0称为策略提升。
- window-pending-product的前两次失败均为验收工厂问题（历史revision导入、只支持finite菜单），不是再次改规则。r3使用同原生space.solve_formation处理已声明冲锋，只验原动作结算尾部，未选择新攻势。结果待。

### 短窗口反应与分伤边界修正
实际RW两臂第12步仍有Native reaction/casualty状态，却因只看pendingAction而标windowComplete=true。新增统一窗口边界读取，覆盖pendingAction、pendingOfficialReactionWindow、pendingCurrentProductRangedDamageReaction、pendingCurrentProductRangedCasualtyChoice、pendingCurrentProductRangedSequence；延期资产机会不是当前动作结算，不混入。共享executor的完成判定/尾循环/已完成缓存恢复同用此边界。旧action_window完成结果首次复用时只读原分支核对并保存追加审计；旧原件保留，不把原true改写后隐藏。已消化的旧反馈仅是部分轨迹，不证明最终收益。新RW候选暂不进入独立评价，先实际产品反应尾部与冷恢复验证；RS round_end不受影响。

## VISTA 包装与所选场景依赖（本轮来源修复）

真实三答都已选 explore，但返回 operation.kind 外壳并附带公开说明；接收端只容许单键外壳，纠错只报代码，未给精确结构。修复共享 advance 消费端：唯一且无冲突的语义操作由 Host 归位，保留原答；仅去除已知且匹配的 program schema 标记，不吞参数冲突。先读取所选开发场景作为执行依赖，保存事实后继续原 explore，不替模型改动作或把读取当模型已采纳。新提示给出精确单操作格式和自动读取行为。旧三次失败与费用保留；仅可恢复这种可归位的保存答，禁止静默重购。

消费：Web/CLI 学习 product → methods(vista) → runtime.advance → development.read/explore → delivered → 下次 Meta → retain/submit → methods 父级。验收采用本次真实失败原件、原产品 methods/store/development；外部探索结果复用旧已验 Native 双臂，明确不代表当前策略效果；在依赖保存后中断再冷恢复，确认不重复读取、无付费、父级后继；已过真实 Native 执行门复用。

## VISTA 全回合输入与本地拒绝恢复

真实请求9,825,529字节，98动作附带重复菜单/Skill快照；实际send先put提示，8MiB本地门拒绝发生于任何请求发送前。保持原请求和身份，Provider发送投影保留全部98动作的Native事件、骰子、上下文、执行动作含路径/摆放、公开理由；去除逐动作重复ActionSpace/Skill快照，原件仍在读取操作。已发送未知状态不重试；仅超过精确本地门且无Provider结果的旧sending，以及明确beforeDispatch记录，可由同一个VISTA操作恢复。验收用原pending及原Provider记录、真实发送适配器截取零网络回复，核对每个动作/事实/几何/图像，父级后继和冷读；不重跑已过Native门。


## 2026-11-11T10:57:42.715Z 产品门与真实恢复结果

上述收尾/归位/发送投影各自对应产品门已通过，路径见三目标build/status.json.engineeringEvidence；不再沿用先前“窗口门未过”的旧描述。RW事实修订完成到6条候选，独立Daybreak整回合运行；RS原Trainer首段57Native完成，第二段继续；RMV13Native/1真实反馈完成，VISTA真实探索继续。工程通过不等于策略效果，0/4不变。开发尾部13/14Native完整结果显示第一候选损失更多；第二总结原输入只含部分12动作反馈，禁止追溯修改原请求，后续重总结应引用修正尾部而非宣称旧总结已读到。
