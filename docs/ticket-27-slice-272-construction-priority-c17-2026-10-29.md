# T27 / S272：部分军表的建设顺序修复

所属 P2/P4/P5/P6；2026-10-29。正式产物仍2/6，关联余4片，新对局0/12。本记录不替代最终逐步生产报告。

## 证据与问题

D在C16后实际730→830，但下一次完整Teach又转入用途措辞修订。r7回复 `a79e6067d5cc4cdaa458daed994abe0b4275a659570c693d678df5c9c906f020` 保留830，仍用“分支不做战略排名”作为暂不扩表理由。目标/1170缺口已传入，并不是取数丢失。

原产品顺序每个Plan版本先做完整Teach，再做after-teach作者，最后才有专门的建设缺项作者。只要前面的作者再次改Plan，后面的建设任务就延期到新版本，形成长期只修措辞的风险。早期Teach与完整审核的职责也因此混用。

## 修改

仅改同产品 `packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs` 的阶段选择：

1. 初步军表与Plan仍联合生成。
2. 同事实条件的早期Teach照常存在；已授权事实调查/比较与在途模型调用不抢占、不删除。
3. 当前仍有目标分数、组件用途或Plan结构缺项时，优先给**同一战略作者**建设任务，带真实Builder缺项、完整当前军表/Plan、菜单和早期Teach。允许有依据的部分修订及必要查证，不由Host选单位。
4. 一个版本/缺项签名只派一次；已有作者或事实任务未完成不加第二个写者。无进展照实停，不无限重派。
5. 建设完成后，完整Teach、策略比较及六域终审照常执行。预算合法/满分不是策略更优证明，也不豁免必要未知。

固定表仍不允许改军表。新调度没有自动填预算、强迫某个分支、取消比较义务或把旧记录判为通过。

## 定点调试

### C17：真实产品调度单步

使用D原r7、830分实际草案及早期Teach。在内存中重现“当前版本尚未发出宽泛Teach”的阶段边界，Provider/Native端口不执行；生产文件原字节不变。

- RED：`build/slice272-construction-priority-c17-M8UjoI/result.json`，真实产品start派了1个宽泛Teach、没有建设作者。
- GREEN：`build/slice272-construction-priority-c17-6gY6d0/result.json`，只派`product:complete:r7:requirements-v1:9c5781c4a87ac92b`；含2000目标、830实际、1170缺口及真实早期Teach。已有任务时同产品重新start不重派。
- 0Provider、0Native、0生产写。仅调度正确性，不等于模型能完成整张表。已过检查不重跑。

### C18：加载前发现的历史Teach引用接线

C17的调度端口是受控替身，并未验证依赖新鲜度。检查真实D早期Teach发现其事实条件相同、但Plan绑定旧版本，必须按既有协议显式声明只读历史参考。

- RED：`build/slice272-construction-teach-history-c18-w4ccxW/result.json`，真实共享workflow graph将默认当前依赖判为过期。
- GREEN：`...-OVGUbw/result.json`。共同输入构造器根据superseded状态传`historical_reference`，当前Teach仍为`current_dependency`。原绑定/源原件不改，不把旧建议当当前批准。
- 0Provider、0Native、0生产写；没有为此重跑已通过C17。

## 真实进程与产物

C16231、D13201均已安全结束当前操作后exit0；新C22619/D22626通过相同v645产品入口续原目录，日志均 `runtime-construction-priority-c18-20261029.log`。没有新建工作流、重发旧请求、重置次数/费用或恢复已accepted A/B。

C原作者 `0700876c09152a95692686bd037a08f951372a97d45b485d82443fde4bbd69f2` 的选择已实际提交r4：**1400→1590矿，410未花，145气，6单位/26模型/10 Supply/21升级**。新增第二支Medic及Advanced Medic Facilities/A-13 Flash Grenade Launcher，公开理由是支援冗余、降低单一Medic失效风险。原生审表 `e1839ad9f145e536e33d40380d04f7b4d22e0f9f09a418a08536eb0b2c1c0dcd`；草案 `7e8cf696e5b87f8a9f36bd64b18f25e4c3d8d7ae2d063b915f58dd67e083cba8`。

该扩表来自C16阶段作者，不可冒称C17调度改善已经造成它。C17真实后续仍需观察；目前C event1022在准备r4真实预算/场景资料与早期Teach，D event1515收尾旧已付费r7 Teach。D仍830/2000、0气、3单位/18模型/4Supply，r7并未再扩表。

完整表、最终Plan、策略比较和全中文可读报告仍待。B剩余50气的选择论证缺口保持单独待办，不改已accepted原件。

## 可观察与回退边界

`harnessLoopUsed: true`；StarCraft；strategy_decision/local_teach/experiment_planner；同产品Run与Native接口不变。本轮无UI/对局，无写真实战史，无训练晋级，`trainingTruth: false`。若新顺序抢占在途调查、跳过最终Teach/比较、重复创建作者或改变固定表权限，应停在当前动作边界并修正，不宣称整体收敛。
