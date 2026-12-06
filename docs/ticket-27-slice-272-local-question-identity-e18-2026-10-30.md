# E18：方法与来源审核使用同一本次问题

T27/S272，P1/P2/P3/P5。不是恢复旧调查或增加模型角色。

## 具体反例

D r23/e4929的唯一方法请求8bb29bd7、回复ea49c69c。作者只授权选择先手后观察菜单，stopWhen明确不部署。真实回复承认这已回答assigned question，却继续提交部署Marine工作单；在任何新工具执行前停止，当前e4942。原后态已有8个deploy、7个Armed and Ready，不能重演已成功前缀。

排序假设：①方法主问题仍装父级全军目标、来源审核却用局部观察；②只有文字stop无同源任务身份；③调度强制必须继续批次。实际请求证明①：question.necessaryQuestions仍为第2回合双点控制，originalNecessaryQuestions为菜单；既有conclude路径存在，故不是③所说没有退出选项。此修改纠正已证的任务身份冲突，不声称能确定性理解所有自然语言权限。

## Interface 与数据流

| Producer | 当前缺口与改动 | Consumer / 后继 |
|---|---|---|
| 作者不可变nextInvestigation | 用既有rosterScopedInquiryPredicatesV1提取expectedNewObservation，和审核同源；保留全部原作者文本/父级问题 | 方法的decision.requiredData、question.necessaryQuestions及originalNecessaryQuestions只指本次观察 |
| 原父级选中的问题/理由/proofContract | 移到具名parentObligations，作为未解决的战略背景，不删问、不当本次行动授权 | 策略作者仍拥有原义务；局部结论不自动解决它 |
| 已完成批次与模型未解提案 | 后继必须先判断本次观察是否已答，不能用模型新增未解问题覆盖原任务 | 已答走原conclude及独立来源审；缺本题证据可继续；新目标回作者 |
| 已保存越界工作单 | 原returnInvestigation控制收回尚未执行后继，保留原回复/费用和已成功证据 | 原同产品策略作者重新决定，不手填事实或Plan |

只改输入投影及其说明，不新增审核模型、不放宽Native/规则、不删除未解、不过度解释“合法”或“结果已返回”。老付费请求和原件仍是旧输入；新请求采用改后的同源任务身份。

## 定点工程门

使用D实际来源的隔离Product Run，先RED捕获主问题仍是父级；修复后一次门验证：实际方法请求与来源审核问题同值，父级必要问题完整保留；注入局部答案只能进入独立来源审核，不能发布Plan；原越界队列通过既有控制回交后不可执行，已成功前缀不动，原稿保留；冷恢复不重发。全部Provider为显式工程注入，Native/生产写为0。门通过后才操作原D，不能把注入当模型策略或整份Plan验收。

## 已执行结果

- RED：`build/slice272-local-question-e18-IkGtcK/result.json`，实际产品请求仍交父级双点问题，0模型注入即失败。
- 修复后方法门：`build/slice272-local-question-e18-5HtFDM/result.json`，实际请求及独立来源审核都得到同一本次观察；父级问题、原proofContract与完整授权保留；注入结论先经过保存来源读取确认，再进入独立审核，未批准Plan；冷恢复保持。2次显式注入、0真实Provider/Native/生产写。
- 同一次命令的控制部分未过：夹具没有旧Native场景的恢复接口，不是新模型或生产失败。已通过的方法门不重跑。
- 控制门单独补验：`build/slice272-local-question-e18-v0Q8Ic/result.json`，`--control-only`退出0。采用实际保存work/evidence队列，隔离夹具排除历史Native水合事件；仅验证public returnInvestigation收回未执行部署、返回完整草案作者、成功回执不变与冷重开回交幂等。不能声称此门验证了Native场景水合。0模型注入/真实Provider/Native/生产写。

## 本次diff范围

1. `roster-workflow-fact-inquiry-v1.mjs`：方法、主问题与原问题身份均使用既有同源本次谓词；父级问题/理由/proofContract单列保留。
2. `roster-review-data-questions-v1.mjs`：审核的父级背景读取同一parentObligations，不再把局部问题重复标作父级。
3. `roster-workflow-experiment-owner-v1.mjs`：后继保留原任务身份，批次返回先判本题是否已答，而非默认还需行动。
4. `roster-inquiry-premise-boundary-v1.mjs`：说明与新旧投影一致；parent proof不扩张局部执行权限。
5. 具体bug脚本`debug-slice272-local-question-e18.mjs`及本记录；不改Native/原稿/已付费原件，不新增模型审核角色。

真实运行：修前一次请求8bb29bd7 / 回复ea49c69c共77285 units、Provider10055ms，越界工作单尚未执行。修后将使用现有同产品控制回交，不删除原失败或重演成功前缀。最终策略质量及整组准出仍未证明。

## 真实回交与新任务

public returnInvestigation已保存a4bbb57b，r23/e4945。作者两次回复6fd85e2f、6687f31a（含12份原证据补读确认）后cb180f7e保存：承认上批菜单已答，由作者重新授权单Marine部署及后态菜单，而非事实角色擅自扩大。未改表/Plan、未答父级控点；169240＋228734 units。

新方法请求f04d4714实际主问题是这次单部署后态，parentObligations保留双点原问及proofContract；回复341d9afe、74a15881限定单单位，不再把父级控点当本次全量任务。73378＋97974 units。E18真实输入投影生效，但不是策略收敛或部署成功证明。

随后b0f94cb7拒绝空部署参数，系统自动交给参数修复；b491b1f8提出只读队形前置（267136 units），没有猜坐标。但de9bedeb发现旧场景身份接线缺口，实际查到了初始场景；已停递归纠错并转E19工程门。E18阶段含修前一次共6个真实回复913747 units，原费用账全部保留。修复请求约266k输入为Medium体积/性能项，未在本次修改prompt裁剪或另起性能测试。
