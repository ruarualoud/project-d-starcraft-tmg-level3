# E130：领域审核的当前职责与历史背景

T27/S272，P2/P5。原D已正常提交r27；本项不启动对局。

## 实际缺口
原D地图审核只有map_and_arrival一条义务，但reviewScope混入38条自r0累积的问题、全局事实与解释依赖指纹，约158k字符。原子审核已移除这些Host追踪字段，非原子领域审核未统一。这是输入职责缺口，不表示38条都仍未解决，也不能据此删掉原问题。

## 生产者／消费者
产品调度保存的canonical reviewScope继续完整，准出与复用依赖不变。模型只收到当前领域、原义务、claimPaths及当前声明；Host指纹、全局历史问题和全局导航保存在同一证据读取通道的精确背景。背景不是新增任务，若当前断言确需它可精确读取。当前读值、来源限制、输出Schema、判断结果不改变。

审核复用核验识别这份明确投影，仍逐项匹配原义务／作用域，不能因投影而丢失旧判断身份或跳过真实依赖。来源／局部纠错／原子审核不重复投影。

## 工程门
使用原D r27地图任务，经同Product Run到实际onRequest；先复现未分离的历史义务。修后核当前义务不变、背景逐字可恢复、原输出合同不变、篡改作用域拒绝，冷恢复同角色同声明，原D字节不变。仅本条工程门，不重跑旧门；通过前0Provider/Native。

## 实际工程结果
8FgOuU同Product RED复现38旧问题混入。pc3Fp4只因夹具误将实际q1与内部map_and_arrival比较而未完成；修前后实际都q1，夹具另按实际导航引用比较背景，并增加捕获断点。zJO0Oh唯一补验三门全过：当前义务/声明/Schema不变、背景精确可读；新旧送达身份一致且错作用域/角色拒绝；冷恢复同范围且原D字节未改。0Provider/Native/原D写，已过不重跑。

实际请求节点字符582692→154451，reviewScope158468→2059；只是本请求投影量，不当整体token/性能或策略改善。四生产文件：roster-workflow-correction-context-v1.mjs、roster-workflow-read-role-v1.mjs、roster-atomic-review-v1.mjs、roster-review-reuse-v1.mjs。调度原合同/未解状态/最终审核义务保留。

原D7073已打开中，下一仅final-review:r27:map_and_arrival；真实模型行为尚待。正式接受仍3/7，余4片，无新对局。

## 首次真实领域调用
原D r27地图审核990c587b→1495e35b，49438units（49197输入/241输出），Provider5.219秒。action=read：三张采用卡规则、两份已有决策根及三个地图/部署/marker目录查询；没有新Native/未来实验或事实判决。1ca0d818为needs_model_choice，无correction，不能当地图审核通过。已仅续同一角色一次，导航commands保留。

第二次真实85767d3c→8dab10cc仍为read，读取新取得的任务卡/部署/marker规则与已有测量目录，8条、不重复第一批、无纠错/新实验。75659units，Provider4.709秒；两次累计125097units。a8c997e0仍needs_model_choice，不算终审通过。已仅于23:10:21Z发送第三次同角色advance以消费这些新来源，原D仍r27。

## 第三、四次真实回复及停止
第三次ba27d021→c0260ad6读取已存时序/控点证据与规则子段，116437units。第四次299414d6→0a3c5d4c重复42/rule/items/3和38/rule/items/3，仍以official_source检索实际部署坐标，138036units。四次共379570units，0新Native。23:16:48Z在保存边界关闭7073（exit0），不发第五次请求；结果24897a2b仍needs_model_choice，原D r27未验收。E131核当前几何原件导航，不能把此次重复当策略进展或地图缺失。
