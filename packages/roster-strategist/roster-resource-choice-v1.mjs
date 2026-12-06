import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {projectArmyBuilderResourceOptionsV1} from './army-builder-query-port-v1.mjs';
import {rosterDecisionInquiryDispatchV1} from './roster-workflow-fact-inquiry-v1.mjs';

// A required author operation, not a ranking/Rules veto. Native owns every
// purchase fact; the ordinary author still chooses revise/retain/investigate.
const sourceScope=scope=>Object.fromEntries(Object.entries(scope).filter(([k])=>k!=='plan'));
export function rosterResourceChoiceIdentityV1({draft,state}){
  return 'resource-additions:v2:'+hash({candidateInput:draft.candidateInput,scope:sourceScope(state.scope)});
}
export function rosterResourceChoiceRequiredV1({draft,verdict,amounts}){
  return draft?.mode==='editable'&&Boolean(draft.plan)&&verdict?.status==='legal'
    &&verdict.candidateHash===hash(draft.candidateInput)
    &&verdict.summary.mineralSpent===draft.candidateInput.mineralBudget
    &&Number.isFinite(amounts?.unspent)&&amounts.unspent>0;
}
// Keep a bounded set of distinct, non-displacing additions at each reachable
// amount. These are candidates to audit, never a strength ranking or an
// assertion that an exact fill is impossible when the bounded list is empty.
// Prefer different card memberships when a reachable amount has more
// combinations than can be retained. Scores describe overlap, never strength.
function spreadCardSets(lists,limit){
  if(lists.length<=1)return lists;
  const remaining=lists.map(cards=>({cards,keys:new Set(cards),distance:Infinity}));
  const result=[];
  let index=0;
  while(remaining.length&&result.length<limit){
    const [chosen]=remaining.splice(index,1);
    result.push(chosen.cards);
    let best=-1;
    for(let i=0;i<remaining.length;i++){
      const row=remaining[i];
      const shared=row.cards.reduce((sum,key)=>sum+Number(chosen.keys.has(key)),0);
      const union=chosen.cards.length+row.cards.length-shared;
      row.distance=Math.min(row.distance,union?1-shared/union:0);
      if(row.distance>best){best=row.distance;index=i;}
    }
  }
  return result;
}
export function boundedFullGasAdditionsV1(options,remaining){
  const byAmount=new Map([[0,[[]]]]),limit=8;
  for(const card of options){
    const cost=card.purchaseCost?.amount;
    if(!Number.isFinite(cost)||cost<=0||cost>remaining)continue;
    for(const amount of [...byAmount.keys()].sort((a,b)=>b-a)){
      const next=amount+cost;
      if(next>remaining)continue;
      const lists=[...(byAmount.get(next)??[]),...byAmount.get(amount).map(partial=>[...partial,card.recordKey])];
      byAmount.set(next,spreadCardSets(lists,limit));
    }
  }
  return byAmount.get(remaining)??[];
}
export async function prepareRosterResourceOptionsV1({draft,state,verdict,amounts,builderPort,resources,store,dispatch}){
  if(!rosterResourceChoiceRequiredV1({draft,verdict,amounts}))return null;
  const id=rosterResourceChoiceIdentityV1({draft,state});
  if(state.evidence.some(e=>e.id===id))return id;
  const menu=builderPort.enumerateArmyBuildingChoices({factionRecordKey:draft.candidateInput.factionRecordKey,
    scaleId:draft.candidateInput.scaleId,mineralBudget:draft.candidateInput.mineralBudget});
  const facts=projectArmyBuilderResourceOptionsV1({menu,candidateInput:draft.candidateInput,amounts});
  if(!facts)throw Error('ROSTER_RESOURCE_OPTIONS_CURRENT_SOURCE_MISMATCH');
  const menuRef=await store.put(menu),options=[];
  for(const row of facts.unselectedWithinGasBudget){
    const candidateInput={...structuredClone(draft.candidateInput),
      tacticalCardRecordKeys:[...draft.candidateInput.tacticalCardRecordKeys,row.recordKey]};
    const audit=builderPort.evaluateRosterCandidate(candidateInput);
    const auditRef=await store.put({candidateInput,audit});
    const rules=resources.supportRules.filter(source=>source.recordKey===row.recordKey);
    if(!rules.length)throw Object.assign(Error('ROSTER_RESOURCE_OPTION_RULE_SOURCE_MISSING'),{recordKey:row.recordKey});
    options.push({recordKey:row.recordKey,cardName:row.cardName,purchaseCost:row.purchaseCost,
      status:audit.status,summary:audit.summary??null,auditRef,candidateHash:audit.candidateHash,
      auditResultHash:audit.auditResultHash??null,
      rejection: audit.status==='legal'?null:audit.rejections??audit.rejection??audit.diagnostic??audit.audit??null,
      rules:structuredClone(rules)});
  }
  const fullGasOptions=[];
  for(const additions of boundedFullGasAdditionsV1(options.filter(row=>row.status==='legal'),amounts.unspent)){
    const candidateInput={...draft.candidateInput,tacticalCardRecordKeys:[...draft.candidateInput.tacticalCardRecordKeys,...additions]};
    const audit=builderPort.evaluateRosterCandidate(candidateInput);
    if(audit.status!=='legal'||audit.summary.vespeneSpent!==amounts.limit
      ||audit.summary.mineralSpent!==draft.candidateInput.mineralBudget)continue;
    const evidenceId='resource-full-gas:v1:'+hash({scope:sourceScope(state.scope),candidateHash:audit.candidateHash});
    await dispatch({type:'publish_evidence',id:evidenceId,title:'Native full-gas candidate: '+additions.join(', '),
      kind:'tool_receipt',bindings:sourceScope(state.scope),
      conditions:['Exact same baseline units plus these cards. Rules legality and costs only.'],
      value:{candidateInput,audit}});
    fullGasOptions.push({additions,evidenceId,candidateHash:audit.candidateHash,summary:audit.summary});
  }
  await dispatch({type:'publish_evidence',id,title:'Native-audited full-gas combinations, single-card additions and frozen card rules',
    kind:'tool_receipt',bindings:sourceScope(state.scope),
    conditions:['Each fullGasOptions row is an independently Native-audited complete combination on the exact current army. Single-card rows apply separately. Bounded coverage, no strength ranking.'],
    value:{schema:'roster_resource_addition_options_v1',version:2,fullGasOptions,candidateHash:hash(draft.candidateInput),
      bindings:sourceScope(state.scope),gasAmounts:structuredClone(amounts),selectedCardRecordKeys:structuredClone(draft.candidateInput.tacticalCardRecordKeys),
      menuRef,menuTruncated:facts.menuTruncated,unknownCostRecordKeys:facts.unknownCostRecordKeys,options,
      strategyRanked:false,trainingTruth:false}});
  return id;
}
export async function assessRosterResourceChoiceV1({draft,state,verdict,amounts,acceptedDecisions,readArtifact}){
  if(!rosterResourceChoiceRequiredV1({draft,verdict,amounts}))return {status:'not_required',complete:true};
  const evidenceId=rosterResourceChoiceIdentityV1({draft,state}),workId='product:'+evidenceId;
  for(const record of acceptedDecisions){
    const work=state.work.find(w=>w.id===record.workId),input=work?.inputs?.resourceOptions;
    const decision=record.decision;
    if(input?.source!=='evidence'||!['retain','revise'].includes(decision.disposition)
      ||rosterDecisionInquiryDispatchV1(decision).dispatch||decision.workflowBlocker
      ||decision.comparisonDesignRequest||decision.comparisonClosureRequest)continue;
    const entry=state.evidence.find(e=>e.id===input.id);
    if(!entry||!decision.evidenceRefs?.some(e=>e.id===entry.id&&e.artifactRef===entry.artifactRef))continue;
    const packet=await readArtifact(entry.artifactRef);
    if(packet.schema!=='roster_resource_addition_options_v1'||packet.version!==2
      ||Object.entries(packet.bindings).some(([key,value])=>key!=='plan'&&work.bindings[key]!==value))continue;
    const outcome=await readArtifact(record.outcomeRef);
    const sameScope=scope=>scope&&Object.entries(sourceScope(state.scope)).every(([key,value])=>scope[key]===value);
    const unchanged=['retain','retained','draft_unchanged'].includes(outcome.status)
      &&packet.candidateHash===hash(draft.candidateInput)&&sameScope(packet.bindings);
    // Adding a card rebuilds the selected army's Native source/rules context.
    // Compare current identity with the actual POST-commit event, not its
    // pre-purchase evidence. A later Plan-only edit does not repeat this choice.
    const commit=state.events?.findLast(e=>e.type==='draft_committed'&&e.workId===work.id
      &&e.receiptRef===record.outcomeRef&&e.revision===outcome.afterRevision);
    const committed=outcome.applied===true&&outcome.status==='draft_committed'
      &&outcome.beforeRevision===work.draftRevision&&outcome.afterRevision===outcome.beforeRevision+1
      &&outcome.armyAfterHash===state.scope.army&&outcome.armyBeforeHash===packet.candidateHash
      &&sameScope(commit?.scope);
    if(!unchanged&&!committed)continue;
    return {status:'completed',complete:true,evidenceId:entry.id,workId:work.id,
      decisionResultRef:record.resultRef,outcomeRef:record.outcomeRef,disposition:decision.disposition,
      strategyImprovementProven:false};
  }
  return {status:state.evidence.some(e=>e.id===evidenceId)?'author_choice_required':'native_options_required',
    complete:false,evidenceId,workId,gasAmounts:structuredClone(amounts)};
}
export function rosterResourceChoiceRequestV1(choice){
  return {id:choice.workId,inputs:{resourceOptions:{source:'evidence',id:choice.evidenceId,pointer:''}},
    question:{goal:'完成剩余气资源的明确选择。默认花满本席气上限。先按任务、对抗和自己的打法从完整菜单自由搭配。fullGasOptions 提供可按需对照的原生满气例表。自行提交的配置同样由原生写表器审计。',
      responsibility:'Host已经装配事实与合法性，不需要再查询相同单张追加。你负责用途和取舍；用现有联合修改端口更新卡牌及Plan用途，若拟采用低气强组合，列出同条件下的满气对照、原生审表回执和可验证的强度优势，并交独立审核。仅登记事实或提出调查不会完成此选择。',
      scope:'候选允许保留已有单位，也可以自行换卡。候选为空时可以进一步提出并审计新组合；只有经核实的低气强组合可获例外。菜单不是收益排名；各单张合法不代表组合必然合法，实际修改仍经Native审计。剩气不能留到对局花，也不能仅用“尚未证明更优”代替用途说明。',
      boundary:'卡牌规则中的条件/支付/时机是事实；你对实际单位、对手、地图和得分计划的收益判断是策略。只查询影响当前选择且材料未回答的事实，不要求证明未来对手行为。'}};
}
