# Ticket 24 / Slice 254-R8-17 — Lost Temple 双岸线候选检查点

状态：**隔离候选，未登记、未进入 Room、未通过视觉准出**。冻结官方来源未刷新；正式 15 图×5 部署仍为 **53/75**，本片不能加 1 或加 2。

## 故障、假设与定位

v4 的 Proving Grounds 标记 2 `(36,12)` 与 Typhoon 标记 1 `(18,24)` 是直径 32 mm 的实体圆盘，不得只检查中心点。冻结官方任务点、部署规则和地图尺寸 `54×36 in` 不变。

按诊断技能先排序三种可证伪解释：①旧规则轮廓与可见岸线都需局部北移，且必须保持与原有陆地相连；②原语义轮廓和蓝水画面有偏差，单纯涂旧水／新陆差集会留下蓝色裂缝；③坐标投影不一致。只读像素与 v4 polygon 检查证实两处坐标投影正确；Typhoon 中心在陆地侧但离水边约 `1.04` 归一化单位，Proving Grounds 中心在水内约 `2.60` 单位。②也由候选 A 的悬空三角陆地直接证实。

## 三个隔离视觉候选与停止理由

1. 内置图片工具生成独立长桥，再对照 v4 美术做一次像素风编辑；精确位置诊断表明两处只需贴岸修正，长桥概念淘汰，**未入库**。
2. 内置图片工具以 v4 为 edit target，只要求两处岸线北移。全图输出保存在 `build/ticket-24-slice-254r8-17-lt-marker-shores-v1/lost-temple-shoreline-ai-source-v1.png`，SHA-256 `6c46e96b…01dc7f96`；由于整图其他像素也被重画，只用于候选纹理采样，不直接替换官方图。首次组合按“旧水／新陆”掩膜产生悬空尖角；第二次补画原本就被 Rules 视为陆地的蓝水后，仍有明显几何接缝。两张弃用图移入同一 `build` 目录。
3. 当前脚本用 v4 本身的近岸／干地像素源，且只改新 Rules 陆地上仍呈蓝水的像素，保留原有干地和石岸。候选图 [`lost-temple-display-v5-candidate-c.png`](../assets/client/battlefield/maps/brood-war/lost-temple-display-v5-candidate-c.png)，SHA-256 `f960969c…e4e5dbed70`；[西北局部](../build/ticket-24-slice-254r8-17-lt-marker-shores-v1/northwest-candidate-c-crop.png)、[东南局部](../build/ticket-24-slice-254r8-17-lt-marker-shores-v1/southeast-candidate-c-crop.png)。蓝水裂缝已连接，但两处仍呈人工楔形，**视觉不合格**。同一视觉问题已连续三轮不收敛，本片停止再调图，不以机器几何代替人工视觉签收。

生成脚本：[`ticket-24-slice-254r8-17-lt-marker-shores-v1.mjs`](../scripts/support/ticket-24-slice-254r8-17-lt-marker-shores-v1.mjs)。v4 资源哈希 `b75cee3c…19f865` 被钉定，官方标记坐标不变；候选 Rules binding `23b5692c…d51cbcf` 仅位于 `build`，未更新登记表。两个被修改区域的实体中心到新规则水边分别约 `29.732`、`27.571` 归一化单位；这是原始 polygon 距离，**不代替编译后的实体圆盘/通路检查**。

## 唯一正式来源定向门

冻结开发 tranche 取自主项目 `starcraft-tmg-level3/build/source-intake`，不下载、不刷新。工作树本地起初缺缓存，首次命令在装载 `army_units.json` 前退出，未到规则核；纠正来源根路径后执行一次本图五部署门，结果保存在 [`lost-temple-candidate-retest.json`](../build/ticket-24-slice-254r8-14-semantic-task-coverage-v1/lost-temple-candidate-retest.json)，reportHash `3781e07b…3e55b`：

| 冻结官方部署 | 候选结果 |
| --- | --- |
| Gauntlet | geometry certified |
| Proving Grounds | geometry certified；原圆盘撞水消失 |
| Acropolis | geometry certified |
| Breach | geometry certified |
| Typhoon | rejected；原圆盘撞水消失，但双方到 mission markers 2、3 的语义可达性失败 |

因此候选 **4/5**，Typhoon 暴露了先前被标记碰撞遮住的通路缺口。它既不能计为本图 5/5，也不能按 `53+1` 更新正式总账：候选没有登记、美术不合格、正式 Room/Apply/交互画面未跑。

## 下一次有界工作

先用原图岸线局部图像分区确定真实连续陆地与蓝水的边界，画出自然非楔形的贴岸轮廓，再用同一边界修规则；**不要沿当前三角多边形继续迭代贴图**。独立诊断 Typhoon 的两侧入口到 markers 2、3 的最窄通路及允许底盘，确认是地图本身阻隔、编译采样，还是任务部署与地形组合的合法限制。然后在新代码变更后仅跑相关本图五部署门一次；视觉通过再做 Room 冻结、Rules Apply 与桌面/手机截图，不在 A/B 已冻结对局中热替换地图。

## 费用与 harness 记录

- DeepSeek：本片 `0` Provider 调用，A/B/C/D 四条独立费用窗本轮各新增 ¥0；内置图片工具共 3 次候选生成／编辑（含上一轮长桥两次和本轮全图编辑一次），价格未知，**不混入 C 写表线**。
- `harnessLoopUsed: true`；`targetGames: [starcraft-tmg]`；`promptPackRoutes: []`；`harnessToolsCalled: [semantic candidate compiler, frozen official five-deployment audit]`。
- `uiTraceEvidence`: 仅本地全图与两处局部像素图；没有 Web/App Room 截图。`agentDecisionEvidence: none`、`memoryTraceEvidence: none`、`trainingTraceCandidates: none`。
- `rollbackOrDemotionRules`: 候选 4/5 或明显楔形接缝即保持隔离，不改注册绑定、不影响既有房间。`userVisibleChecks`: 当前仅静态图片检查失败，产品画面待验。

