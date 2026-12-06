# Ticket 27 / Slice 272：C/D 续行与当前 Plan 来源读取（E179）

2026-11-04。当前正式子项仍 3/7，T27 5/6、T23 33/36；未启动新对局或 A2/B2。

## 实际问题与合同

C/DeepSeek 在 r22、2000矿/195气上按提示读取当前 Plan 的 1676、1692、1721 三个来源。真实付费回复通过 wire Schema，随后却被原始策略终稿的 action=[finish] 拒绝。根因是纠错接口宣告的读取能力没有传到映射后校验；不是模型不懂命令。

生产者是 sourceNavigation 的当前 Plan 来源清单；消费者是来源修复命令、角色读取执行器和 Product 保存回复恢复。仅允许清单中精确 evidenceNumber/pointer 的纯读取。Host 派生这一步的读取验证合同，原 finish 合同保持。目录扩查、混合决策/修改、空读取和清单外来源仍拒绝。读取不认证结论、不修改草案、不重开一般调查；重复读取仍经过既有收敛逻辑。

新 wire 版本 1.3.1 在已关闭一般调查时只列 read/repair。旧付费请求保持原字节，符合这条缺口的保存回复可由既有 Product 自动重验一次，保留调用、费用与失败记录。

## 可用性证明

- 修前真实回复：build/e179-source-read-red.json。wire通过，映射后 action enum_mismatch，恢复资格null。
- 修后：build/slice272-source-read-e179-hH0WwS/result.json，3/3：精确读取与四种拒绝边界；同 Product 消费原付费回复并回交实际 Plan 读取；冷恢复结果/计数/原生产字节不变。0新Provider，0Native，0自动策略验收。
- 只运行本次具体 Bug 门一次；不重复 E177/E178 或其它已通过门。

## C/D 当前续行

C/DS：复用原读取回复后让作者确认当前 Plan 实际支持什么；195气合法追加保留，最终未验收。
C/K3：原 r21/170气分支，网络超时仅恢复一次，未知费用保留；独立机会成本/事实审核继续，不导入 DS 加卡选择。
D/K3：两臂固定场景均256/256，Goliath预计Supply损失0.9609375，Marine替代0.09765625，差0.86328125，预声明阈值0.5。方向性比较和作者最终判断由既有工作流处理，不能写成整场胜率结论。两个已成功测量不重算。

CLI 的 --attach-existing-product 仅将已存在 E158 Product job 绑定到完整客户端，prepare-only 实测原 workflow SHA逐字节保持，0调用。没有另建军表/Plan、改变房间或复制旧 Plan 当新结果。D 已交回完整 Product 执行。

最新 PID/状态入口：build/e179-current.json。模型后台可能继续变化，以该入口的实际工作流及活进程为准。C/D最终过关之后，A2只复用固定军表、不复制Plan；B2从空表生成。两者继续同 Web/App Product 链路。
