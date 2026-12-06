# Ticket 27 / Slice 272 P5 首轮准备后保留原问题

用 r19 原失败工作单复现了具体越界。修复者可把标记 1 换为标记 5，旧编译器仍接受为原联合查询的修复。此次只约束原生首轮准备修复后的完成操作，普通新实验和其他工具的修复仍用各自合同。

工程从已保存的实际请求继承参与单位、标记分配、动作顺序、回合上限、搜索上限和假设。修复角色可以只提交空参数对象，并绑定准备结果的完整状态引用。若重复提交完整且一致的原参数，同一工作单仍能编译。改动任一语义字段必须由规划角色另立工作。

执行器读取原生准备结果本体，核对原 Inspect 父状态、原来源、对应的准备内容与实际后继身份。准备结果和状态引用必须指向同一后继。根 Inspect、其他军表的准备结果或单独的哈希无法替代此后继。

## 真实验证

真实工作流重新加载 r19、r8 已存的首轮准备回执，并从同一个进程入口冷恢复。两组各有且只有一条正确输入到达联合工具调用边界，且传入参数与原查询相同。此处截停，未重新计算两组已有的联合搜索。

两组各有 9 个拒绝例。包括改目标、参与者、移动顺序、回合、上限或先手假设，提交单独哈希，以及在真实工具执行器中试图绑定根 Inspect 或另一军表的原生准备。原始拒绝、前序回执以及正式验收状态被保留。首个隔离夹具使用错执行器接口，未进入任何工具，后续复用原文件并改用正式执行方法。

两份新的修复角色请求使用正式工作流装配，已经记录给模型的完整内容及编码，在外发前停止。实际模型采取的修复决定、真实军表及 Plan 提交待验证。P0–P6 总验收继续为 3/7。

- [修改前反例](../build/slice272-p5-temporal-repair-scope-ugWKcJ/before.json) · [执行及拒绝回执](../build/slice272-p5-temporal-repair-scope-ugWKcJ/verification.json) · [隔离夹具停点](../build/slice272-p5-temporal-repair-scope-ugWKcJ/fixture-stop.json)
- [r19 实际准备请求](../build/slice272-p5-temporal-repair-scope-ugWKcJ/r19-repair-prepared.request.json) · [r8 实际准备请求](../build/slice272-p5-temporal-repair-scope-ugWKcJ/r8-repair-prepared.request.json)
- [首轮准备合同及原始后继](ticket-27-slice-272-p5-joint-root-repair-2026-11-21.md)
