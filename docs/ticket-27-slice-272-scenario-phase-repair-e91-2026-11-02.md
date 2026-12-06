# E91：D 首回合初始化与假设摆放的诊断交接

归属 T27/S272 P3/P5。原D r24/event7198、draft534b13ba，最后scene-1的a375bcde返回CURRENT_PRODUCT_FIRST_ROUND_SETUP_REQUIRED、queryRepair=null。不是数值结果，不是Native成功。

## 合同与范围

- 实验角色提供spec；场景工具拥有参数约束：start_of_round只开放真实产品首回合初始化，要求preservePositions=true、空placements、真实先手席位；不允许任意摆放冒充初始化。
- 统一源验证函数由新调用和已保存失败解释共同使用。保存失败只在其实际参数能够独立复现违规时投影可修诊断；不猜缺失先手席位、不把源状态不合格伪装参数问题。
- 修复角色收到完整当前合同、准确参数位置、原问题/原始输入。自己选择合适假设阶段，或把需要新假设的选择交回上级；Host不选阶段/坐标、不执行初始化/摆放/测量。
- 父级保持未解状态，后续marker/supply不能抢跑。原失败和已付费回复不改；用原Product同步建立唯一input-repair，保存冷恢复仍收到相同诊断。

## 准入

具体RED：用a375bcde原件走已有projectRosterWorkflowToolRepairV1，观察缺诊断。GREEN：同一源约束、无根据失败不误归类、Product同步入队一次、保存冷恢复实际方法请求。只针对新诊断交接；不声称场景已执行或最终Plan通过。0Provider/Native/原D写。C补验等待确认，不动。

## 工程与真实执行证据

- sWNYbL：用原a375bcde复现无queryRepair。
- p3Guon：源诊断、来源未知不误分类、实际先手约束通过；夹具用合同规范化hash替代存储原字节hash导致EVIDENCE_ID_CONFLICT，未动生产逻辑。
- 6T9gt4：改正夹具存储后仅补产品同步/冷恢复；唯一修复队列、原问题与原失败保留、后继不抢跑全部通过；前三项复用、不重跑。
- 原D已由同步自行排入scene-1:input-repair，未手填原断点。真实作者reply 6c68da09e95eaaa3eaa75659b06315ca5425df3db6bc61f51689b75e8366c9c1，result fbab2a9ad6f84a3f643eebb1a1aae9e6b3f1a076e50a1d476420aa4ccb31879a。作者明确start_of_round不能任意摆放，自选assault并保留原四队、坐标与假设范围；一次回复无格式纠错。
- 场景6436124a933ad83840ecad03c7c0c23da919814741f10a896e64971e510c7ba1成功；inspect 0317b508433799870915ada224d08851ddf76a92d3ef29b2ffac981e9aca4cb8、marker febece550b33289c4dfdbd34e71f07d55245f89f9af11abbd82f3280896ad5ef、supply c66e96cf16e493e4d26b087433f49f1760204e6cfba70ed33856a2c315c4190c均实际返回。父级从原失败沿resolvedByWorkId链释放，没有重建原房。
- 实际只建立条件场景，不证明进场合法历史。四队各6模型、Supply1；点1/3各player1 Supply2、无敌方竞争。未施加伤亡、未授予VP。不能把它当六模型损失后的结果。
- 事实汇总最新公开回复adb08915438ada0b578d40ca9fa67176530adcaff5a00e0dcfff9927471f809e明确上述边界：只能证明未损伤基线，不能确认或反驳损耗传播。当前继续原件来源复核；尚未正式发布军表/Plan。

## 本轮最终交接

事实汇总最终8b43704aa095a64ca34bd8221e4a6eb1b08f36ad458d105c8f829fdd8afac7f1已evidence_ready。后继method:df868c88d381eaf7正确限定为未损伤基线，不把损耗写成已证；其两条/receipt原件根选择被旧验证器误拒，转E92源修，未再次购买同回复。原D到event7296、r24和draft534b13ba不变，控制器已close退出0。

本轮6次真实Flash合计1,063,367输入＋8,045输出＝1,071,412units；各原paid和旧账保留，未重估人民币。包含正常资料读取，不能把全部6次叫作纠错。E91的工程门0Provider/Native；真实条件场景与查询只在隔离实验分支，不是对局。正式产物仍2/7、相关余4片、新局0/12。
