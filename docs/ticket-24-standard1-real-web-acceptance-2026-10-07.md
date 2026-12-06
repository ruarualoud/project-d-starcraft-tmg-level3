# Ticket 24 / Slice 254-R8-16：Standard 1 真实网页验收

首张官方布局 **Standard 1 的已选电子配方通过**。官方布局进度 **1/9，余8张**；随后仍有 Lost Temple、Daybreak 两张优先经典图，其他18张经典图后置。Slice 尚未关闭；T23 33/36、T27 5/6、完整三链0/3不变。

## 准出范围

54×36寸 Standard、2000分预制军表、Hold Position / Gauntlet，以及用户采用的可编辑地面电子预设。逐件推荐数值明确不是官方逐件属性；没有批准隐式可站顶部、坡台入口、所有自定义配置或全部任务运行组合。地图配方通过也不等于完整人机产品通过。

原几何、规则和任务绿门复用，没有重跑。新验收使用现成 Playwright Chromium，没有安装依赖或浏览器；通过真实产品页面点击，不用脚本替代规则器。

## 实际结果

| 项目 | 结果 |
| --- | --- |
| 原图与规则覆盖 | 30实物组、1804格；旧源掩膜审核零缺像素、零多像素、零重叠；本次真实SVG逐格核对无漏格、无坐标错配 |
| 坐标精度 | 最大0.5 milli-inch中心舍入（0.0127mm），未改变规则几何 |
| 正确冻结审核 | 1146障碍格、5底盘、40整象限见证；复用已通过的五部署几何，不冒充25任务Room运行验证 |
| 可编辑预设 | 手动Size3不会被推荐覆盖；官方Head Statue Size1、Grass Size2保留；完整定义30/30、编译1804格 |
| 真实网页动作 | 初始化任务→选择P1先行动→雷诺合法进场→结束激活，共4条接受转换，r0→r4 |
| 底盘与位置 | 雷诺40mm圆底盘，沿top边6.3寸进入，终点(6.3,30.1)；原Rules接受，头像实际显示 |
| 原客户端Replay | r4、4回执、integrity verified、matches current；由普通Apply流程自动执行，未另点重复Replay |
| 窄屏 | 390px视口、文档宽390px，零横向溢出；原54×36坐标和等比显示不变 |
| 图层 | 背景与规则地形独立开关；关闭规则层后SVG地形格为0，房间状态未被界面编辑改写 |
| 费用 | Provider 0次、模型token 0、¥0 |

旧等价地形事实Room的Grass整组移除、80mm绕气矿、墙体遮挡、真实射击/伤害和任务控制计分证据仍保留。只复用相同地形行为，不使用其旧零障碍冻结审核作证书，也不补签其未Replay尾部。

## 真实截图与记录

- [桌面：雷诺、原图与规则边界](../build/official-native-map-browser-RS4oHw/06-desktop-raynor-deployed-r3.png)
- [390px窄屏：同一冻结地图](../build/official-native-map-browser-RS4oHw/07-narrow-390-frozen-map-r3.png)
- [桌面：r4原客户端重放结果](../build/official-native-map-browser-RS4oHw/09-desktop-final-r4-replay.png)
- [限定配方准出回执](../build/official-native-map-browser-RS4oHw/first-map-selected-recipe-acceptance.json)
- [实际浏览器续行记录](../build/official-native-map-browser-RS4oHw/actual-browser-continuation-trace.json)
- [超时重置前已实际观察的结果](../build/official-native-map-browser-RS4oHw/observed-ui-checks-before-tool-reset.json)

## 恢复及过程问题

原Room `official-standard1-corrected-freeze-admission` 没有重建。一次10秒交互工具超时重置后，旧宿主稍后退出；新宿主3966以原SQLite、原密钥、原genesis恢复r2，状态和绑定均不变。后续服务独立进程运行，浏览器长动作异步发起，短轮询观察。

部署表单最初未完整选择队长，随后选择队长又清空了坐标，造成禁用按钮超时；这是操作顺序问题，不是非法位置或规则器故障。读取真实实现后按队长→进场边→坐标→路径→Preview完成，原Rules成功部署。没有修改规则或新增测试。

唯一当前恢复位置：`build/ticket-24-official-premade-map-source-review-20261006-v1/admissions/standard1-corrected-freeze-pVy9WS/live-recovery.json`。宿主 **3966**、入口 **http://127.0.0.1:59771/room/official-standard1-corrected-freeze-admission**。当前r4、第一回合Movement、player2、0–0；stateHash `d25438d9d0f482a77e962adfc94ac64745d50b87f6977f943594a56425c6be8c`，binding `2c238a9be5835c7a342aa0628a719ae2675671caae83c435fd64abf499c97843`。旧原事实Room的SQLite/revision47保留，旧CLI进程不再宣称运行。

## 尚未完成

1. 其余五张无庙台官方图：用户2026-10-07批准沿用同一可编辑电子约定；实际建房与冻结审核5/5完成，批次为 `build/official-native-nontemple-batch-QT7Lr8`。逐图网页/原图轮廓验收继续，未准出前不能称为正式地图。
2. 三张庙台官方图：分解真实可站表面、入口，再验证完整底盘通行和任务可达性。
3. Lost Temple、Daybreak 两张优先经典配方；其余18张后置。
4. **完整人工对战UI缺口（High）**：当前手动参数registry仍不支持部分主动能力/relocation。完整人机验收前必须接原executor；不能以地图配方通过掩盖该缺口。
5. 隔离地图宿主没有机器对手与角色服务，相关404只记录在该宿主范围；本轮没有验证模型、副官或训练晋升。开发链接提示也不算生产访问验证。

Harness采用fact_probe_prompt，无模型调用；证据为真实图层/编辑/部署/原ClientDomain动作与Replay，非代理策略实验。训练真值保持false。清理已取消，本轮没有删除、去重、安装、源刷新、子代理/K3、构建、提交或推送。
