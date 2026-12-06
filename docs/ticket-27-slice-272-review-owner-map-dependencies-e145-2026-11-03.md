# T27/S272 P2/P5：按实际审核依赖交付作者地图事实（E145）

## 新流程中的具体缺口

E144真实局部身份修复5c7412b8已保存，组件Host汇总9ec88171完成。产品已自动生成review-resolution:r29:decision，职责为component_choices＋plan_continuity；这两域的真实回交引用1559地图原件。现有E135交付却只按map_and_arrival域名匹配，因此该作者仍得重新找同一原件。尚未派发作者请求；原控制器10782已正常closed。不能再用模型调用去观察这个已知输入缺口。

## Producer / Consumer / 控制合同

- Producer：当前作者的typed domainReview工作依赖、reviewResolutionAuthorization所指定的同版本审核、审核的原result与注册来源。只使用真实check.evidenceRefs；不从自然语言猜地图需求。
- Consumer：同版本、同scope的审核回交策略作者。原地图作者路径保持；其他域只补实际引用且已完成的当前地图原件。
- 交付：复用唯一selectRosterCurrentMapSourcesV1和普通source/read合同，原geometry、mapBinding、toolProofScope。地图不存在/错scope/审核未完成/来源不匹配不得代用旧原件。
- 权限：作者保留战略取舍；此交接不承认审核意见、不证明联合控点、不增加实验权限，不改旧回复/当前军表Plan/计数。
- 范围：只修本次跨域作者事实交接。记录真实域依赖及所引用原件，不把所有地图或全历史塞给所有角色。

## 验证

使用当前D的实际新作者任务复现缺口；然后检查引用身份、错误地图/角色/审核状态/无typed来源边界。同Product捕获作者请求，确认当前Plan与审核问题保持、1559正文和证明范围实际已读；冷恢复相同且原D字节不变。0Provider/Native，工程通过前不调作者。只运行这一具体缺陷的门，不重跑E144或E135。

正式3/7，T27 5/6、T23 33/36；余272/248/249/250，D r29未接受，E–G未开始，实验0/12。

## 工程结果

3RAiNK实际RED→w0uGPq唯一GREEN 3/3、exit0。当前连续性回交作者确实收到1559原始地图与证明范围，citation_access登记已读；错误地图/角色/未完成审核/无typed边/错误审核授权均无交付。冷恢复问题、Schema、事实相同；原D字节未改，0Provider/Native。只改共享review-context，不修改模型判决/军表/Plan。已过不重跑；下一沿自动生成的原review-resolution:r29:decision首次真实执行，不新建任务。

## 首次真实返回与处理阶段中断

f5600fe9→2087e9c0已完整落盘，290124units、34.315秒；作者直接采用地图事实、没有重查或重复实验，拟修订reinforcementPolicyText并处理预算选择，仍保留两条necessary_fact。尚未提交。处理回复时23790触及V8约4GiB堆上限（structuredClone），SIGABRT；不是请求失败，pending=null/完整call已保存。不能重买回复或把提案算提交。下一利用现有read_role_saved_reply冷恢复，仅在--no-model进程解码保存回复；本次进程堆容量临时提高到6GiB，不是内存根因已修。

现有E26自动冷恢复准确选择f5600fe9/2087e9c0；28698使用6GiB、--no-model完成原回复解码，f009abea为evidence_reads_pending_recheck（24项已存来源），correction=null、calls仍1，0新Provider/Native，随后正常closed/exit0。此处不是新的格式错误；待同一作者确认已返回证据，提案仍未提交。单步内存峰值约6.2GiB RSS，容量提升仅临时恢复，长期状态复制压力仍待修。

## 实际证据确认与联合提交

第二答9ba1987c→4e56316c，533860units、39.679秒，在24项原件已读后明确确认原提案；原始outputHash与首次提案相同，属于正常来源确认，不计新的战略比较。结果8d03fcb2已evidence_ready，747a6a2c正式提交r29→r30/d26f5b2d。军表不变，唯一声明变化为deploymentConcept.reinforcementPolicyText：从“军表/预算待定后再定”改为“不留场外增援池、集中部署、条件失败时转消耗方案”。这是作者提案，尚未证明其与初始进场Supply/时序相容，不能当作已验证战术或全员第一回合可进场。

两项necessary_fact仍存在：全队路线/底盘合法性、第二回合同时控制1和3；没有新调查或Native执行，D未接受。作者已明确关闭矿物短缺选择并拒绝重复相同联合搜索，地图原件已引用，E145的真实输入修复有效。两答合计823984units，原中断无重买。

下一P1一致性缺口已从源码及实际请求确认：prepareRosterAuthorCommandV1支持两维questionState，但read-role只在纠错/特定owner handoff入口调用；首次作者及此正常sourceConfirmation仍使用旧classification完整输出。需先将两维合同和正常证据返回接到同一标准入口，保护旧付费请求语义，具体反例及同Product工程门后再调模型。不能把本次未解直接转为future_condition，也不再靠同输入复审逼收敛。

内存4GiB OOM为已观察工程问题，6GiB只是临时解码恢复；继续定位具体重复状态保留后修复，不从堆栈猜唯一根因。当前在r30保存边界关闭控制器，目标仍active，非用户暂停。

## 本轮差异

E144：roster-review-question-identity-v1新增Host问题身份映射，read-role接入正常/局部解码及旧请求隔离。E145：review-context沿typed审核依赖与原件身份交付地图事实。两个具体缺陷脚本各一次GREEN 3/3；报告、CURRENT_WORK、TASKS与一条持久经验已更新。无安装、删除、Git提交、数据刷新、子代理或新对局；完整P0–P6仍未验收。
