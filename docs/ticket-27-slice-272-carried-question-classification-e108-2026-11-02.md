# T27/S272 P1/P2/P5：保留必要问题分类与显式审核收尾（E108）

## 实际缺陷

D r25 作者71d2e7ce把联合R2到达/控制明确列为necessary_fact，并说明当前采用的控点主张依赖它；连续性审核aa0b86ee却以“Plan已披露未证”为由supported，dataQuestions为空。产品finalAssessment没有保留该问题为阻塞。没有发现联合证据，不能将这一审核当作路线已证。

源头不是规则计算：readiness把必要问题压成文字/来源ID，丢了分类、理由；连续性审核检查了checkId覆盖，却没有要求既有问题的分类收尾。不是单纯添加更多审核角色。

## 生产合同与施工范围

|阶段|Producer → Consumer|约束|
|---|---|---|
|保存作者义务|已提交作者决策 → readiness|保留原问题、原classification、理由和原件来源；历史分类不自动变成永久必要|
|审核输入|readiness → 当前连续性审核|每条carry附原分类和原因。允许证据回答、实际Plan变化带来的合理取代、纠正原分类；不能仅披露未知就当事实成立|
|审核输出|既有dataQuestions → 结果验证/父级assessment|每条carry必须准确分类一次；来源/作者选择继续走已有校验。不由Host猜策略或生成事实|
|历史恢复|旧完整回复 → 下一现有review round|保留旧回复/费用/轮次，不重写旧结果，不清计数；缺分类的原结果不能准出|
|冷恢复|同Product持久状态 → 后继|缺口仍显式，父级仍待必要事实或作者决定；不启动Native或对局|

本项不增加联合时序工具、不扩大实验权限、不要求所有不确定性都做实验、不强迫改军表。修复只确保必要与可延期问题可解释地被分类处理。若模型明确承认事实未证却认为它可作为未来条件，须说明当前采用主张为何不依赖该事实；其合理性仍由实际语义审核判断，不能宣称此工程门证明策略更优。

## 验证

仅复现这一具体bug，使用原D和原付费回复的隔离副本，同Product finalAssessment/requestFinalReviews/advance，禁止Provider/Native/原D写。先RED，再修改生产端，再一次GREEN：原错误不能静默通过；新审核收到分类/原因；旧回复进入局部纠错；冷恢复后显式necessary_fact回到父级，保持草案与原件不变。

当前：设计和具体反例脚本已写，尚未运行RED。正式3/7，T27 5/6、T23 33/36，余272/248/249/250，新局0/12。

## 实际工程记录

- rlgFDY：同Product RED，原aa0b86ee的空分类支持结论确被旧父级接受；0Provider/Native。
- 源修三个模块：readiness保留原分类/理由与来源，read-role复用既有dataQuestions逐carry覆盖检查，data-questions集中定义该检查。旧连续性审核使用下一现有轮，原回复/计数/账本不改；其他域不重跑。
- HlpgUd：原误放行已被父级拒绝；真实产品请求携带原分类/原因；重放原回复进入局部纠错。两门通过。余门夹具错误地假定下一步必是完成，未把实际局部修改协议当输入合同。
- 只续保存断点：首次余项因夹具使用整份finish而非实际repair/checkPatches失败，qUZ1St已保存精确错误与冷断点。一个中途夹具任务9195因已知status/action字段错误取消，保留cancelled记录。没有重跑前两门或修改原D。
- 夹具现从实际request.responseFormat/flaggedCheckIds构造明确标记的离线局部修改，沿qUZ1St断点继续；不清纠错计数。PID11916，build/e108-final-remainder.log。未完成前不发真实请求。

这是本轮夹具接线不足，不把它包装成模型错误；最终只有产品余门通过才允许原D载新码。

## 工程余门已通过

56k4bP/result.json通过：沿qUZ1St保存断点，仅补一次局部repair；冷Product保留失败/计数，正常接受明确necessary_fact，并在父级finalAssessment保留原问题；旧aa0b86ee、原D草案不变。与HlpgUd已通过两门合计覆盖本次三门，未重跑前两门。0真实Provider/Native/生产写。夹具失败如上保留，不将注入结论称为模型成果。

修改文件：roster-workflow-readiness-v1.mjs、roster-review-data-questions-v1.mjs、roster-workflow-read-role-v1.mjs；具体bug脚本debug-slice272-carried-question-classification-e108.mjs。公开短审核句柄仍由Host恢复，问题分类由模型显式给出；Host只检查原问题覆盖，不裁判路线可行性。

harnessLoopUsed:true；targetGames:StarCraft；promptPackRoutes:final_review→local_review_repair；harnessToolsCalled:同Product finalAssessment/requestFinalReviews/advance；uiTraceEvidence:本项无UI改动；agentDecisionEvidence:真实来源aa0b86ee、离线注入另标；memoryTraceEvidence:原问题/原判决/计数未清；trainingTraceCandidates:无，本项不是游戏经验；rollbackOrDemotionRules:若误放行必要未知或丢失原义务则不准出；userVisibleChecks:最终报告不得将未证写成已证。

## 原D真实采用：必要事实没有再被披露文字抹去

原D13861载新码，保持r25原军表/Plan；reviews只创建连续性round2，未重跑对手域。

|步骤|实际输入→输出|结果|
|---|---|---|
|读取准备|[脱敏请求](../build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/9467b07bb698f7f5de40294eb2117d05e3201b3eda1b8e18f6dc9bba81d5be44.json) → [原回复](../build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/8605c13c770b1f46616f9b2a2cdbdf964b0fa86d4fa541f91300dfd0ee2859e2.json)|6aa8ea42补读4份当前材料，未作结论|
|明确分类|[脱敏请求](../build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/650a3a15b50250c73a7f83aeb05b697c85fd74d57521b26520fb590eb36c0cab.json) → [原回复](../build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/301943a51368a13cb54167778d05d30312314a9811a08a441137a92d9101aa2d.json)|[c55e5c4b](../build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/c55e5c4b0551ef33d41cfbfccd8cf53059e58b713d81259812927ba15dcd2f81.json)正常提交，correction=null|
|父级判断|产品finalAssessment|联合到达保留necessary_fact，readyForRelease=false，未被conditional标签放行|

新模型结果把预算事实归answered_fact、已保存配置选择归authored_choice，联合R2到达/控制仍necessary_fact。相比旧aa0b86ee的空dataQuestions明确有改进：工程输入不再丢分类，真实模型和父级都保留必要缺口。该结果证明问题交接与分类生效，不证明原计划已可执行或策略更优。

两次真实返回455929 units（205822＋250107）；模型耗时15.668/29.937秒；0新Native，0军表/Plan修改，旧费用和旧审核全保留。正式3/7。原D r25/event8923；下一已提交地图map_and_arrival一次advance，消费已有2b03347c读取，不重放工具。观察build/e108-d-live.log同次结果，不重发。

## r25其余当前审核的实际续步

地图已完成：`8229805e4092d05561355b965a2aef15b7e21fcb6106b03f2494cfbd4cff03d0` 保留联合到达/控点必要缺口。随后六组件＋计分＋战损逐项读取/给结论：

|检查|结果原件|实际结论|
|---|---|---|
|组件用途|0195a5c32a6d2d15ef5d95486fff70f05ac15e05b0bfb314a685b7836d73c8ff|要求作者回应所选卡牌能力用途及资源取舍；这是可质疑的审核意见，不能当规则或强制买卡指令|
|实际库存|d6ea0e35a9bbc2155f1ba2b68640315f699467fb4c6c107c7aa9e25062965620|Host核对提取出的声明与当前Native库存一致；不独立证明提取完整性|
|购买约束|2482afe816c1c40317a20b223680c92b89d1b83aff0c48bd2d587e571977dc04|无未经支持的替换/不可购买约束|
|预算事实|4a73bd469220cd3a2baa02abcda888801d9e1ebcb1db3ab2926bb6dbd7570c2a|conditional，无必要问题；2000矿、110/200气一致|
|取舍声明|9a4ce5985334b0877f4e19f695da61228a7c57feec560e6befb562c7bdba8be2|已声明，非缺作者选择；不等于策略更好|
|机会成本|d551b5ba52f13ccfda55f988dd8ee12bab16db3cf1cd483cc1d2ffaa7766b361|conditional，无必要问题；与组件审核的意见分歧须保留给作者，不由Host择一通过|
|计分时机|8048b8797727b5858cddaf8ec73a120e02cf47c0a62e6b4ed6cf05e02e2101bd|计分来源可读；联合到达必要问题未解决，还保留一条Marine large历史问题，当前实际为四支small；后续须明确旧问题适用范围|
|战损|968422c621ebe9ed6c1f70b51dac6e01ef0852b2120fede3158ca0cd6d51b9c0|conditional，无必要问题；原件仅证明单模型损耗条件场景，不证明未来得分或累计损耗分布|

战损第二次输出选了三条尚未完整送达的原件；Host补读后，第三次真实确认正常完成，无重算Native。八项合计15次Provider返回、1,531,416 units、Provider计时132.362秒（不含工程组装/读取/持久化）；未观察到传输或格式失败，不含前面地图/连续性调用。源日志为 `build/e108-d-live.log` 的05:28Z后记录及 `build/e108-d-continuation.log`。观察接口重置后，原13861完成队列正常closed；35156只重开同D r25/event9141继续，未新建房间或清历史。

这说明当前分项审核和必要问题保存可以继续推进，不代表D最终准出或策略优越。下一是无模型的组件汇总与同一总体作者回交；不再重做上述已完检查。联合工具另见E109设计，尚未新增能力/执行权限。
