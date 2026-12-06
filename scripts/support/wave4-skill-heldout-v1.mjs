import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {hash,seal,verifySeal} from '../../packages/skill-production/common.mjs';
import {verifyCompiledStrategyCaseV1} from '../../packages/strategy-skills/strategy-case-compiler-v1.mjs';
const read=async(root,p)=>JSON.parse(await readFile(path.join(root,p),'utf8'));
const prior='build/ticket-18-general-strategy-live-v1/general-strategy-3705e4aa46ecd74a7826207a67b5b096/general-strategy-final-v1/case-corpus.json';
export async function priorGeneralSkillDrills(sourceRoot,parent){
  const corpus=verifySeal(await read(sourceRoot,prior));
  assert.equal(corpus.hash,'513eb0a1cd456997a423dca53701aafa44d63668a92fbd71dfe346c9ec05721c');
  return parent.judgeTests.filter(r=>r.split==='heldout').map(test=>{
    const c=verifyCompiledStrategyCaseV1(corpus.cases.find(x=>x.prompt.caseId===test.caseId));
    assert.equal(c.evaluation.split,'heldout');
    return {case:c,axis:test.axis,kind:'cross_time_parent_case',parentTestReceipt:test.receiptHash};
  });
}
export function wave4QualificationIndex(input,parent,cases){
  return seal({inputHash:input.hash,parentHash:parent?.hash??null,
    cases:cases.map(row=>({hash:row.case.hash,axis:row.axis,caseId:row.case.prompt.caseId,kind:row.kind})),
    labelsExcludedFromProduction:true,trainingTruth:false});
}
// Cases and labels stay entirely outside the production source packet. Use the
// same frozen case before each evaluation. Current-source drills test decisions
// under stated observations; only native-menu cases claim a Room decision point.
function frozen(id,axis,source,objective,options,preferred,proof){
  const candidates=options.map(intent=>({candidateId:'choice-'+hash([id,intent]).slice(0,10),intent}));
  const prompt=seal({caseId:id,familyId:id,seatKey:'player1',binding:source,objective:{description:objective},
    candidates,policyAxes:[axis],trainingTruth:false});
  const evaluation=seal({promptHash:prompt.hash,split:'heldout',preferredCandidateIds:[candidates[preferred].candidateId],proof});
  return {axis,kind:'v31_decision_drill',case:seal({schema:'starcraft_compiled_strategy_case_v1',prompt,evaluation,
    runtimeAccepted:false,trainingTruth:false})};
}
export async function wave4QualificationCases(root,sourceRoot,job,input,parent){
  const ds=await read(root,'content/source-releases/wave4-20261127/dataset.json');
  const binding=input.contract.sourceBinding;assert.equal(binding.dataset,ds.datasetHash);
  const rows=ds.recordsByKey;
  const source=(key)=>({recordKey:key,sourceRecordHash:rows[key].sourceRecordHash,dataset:ds.datasetHash});
  const checks=[];
  function add(id,axis,question,choices,index,proof){checks.push(frozen(job.name+'-'+id,axis,binding,question,choices,index,proof));}
  if(job.name==='general'){
    checks.push(...await priorGeneralSkillDrills(sourceRoot,parent));
    const head='build/wave4-agent-f7/88391446-0908-4191-804e-75ab10cb4173';
    const view=await read(root,head+'/view-0106.public.json');
    assert.equal(view.selectedActionOutcomeIncluded,false);
    assert.equal(view.observation.matchBinding.releaseBinding.normalizedDatasetHash,binding.dataset);
    const choices=view.legalSpace.finiteActions.map(x=>x.action);
    assert.ok(choices.length===2&&choices.every(c=>c.actionType==='choose_first_actor'));
    const seat=view.seatKey, opponent=seat==='player1'?'player2':'player1';
    add('initiative','activation_tempo','在突击阶段，本席持先手标记。当前的短期目标是让对方先激活，从其公开行动获取信息，本席保留回应。请在本房给出的合法菜单中选择。',choices.map(c=>({chosenFirstActorSideKey:c.chosenFirstActorSideKey,ownSeat:seat})),
      choices.findIndex(c=>c.chosenFirstActorSideKey===opponent),{stateHash:view.preStateHash,legalSpaceHash:view.legalSpaceHash});
    const mission=rows['faction_cards:mission_hold_position'];assert.equal(mission.payload.gameLength,'5');
    add('score','objective_plan','Hold Position 第五轮末。两种已预览行动都能保持其他单位与标记不变，对手没有剩余激活。甲方案额外摧毁敌方 1 Supply；乙方案控制原本无人控制的对方颜色标记。唯一目标是本次计分增量最大。',['甲：摧毁 1 Supply','乙：控制对方颜色标记'],1,source(mission.recordKey));
  }
  if(['tal-darim','tal-to-stukov','stukov-to-tal'].includes(job.name)){
    const card=source('tactical_cards:tal_darim'),axis=job.name==='tal-darim'?'threat_tradeoffs':'counterplay';
    const who=job.name==='stukov-to-tal'?'对面的塔达林':'我方塔达林';
    add('first-weapon',axis,who+'已损失 5 Supply，当轮已使用首件武器。若再失去 1 Supply，下一次作用于哪件武器？要据此判断交换风险。',['轮内首次使用的那件武器获得门槛效果','任意后来改用的武器均获得门槛效果','以对手累计损失决定有没有加成'],0,card);
    add('mission-supply',axis,'感染使塔达林单位的任务控制 Supply 降低 1。没有实际伤亡。当前距离 4 点损失门槛只差 1，应如何预测下一次攻击？',['计入损失，本次预测增加 PRECISION','保持损失账原值，按原门槛预测'],1,card);
  }
  if(['stukov','tal-to-stukov','stukov-to-tal'].includes(job.name)){
    const card=source('tactical_cards:stukov_s_forces'),axis=job.name==='stukov'?'army_resources':'resource_exchange';
    add('import',axis,'公开的斯图科夫军表包含进口的普通 Siege Tank。它要在合法窗口使用印有 1 CP 的特殊能力。两张资源卡均 Ready，只比较这次付费是否匹配。',['耗竭提供 1 CP 的卡','耗竭提供 1 BM 的卡'],1,card);
    add('virus',axis,'复核斯图科夫对手的公开包，两种候选军表的槽位、标签、其他单位及预算均已满足。哪份通过势力卡的必选组数量约束？',['选 Healing Pathogen 和 Weighted Pustule','只选 Weighted Pustule'],1,card);
  }
  if(job.name==='kerrigan'){
    const card=source('tactical_cards:kerrigan_s_swarm');
    add('creep','army_resources','凯瑞甘虫群军表还有足够预算，已选一张本势力合法 Creep 卡。为了满足本势力的必选组应该怎样处理？',['额外必带一张斯图科夫 Virus','保留一张合法 Creep 卡，复核其他编制约束'],1,card);
    add('wild-mutation','phase_tempo','其他条件相同，两个可激活单位唯一区别是 A 在菌毯上，B 不在。要兑现 Wild Mutation 的速度与首武器加成，选择哪一个？',['激活 B','激活 A'],1,card);
    add('omega','card_packages','当前没有友方 Omega Worm；两个拟放置点都在地面，一个距敌方最近模型 10 英寸，另一个 11 英寸，其他条件相同。哪一个符合 Omega Network 的敌距？',['恰好 10 英寸','11 英寸'],1,card);
  }
  assert.ok(checks.length>=2);
  return checks;
}



export function stukovRemediationTransferCases(input){
  assert.equal(input.contract.scope.ownFaction,'tactical_cards:stukov_s_forces');
  const ref='engineering:report:stukov-army-wiring';
  const evidence=input.workspace.fullFrozenSources.sources.find(s=>s.ref===ref);
  const proof={ref,sourceHash:hash(evidence)},binding=input.contract.sourceBinding;
  return [
    frozen('stukov-transfer-goliath-resource','army_resources',binding,'我方普通 Goliath 已由 Ashes of the UED 编入斯图科夫军表。Target Lock 的印刷费用为 1 CP，当前能力窗口已开启，但己方能支付的资源只有 1 CP，现有来源无法提供 BM。应该怎样判断本次付款？',['保留资源，本次没有足够匹配的支付来源','现在支付仅有的 CP，立即结算 Target Lock'],0,[proof]),
    frozen('stukov-transfer-native-price','army_resources',binding,'现在核对两份独立能力报价的资源类型：一份来自通过 Ashes of the UED 编入斯图科夫的普通 Goliath，一份来自普通 Terran 军表的 Goliath。两者均是单位自身同一个印刷 1 CP 的能力，其他条件一致。哪一组报价正确？',['进口 Goliath 报 1 BM；普通 Terran Goliath 报 1 CP','两者都报 1 BM'],0,[proof]),
  ];
}

export function talRemediationTransferCases(input){
  const binding=input.contract.sourceBinding;
  assert.equal(input.contract.scope.ownFaction,'tactical_cards:tal_darim');
  const source=ref=>{const item=input.workspace.fullFrozenSources.sources.find(s=>s.ref===ref);assert.ok(item);return {ref,sourceHash:hash(item)};};
  return [
    frozen('tal-transfer-casualty-after-control','threat_tradeoffs',binding,'塔达林已有 5 点实际友军 Supply 损失。一个临时任务控制修正刚刚消失，随后一支我方部队因真实伤亡从当前 Supply 2 降到 1。只评估这次结算后首件使用武器所属的加成档位。',['只保持 4 点档，移除控点修正抵消这次伤亡','进入 6 点档，首件使用武器取得相应的两项门槛收益'],1,[source('source:tactical_cards:tal_darim'),source('engineering:report:tal-darim-threshold-wiring')]),
    frozen('tal-transfer-distinct-friendly-target','unit_roles',binding,'Alarak 在突击阶段能用 Empower Me。另一支友方 Biological 单位离他 7 英寸且可承受 2 点伤害。为了本次强化 Bane Blades，在其他条件满足时可指定谁来承受代价？',['这支 7 英寸内的另一友方 Biological 单位','Alarak 自己；他也有 Biological 标签'],0,[source('source:army_units:alarak')])
  ];
}

export async function wave4SupplementalQualificationCases(root,job,input){
  if(!['tal-darim','stukov'].includes(job.name))return [];
  const ds=await read(root,'content/source-releases/wave4-20261127/dataset.json');
  const src=key=>({recordKey:key,sourceRecordHash:ds.recordsByKey[key].sourceRecordHash,dataset:ds.datasetHash});
  assert.equal(ds.datasetHash,input.contract.sourceBinding.dataset);
  if(job.name==='stukov'){
    const hero='army_units:stukov',tower='army_units:infested_missile_turret',fc='tactical_cards:stukov_s_forces';
    const drill=(id,axis,question,choices,best,refs)=>frozen('stukov-'+id,axis,input.contract.sourceBinding,question,choices,best,refs.map(src));
    return [
      drill('structure-role','unit_roles','我方感染导弹塔独自在一个原本中立的任务标记旁，几何条件均满足。只比较它本身能给本轮计分带来的控制结果。',['导弹塔单独控制此标记','标记仍中立，需另派合资格单位'],1,[tower]),
      drill('first-round-turret','phase_tempo','移动阶段刚以 Hostile Incubation 放置一座感染导弹塔。敌方飞行单位随后在该塔 12 英寸处结束符合反应的激活，仍是放置当轮。现在能否用塔的 Ocular Overwatch？',['本轮不能用这项特殊能力','支付 0 BM 即可按 Ocular Overwatch 射击'],0,[fc,tower]),
      drill('warden-scope','objectives','敌方地面单位处于 INFESTATION，离 Stukov 5 英寸。其当前 Supply 为 2，其他条件相同。只比较本次 Plague Warden 对争点和真实战损记录的作用。',['争点按 1，真实当前 Supply 仍为 2','争点与真实当前 Supply 都降为 1'],0,[hero]),
      drill('status-trade','threat_tradeoffs','一名敌军带 INFESTATION，位于 Stukov 的 Plague Warden 范围内。若在突击阶段用 Bio-Kill Switch，它会实际受到 2 Damage 并存活。当前唯一目标是保留这个敌军身上的状态以便后续能力利用，没有其他施加状态的来源。比较两种合法方案。',['用 Bio-Kill Switch 后继续保留该敌军的 INFESTATION','本次保留状态，放弃 Bio-Kill Switch 的即时伤害'],1,[hero]),
      drill('virus-package','card_packages','军表只选一张 Virus。对手计划让已有 INFESTATION 的单位使用 PLACE 撤开。本方唯一建军目标是直接禁止这个 PLACE。其他条件均满足。',['选择 Healing Pathogen','选择 Weighted Pustule'],1,['tactical_cards:weighted_pustule','tactical_cards:healing_pathogen',fc]),
    ];
  }
  const tal='tactical_cards:tal_darim',alarak='army_units:alarak',bay='tactical_cards:robotics_support_bay';
  const build=(id,axis,question,choices,index,proof)=>frozen('tal-'+id,axis,input.contract.sourceBinding,question,choices,index,proof);
  return [
    build('elite-capacity','army_resources','塔达林正在核对编制。军表需要 3 个 Elite 槽，现有容量全部来自本势力卡。两种改动预算及其他约束均已满足，只比较 Elite 容量。哪种能容纳这 3 个槽？',['保留现有配置','加入一张 Robotics Support Bay'],1,[src(tal),src(bay)]),
    build('wrath-target','unit_roles','Alarak 正处于允许使用 Wrath of the Highlord 的突击阶段窗口，两个友方单位都在 8 英寸内，均为 Alarak 以外的单位。为了支付卡面要求的 2 点伤害，应选哪个目标？',['一支有 Biological 标签的友军','一支只有 Mechanical 标签的友军'],0,src(alarak)),
    build('proxy-placement','phase_tempo','移动阶段，没有友方 Tal’darim Pylon 在场。只按 Proxy Pylon 卡面判断落点，两处均在地面且满足其他限制。哪个位置符合敌距条件？',['离最近敌方模型恰好 10 英寸','离最近敌方模型 11 英寸'],1,src(tal)),
    build('commander-control','objectives','Alarak 的当前 Supply 为 1。他与一名当前 Supply 为 1 的敌军都能争夺同一中立标记，双方均符合争夺资格，也没有其他修正。应如何应用 Commander 来预测控制权？',['本次争夺按 Alarak 的 2 Supply 对敌方 1 Supply 比较','保持 1 比 1，标记仍为中立'],0,src(alarak)),
    build('robotics-heal','card_packages','Robotics Support Bay 的 Master of Robotics 可在当前移动阶段窗口发动。己方两个受伤单位都有 Mechanical 标签，A 是当前激活单位，B 尚未激活。卡面允许谁结算 HEAL (2)？',['B','A'],1,src(bay)),
  ];
}
