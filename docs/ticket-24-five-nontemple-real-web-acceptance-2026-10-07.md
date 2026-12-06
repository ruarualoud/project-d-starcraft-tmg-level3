# Ticket 24 / Slice 254-R8-16：其余五张无庙台布局真实网页验收

用户批准沿用同一可编辑推荐电子约定后，五张布局的**已选地面电子配方通过**。加上Standard1，官方进度为 **6/9，余3张含庙台布局**。随后是Lost Temple和Daybreak两张优先经典图；其余18张经典图后置。Slice仍OPEN；T23 33/36余3、T27 5/6余1、完整三链0/3不变。

## 准出范围与结果

Standard2/3/4：54×36寸、2000分预制军表、Hold Position / Gauntlet。Skirmish1/2：36×36寸、500分预制军表、Hold Position / Char Plains。按各自原尺寸和任务冻结，未把小地图拉伸成Standard。已知官方Head Statue Size1保留，Grass固定Size2；其他逐件属性明确为可编辑电子约定，不冒充官方数值。竖直物件没有自动生成可站顶部或入口。

| 布局 | 实物组 / 实际规则格 | 冻结障碍格 | 真实网页动作 | 最终状态 |
| --- | --- | --- | --- | --- |
| Standard2 | 30 / 1775 | 1088 | 40mm雷诺进场、结束激活 | r4、P2 Movement、0–0 |
| Standard3 | 30 / 1657 | 1118 | 40mm雷诺进场、结束激活 | r4、P2 Movement、0–0 |
| Standard4 | 30 / 1885 | 1198 | 40mm雷诺进场、结束激活 | r4、P2 Movement、0–0 |
| Skirmish1 | 15 / 1031 | 604 | 六个32mm Marine逐个摆放、结束激活 | r4、P2 Movement、0–0 |
| Skirmish2 | 15 / 932 | 551 | 六个32mm Marine逐个摆放、结束激活 | r4、P2 Movement、0–0 |

每图均由原ClientDomain真实建房、HTTP Adapter、原Room工厂、SQLite、邀请/加入完成。两个后台生产槽生成5/5，零失败；网页宿主随后只恢复该Room原库/密钥/genesis，不重新建房。首图r4和原对局保持不动。

本次验收逐图证明：

- 已保存的源掩膜精确覆盖/接触分隔审核复用，不重跑旧绿。实际Room源图hash对应这些源；五图原图轮廓叠图和真实网页叠图均已查看，包含全部30/15实物，不用圆圈、大框或数量配额代替轮廓。
- SVG实际逐格核对：零漏格、零多格、零坐标错配，最大0.5 milli-inch显示中心舍入。规则坐标是左下原点；实际SVG父层`translate(0 36000) scale(1 -1)`与背景坐标一致，不是只比较局部矩形数字。
- 每个实际冻结审核都包含非零障碍格、五种底盘、双方进场/连通、选定任务点及整底盘象限可达见证。不是旧零障碍证书，不是全部任务运行组合证明。
- 原网页分别初始化任务、选择P1、进场、结束激活：每图四条接受转换r0→4，合计20条；每步普通Apply自动Replay，最终四回执、integrity verified、matches current。没有再次点击Replay。
- Standard雷诺沿top边6.3寸进入至(6.3,30.1)。Skirmish Marine沿bottom的18–36寸段、31寸坐标进入；队长(31,3)，其余(29.7,3)/(32.3,3)/(29.7,1.7)/(31,1.7)/(32.3,1.7)，原Rules接受完整摆放。这是人工地图探针，不是模型策略。
- 390px下文档/正文宽均390，零横向溢出；选中单位会正常放大局部，Fit能回到全图，不改变规则尺寸。背景、规则层和棋子头像独立：关背景保留棋子/规则，关规则保留背景/棋子；没有改写Room terrain或binding。
- 五图真实页面运行异常0；头像实际显示。没有调用模型，Provider/token/费用均0/0/¥0。

## 截图

| 布局 | 桌面全图（r4、真实棋子） | 390px Fit全图 | 棋子近景 |
| --- | --- | --- | --- |
| Standard2 | [全图](../build/official-native-five-map-web-rKfpR2/standard-d6-2/10-desktop-fit-whole-map-r4.png) | [窄屏](../build/official-native-five-map-web-rKfpR2/standard-d6-2/09-narrow-fit-whole-map.png) | [雷诺](../build/official-native-five-map-web-rKfpR2/standard-d6-2/05-deployed-models-with-authoritative-terrain.png) |
| Standard3 | [全图](../build/official-native-five-map-web-rKfpR2/standard-d6-3/10-desktop-fit-whole-map-r4.png) | [窄屏](../build/official-native-five-map-web-rKfpR2/standard-d6-3/09-narrow-fit-whole-map.png) | [雷诺](../build/official-native-five-map-web-rKfpR2/standard-d6-3/05-deployed-models-with-authoritative-terrain.png) |
| Standard4 | [全图](../build/official-native-five-map-web-rKfpR2/standard-d6-4/10-desktop-fit-whole-map-r4.png) | [窄屏](../build/official-native-five-map-web-rKfpR2/standard-d6-4/09-narrow-fit-whole-map.png) | [雷诺](../build/official-native-five-map-web-rKfpR2/standard-d6-4/05-deployed-models-with-authoritative-terrain.png) |
| Skirmish1 | [全图](../build/official-native-five-map-web-rKfpR2/skirmish-d3-1/10-desktop-fit-whole-map-r4.png) | [窄屏](../build/official-native-five-map-web-rKfpR2/skirmish-d3-1/09-narrow-fit-whole-map.png) | [六模型](../build/official-native-five-map-web-rKfpR2/skirmish-d3-1/05-deployed-models-with-authoritative-terrain.png) |
| Skirmish2 | [全图](../build/official-native-five-map-web-rKfpR2/skirmish-d3-2/10-desktop-fit-whole-map-r4.png) | [窄屏](../build/official-native-five-map-web-rKfpR2/skirmish-d3-2/09-narrow-fit-whole-map.png) | [六模型](../build/official-native-five-map-web-rKfpR2/skirmish-d3-2/05-deployed-models-with-authoritative-terrain.png) |

各目录另有原图/规则、完整表单、自动Replay、rules-only截图和实际网络回执。`05/07`是选中后的局部放大，不冒充完整地图；`09/10`为Fit全图。总准出回执：[five-map-selected-recipe-acceptance.json](../build/official-native-five-map-web-rKfpR2/five-map-selected-recipe-acceptance.json)。

## 过程问题与未批准范围

两张Skirmish最初队长终点(31,3.5)，原Rules按底盘完全在场外的起点测量，超过Marine4寸，Preview拒绝`SELECTED_SPATIAL_PATH_EXCEEDS_SPEED:deploy`，仍r2，无Apply。仅将队长改到y3并相应调整其余摆放后通过；拒绝记录原样保存，没有放宽速度或边界。

浏览器编排曾找错控制按钮面板、误用不存在的`/projection`后缀、忽略Apply自动切回裁判面板，以及把viewport方法写在context而非page上；都按实际UI/端点纠正，继续同Room/已完成阶段，没有重复成功动作或改生产规则。它们是本轮操作问题，不宣称产品代码修复。未来使用实际按钮/端点和页级viewport，避免猜测。

Medium跟踪、不阻塞地图准出：逐格描边在密集像素条上叠加，部分物件偏亮，后续应改组级外轮廓；本地开发访问提示不等于生产HTTPS入口已验证。

仍未批准：三张含庙台地图真实表面/入口；任意自定义属性、全部任务运行、完整人机/机机对局。手动主动能力/relocation参数registry部分未接是完整人工对战High，必须接原executor后再做整局UI验收。隔离地图宿主没有模型/角色服务，其404不算本轮地图错误，更不算完整产品通过。

## 同房恢复与下一步

| 地图 | 原admission目录后缀 | 网页宿主PID / 入口 |
| --- | --- | --- |
| Standard2 | standard-d6-2-electronic-6FeXnb | 39726 / http://127.0.0.1:60822 |
| Standard3 | standard-d6-3-electronic-JCUyVs | 39733 / http://127.0.0.1:60821 |
| Standard4 | standard-d6-4-electronic-chNPC8 | 39740 / http://127.0.0.1:60820 |
| Skirmish1 | skirmish-d3-1-electronic-NTALW7 | 39747 / http://127.0.0.1:60818 |
| Skirmish2 | skirmish-d3-2-electronic-bdYHvz | 39754 / http://127.0.0.1:60819 |

目录根为`build/ticket-24-official-premade-map-source-review-20261006-v1/admissions`。每个`live-recovery.json`已更新实际r4/stateHash/binding与网页证据；原生产r0/启动回执不改写为r4。宿主是独立可恢复进程，状态以原SQLite为准，不靠历史PID猜测。不得重新运行创建脚本覆盖私有密钥或genesis。

下一交付：Standard5/6的两座庙台、Skirmish3的一座庙台按原图分解实际可站表面/入口，接原Rules的通行/高度合同，完成任务/底盘/真实Room网页验收；然后两优先经典图用同流程收口，再回对局、写表、复盘。

Harness按fact_probe_prompt记录真实UI→Rules→Replay；无模型策略/记忆晋升或训练候选，trainingTruth=false。清理取消；本轮无代码修改、删除、安装、源刷新、代理/K3、新测试、旧绿重跑、构建或提交推送。
