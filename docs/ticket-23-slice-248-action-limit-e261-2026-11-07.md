# E261：内外层动作上限一致性修复

## 真实失败
R1-DS 在原房第3回合 Movement、r180 停止。HTTP 协调器预算是180；浏览器驱动预算是512。内层三次返回 paused / appliedActionCount180，均无规则或模型失败；外层按原无进展守卫停止。来源见 /Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice248-match-action-limit-e261-Xpt2jL/red-observed.json。

## 改动
新增 scripts/support/ticket23-agent-agent-execution-limits-v1.mjs，两个入口共同导入512。保留原房、原动作计数、规则、Plan、模型提示、费用和三次无进展保护。512仍是实验运行保护，不是游戏终局。

## 工程验证
从已停止的原房复制数据库、两席存储与原私有恢复材料；使用实际HTTP恢复/drive入口，所有模型发送由共享暂停门拦住。要求在r180进入Provider发送边界、物理请求数不增加、权威状态不改变、原件摘要不改变。
第一次启动因隔离副本不在允许的live目录而拒绝；未进入运行、未调用模型。副本现已移入允许目录，继续一次定点验证；最终结果以result.json为准。

## 运行边界
三场已安全停在DS180、K3 32、known67；Daybreak待从已验证r13前缀续行；Daelaam仍受E252余项许可限制。此次共享暂停标记不是DS额度耗尽。

K3原生超时网络监控已沿已验证E255产品恢复链路工作：r31一次自动恢复后产生真实r32回执，replayMatchesCurrent=true。未知旧费保留，不能推断订阅计费或服务稳定。

T27/S2725/6，P0–P6 3/7，T23/S24833/36，终局0/5；剩余272/248/249/250。

## 最终工程结果与续行

实际HTTP门已通过：build/slice248-match-action-limit-e261-Xpt2jL/result.json。r180处协调器采用512，drive实际到达Provider发送暂停门；0物理模型请求、0新Native动作、权威stateHash不变、原目录全部被复制文件摘要不变。首次目录不合规和第二次目录末级身份变化均属于隔离夹具准备错误，保留失败日志；第三次用允许目录下的原末级名称通过，没有绕开产品校验。

旧进程退出后，原DS180、K3 32、known67已以同版入口恢复（e261-restart.json）。原预算/未知费用/历史记录保留，不重建房间或Plan。网络/PDF/Daybreak监控已重新启动，最多3场；当前0/5终局。
