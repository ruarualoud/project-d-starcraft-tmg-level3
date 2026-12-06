# Ticket 27 / Slice 272 P5 联合查询的根场景恢复

两组实际工作流都把省略 `stateRef` 的查询解析到各自冻结的 Setup 根场景。原生工具在搜索开始前回报 `native_start_not_initialized`，并带回首轮准备方案。修复角色原先只认显式 `stateRef`，所以不能提交原生工具要求的 `scenario`。这一缺口已在原失败上复现。

## 改动

当原请求及实际执行均选根场景、原生错误中的来源和基态都等于当前根场景、军表／规则／地图／来源仍绑定原工作时，修复委托可提出同一首轮准备。编译器要求绑定已有 Inspect 的完整 `/stateRef`，并由正式执行守卫核对一致。由模型复制的状态引用不能作为该恢复路径的来源。显式已绑定场景继续走原路径。

此授权只覆盖原生给出的准备动作。不同场景、候选、地图、回合阶段或已开始搜索的情况无此授权，实战动作也未加入修复权限。准备只生成可继续查证的私有状态。联合控点仍须另走原始查询与事实审核。

## 验收

| 检查 | r19 | r8 |
|---|---|---|
| 原修复角色准备的正式请求带 `joint_temporal_round_one` 和原 Inspect 地址 | 通过 | 通过 |
| 已存 Inspect 原件经产品绑定／守卫／执行，生成首轮原生准备后继 | 通过 | 通过 |
| 冷读实际后继，再编译原参与者、标记、动作顺序、假设与上限 | 通过 | 通过 |
| 状态身份与前一次隔离原生实验的起点完全相同 | 通过 | 通过 |

r19 的验证夹具首次用错阶段字段。真实后继已保存，改从实际字段冷读核对，未重跑通过的准备动作。两组前后证据均保留，联合搜索本轮重放为 0，新增模型调用、真实房间、完整 Plan 均为 0。此项验证的是角色委托、产品原生准备及后继绑定。后继完整产品查询返回与真实作者消费仍待，P0–P6 继续为 3/7。

- [修前真实停点](../build/slice272-p5-joint-root-repair-HALHe6/before.json) · [两组准备和冷读复编证明](../build/slice272-p5-joint-root-repair-HALHe6/verification.json)
- [r19 准备回执](../build/slice272-p5-joint-root-repair-HALHe6/r19-prepared.json) · [r8 准备回执](../build/slice272-p5-joint-root-repair-HALHe6/r8-prepared.json) · [夹具停止记录](../build/slice272-p5-joint-root-repair-HALHe6/fixture-assertion.json)
- [r19 实际预备请求](../build/slice272-p5-joint-root-repair-HALHe6/r19-repair-prepared.request.json) · [r8 实际预备请求](../build/slice272-p5-joint-root-repair-HALHe6/r8-repair-prepared.request.json)
- [已有同源原生控点实验](ticket-27-slice-272-p4-joint-opening-2026-11-21.md)
