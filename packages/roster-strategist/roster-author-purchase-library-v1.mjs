import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';

import {createStarcraftTmgOutputContractV1 as createContract, outputContractRefStarcraftTmgV1 as contractRef} from '../structured-generation/output-contract-registry-v1.mjs';

const readAt = (entry, pointer) => ({evidenceNumber: entry.number, pointer});

export async function prepareRosterAuthorPurchaseLibraryV1({request, directory, readArtifact, editable}) {
  if (!editable || request.roundKind !== 'roster_workflow_strategy_decision') return request;
  const visible = directory.filter(entry => entry.availability === 'available'
    && entry.artifactRef && entry.access !== 'missing');
  const current = visible.filter(entry => entry.validity === 'current');
  const menuSource = current.find(entry => entry.id === 'product:builder-menu');
  if (!menuSource) return request;
  const menu = await readArtifact(menuSource.artifactRef);
  if (!Array.isArray(menu.unitCandidates) || !Array.isArray(menu.tacticalCandidates)) return request;

  const rules = new Map();
  for (const entry of current) {
    const match = /^(unit-source|support-source):(.+):[a-f0-9]{64}$/u.exec(entry.id);
    if (match && entry.kind === 'official_source') rules.set(match[1] + ':' + match[2], entry);
  }

  async function purchase(item, index, unit) {
    const field = unit ? 'unitCandidates' : 'tacticalCandidates';
    const source = rules.get((unit ? 'unit-source:' : 'support-source:') + item.recordKey);
    const body = source ? await readArtifact(source.artifactRef) : null;
    const available = body?.recordKey === item.recordKey;
    const effects = available ? (unit ? body.abilities : body.rule?.boosts) : [];
    return {
      recordKey: item.recordKey, name: unit ? item.unitName : item.cardName,
      ...(unit ? {slot: item.armySlotType, compositions: item.compositionOptions.map(option =>
        ({kind:option.compositionKind,minerals:option.mineralCost,slots:option.occupiedArmySlots})),
        unique:item.isUnique,upgrades:(item.purchasableUpgrades??[]).map(u=>({name:u.upgradeName,cost:u.mineralCostByComposition}))}
        : {gas: item.vespeneGasCost, grants: Object.fromEntries(Object.entries(item.armySlotsAdded ?? {})
          .filter(([, count]) => count > 0))}),
      effects: Array.isArray(effects) ? effects.map(effect => effect.name).filter(Boolean) : [],
      menuRead: readAt(menuSource, '/' + field + '/' + index),
      rulesRead: available ? readAt(source, unit ? '/abilities' : '/rule') : null,
      ...(unit && available ? {profileRead: readAt(source, '')} : {}),
    };
  }

  const [units, cards, skills] = await Promise.all([
    Promise.all(menu.unitCandidates.map((unit, index) => purchase(unit, index, true))),
    Promise.all(menu.tacticalCandidates.map((card, index) => purchase(card, index, false))),
    Promise.all(current.filter(entry => entry.kind === 'strategy_skill' && entry.id.startsWith('skill-source:'))
      .map(async entry => {
        const layer = entry.id.split(':')[1];
        const skill = {layer, ...readAt(entry, '/guidance')};
        const body = await readArtifact(entry.artifactRef);
        return {...skill, topics: (body.guidance ?? []).map((item, index) => ({
          title: item.title, ...readAt(entry, '/guidance/' + index),
        }))};
      })),
  ]);
  const importedExperience = visible.filter(entry => entry.id.startsWith('imported-experience:'))
    .map(entry => ({title: entry.title, validity: entry.validity, ...readAt(entry, '/record')}));
  const currentExperiments = current.filter(entry => entry.id.startsWith('conditional-experience:'))
    .map(entry => ({title: entry.title, ...readAt(entry, '')}));
  const library = {
    kind: 'roster_author_purchase_library', version: 1, faction: menu.faction.recordKey,
    menuTruncated: menu.bounds?.truncated ?? null, units, cards, skills, importedExperience, currentExperiments,
    mineralBudget:menu.mineralBudget,vespeneLimit:menu.vespeneLimitForBudget,startingSlots:menu.faction.startingArmySlots,
    requiredCardGroups:(menu.armyBuildingConstraints??[]).filter(row=>row.factionRecordKey===menu.faction.recordKey),
    navigationOnly: true, ordering: 'original_frozen_menu',
    instruction: 'Use the mission and matchup to identify materially different tactics across the own purchase menu. '
      + 'Batch the rulesRead or profileRead entries for relevant units and cards and the relevant skill topics with the read command. '
      + 'Opening an indexed menuRead or rulesRead also delivers its paired price or official rules for that exact item. Copy numbered skill topic pointers from this index. Use catalogue for additional sources. '
      + 'Check conditions before applying imported experience. Current experiments are scoped lab observations. '
      + 'An empty importedExperience means this seat has no visible imported experiences here. '
      + 'Design your own roster with explicit edits and ask Builder to audit it. Budget examples are optional feasibility checks. '
      + 'Give the chosen idea, a materially different alternative and the trade-off, citing sources actually read. In matchupUse select the exact topic that affected this decision and describe its effect, or explicitly explain non-use. A read alone does not establish use.',
  };
  const nodes = request.promptNodes.filter(node => node.kind !== library.kind);
  const assignmentIndex = nodes.findIndex(node => node.kind === 'workflow_role_assignment');
  nodes.splice(assignmentIndex < 0 ? 0 : assignmentIndex, 0, library);
  const assignment = nodes.find(node => node.kind === 'workflow_role_assignment');
  const empty = assignment?.inputs?.draft?.value?.candidateInput;
  if (/^product:initial-army-and-plan(?::(?:empty-builder-v1|builder-ledger-v1|repair))*$/.test(assignment?.workId??'') && empty?.units?.length===0 && empty.tacticalCardRecordKeys?.length===0) {
    nodes.unshift({kind:'initial_purchase_authority',version:1,requireCandidate:/:(empty-builder-v1|builder-ledger-v1)(:|$)/.test(assignment.workId),
      instruction:'你是这张空军表的作者，当前即可从本席菜单自主报一份实际候选和初步 Plan。未有已审计候选正是此步骤的起点。提交 revise 的 unitsToUpsert、tacticalCardRecordKeys 和 Plan；产品会在确认前用当前 Builder 验表并把实际数值交还给你。目标首份就花满 2000 矿和气上限。若需先读价格或规则，请用 read 成批打开你自己要比较的单位和卡。当前空表无法参战，保留空表并等待旁人选购不能完成本任务。'});
  }
  return withMatchupChoice({...request, promptNodes: nodes, contextHash: hash({original: request.contextHash, promptNodes: nodes})}, library);
}

export function expandRosterAuthorPurchaseReadsV1(library, requested) {
  if (!library || library.version !== 1 || !requested.length) return requested;
  const handles = new Map();
  const key = row => row.evidenceNumber + ':' + row.pointer;
  for (const item of [...library.units, ...library.cards]) {
    if (!item.rulesRead) continue;
    handles.set(key(item.menuRead), item.rulesRead);
    handles.set(key(item.rulesRead), item.menuRead);
    if (item.profileRead) handles.set(key(item.profileRead), item.menuRead);
  }
  const result = [...requested];
  const seen = new Set(requested.map(key));
  for (const row of requested) {
    const linked = handles.get(key(row));
    if (linked && !seen.has(key(linked))) {
      result.push(linked);
      seen.add(key(linked));
    }
  }
  return result;
}

export function unreadRosterPurchaseRulesV1(library, recordKeys, hasRead) {
  if (!library || !recordKeys.length) return [];
  const selected = new Set(recordKeys);
  return [...library.units, ...library.cards]
    .filter(item => selected.has(item.recordKey) && item.rulesRead && !hasRead(item.rulesRead))
    .map(item => ({recordKey: item.recordKey, ...item.rulesRead}));
}

export function rosterMatchupChoiceFormV1(library) {
  const topics = library?.skills.find(skill => skill.layer === 'matchup')?.topics ?? [];
  if (!topics.length) return null;
  const titles = [...new Set(topics.map(topic => topic.title))];
  const unused = '本次选择未采用对抗条目';
  const title = {type:'string',minLength:1,maxLength:4096,
    ...(titles.length < 64 ? {enum:[unused,...titles]} : {})};
  return {topics,unused,schema:{type:'object',additionalProperties:false,
    properties:{topic:title,impact:{type:'string',minLength:1,maxLength:4096}},
    required:['topic','impact']}};
}

function decisionVariants(schema) {
  const command = schema?.properties?.command;
  return (command?.anyOf ?? (command ? [command] : [])).filter(branch =>
    (branch.properties?.decisions || branch.properties?.decision) && branch.properties.action?.enum?.some(
      action => action === 'finish' || action === 'decide'));
}


function openingPurchaseCommand(schema, matchupUse, library) {
  const finish = decisionVariants(schema).find(branch=>branch.properties.decisions?.items?.anyOf);
  const revision = finish?.properties.decisions.items.anyOf.find(branch=>branch.properties?.mutation?.properties?.unitsToUpsert);
  if (!revision || !revision.properties.disposition || !revision.properties.strategicChanges) return null;
  const mutation = revision.properties.mutation.properties;
  const text = {type:'string',minLength:1,maxLength:4096};
  const object = properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
  // All strategic content is authored. The opening only has additions, so no
  // previous selections, removed units or retained Plan sections need encoding.
  const units=structuredClone(mutation.unitsToUpsert);
  units.minItems=1;
  units.items.properties.recordKey={...units.items.properties.recordKey,enum:library.units.map(u=>u.recordKey)};
  const cards=structuredClone(mutation.tacticalCardRecordKeys.anyOf.find(s=>s.type==='array'));
  cards.items={...cards.items,enum:library.cards.map(c=>c.recordKey)};
  const command = object({action:{...text,enum:['propose_opening']},units,cards,
    summary:text,scoreRoute:mutation.plan.properties.scoreRoute.anyOf.find(s=>s.type==='object'),
    deployment:mutation.plan.properties.deploymentConcept.anyOf.find(s=>s.type==='object'),
    purposes:mutation.plan.properties.componentPurposes.anyOf.find(s=>s.type==='array'),
    alternatives:revision.properties.alternatives,cited:revision.properties.evidenceNumbers,matchupUse});
  return {command,planFields:Object.keys(mutation.plan.properties)};
}
function expandOpeningCommand(output, planFields) {
  const c=output.command;
  const plan={...Object.fromEntries(planFields.map(field=>[field,null])),publicSummaryText:c.summary,
    scoreRoute:c.scoreRoute,deploymentConcept:c.deployment,componentPurposes:c.purposes};
  const decision={disposition:'revise',publicReason:output.publicReason,evidenceNumbers:c.cited,alternatives:c.alternatives,
    nextInvestigation:null,workflowBlocker:null,comparisonDesignRequest:null,dataQuestions:[],
    strategicChanges:[{intentPath:'/plan/rosterCandidate',beforeIntent:'Empty editable army',afterIntent:c.summary,decisionConsequence:output.publicReason}],
    mutation:{unitsToUpsert:c.units,unitIdsToRemove:[],tacticalCardRecordKeys:c.cards,rosterBranchSelection:null,
      rosterCandidateSelection:null,plan,retainedSectionReasons:[]}};
  return {...output,command:{action:'finish',decisions:[decision],matchupUse:c.matchupUse}};
}

function withMatchupChoice(request, library) {
  const form = rosterMatchupChoiceFormV1(library);
  if (!form || !decisionVariants(request.responseFormat?.schema).length || request.purchaseChoiceForm) return request;
  const original = request.responseFormat;
  const schema = structuredClone(original.schema);
  for (const branch of decisionVariants(schema)) {
    branch.properties.matchupUse = form.schema;
    branch.required.push('matchupUse');
  }
  const opening = request.promptNodes.some(n=>n.kind==='initial_purchase_authority') ? openingPurchaseCommand(schema,form.schema,library) : null;
  if(opening){
    const current=schema.properties.command;
    const requireCandidate=request.promptNodes.some(node=>node.kind==='initial_purchase_authority'&&node.requireCandidate);
    const commands=(current.anyOf ?? [current]).filter(branch=>!requireCandidate
      || !branch.properties.action?.enum?.some(action=>action==='finish'||action==='decide'));
    schema.properties.command=commands.length ? {anyOf:[opening.command,...commands]} : opening.command;
  }
  const component = {id:'roster.purchase_choice',version:'1.0.0',hash:hash(['roster.purchase_choice',original.outputContractRef])};
  const contract = createContract({id:component.id,version:opening?'1.3.0':'1.1.0',schemaName:'roster_purchase_choice_v1',providerSchema:schema,
    modelOwnedFields:Object.keys(schema.properties),hostOwnedFields:[],mapperRef:component,semanticValidatorRef:component,
    description:'The author identifies the matchup topic that affected the purchasing decision, or explains non-use.'});
  const responseFormat = {...original,schema,outputContractRef:contractRef(contract),schemaName:contract.schemaName};
  const maxOutputUnits = Math.max(request.maxOutputUnits ?? 0, opening ? 12288 : 8192);
  const userMessage = request.userMessage + '\nUse one concise batch of reads when the deciding rules are missing. For a decision, give compact public reasons and concrete selections; omit narrative repetition.';
  const message=opening ? userMessage+'\n空表首稿优先用 propose_opening，直接提交你选好的单位、完整卡组、得分和部署意图、用途与备选供 Native 预审。此时无需事先证明候选已获批准；每个单位独立实例 ID，分数与气由工具核算。先按完整首稿重报，不对被退回的军表做删除操作。按 startingSlots 加卡牌 grants 核算各槽，按单位编制 slots 计占用。用途条目每个 componentKind 与 instanceId 组合只写一次；多个同单位升级用途合并说明。必要时仍可先查资料。' : userMessage;
  return {...request,responseFormat,userMessage:message,maxOutputUnits,purchaseChoiceForm:{originalFormat:original,...(opening?{openingPlanFields:opening.planFields}:{})},
    contextHash:hash([request.contextHash,responseFormat,message,maxOutputUnits])};
}

export function unpackRosterMatchupChoiceV1(request, output) {
  if (!request.purchaseChoiceForm) return {request,output};
  if(request.purchaseChoiceForm.openingPlanFields && output?.command?.action==='propose_opening')
    output=expandOpeningCommand(output,request.purchaseChoiceForm.openingPlanFields);
  const {purchaseChoiceForm,...originalRequest}=request;
  const restored = {...originalRequest,responseFormat:purchaseChoiceForm.originalFormat};
  const command = output?.command;
  if (!command || typeof command !== 'object' || !['decide','finish'].includes(command.action) || !('decisions' in command || 'decision' in command)) return {request:restored,output};
  const {matchupUse,...originalCommand} = command;
  const library = request.promptNodes.find(node=>node.kind === 'roster_author_purchase_library');
  const form = rosterMatchupChoiceFormV1(library);
  const topic = form?.topics.find(entry=>entry.title === matchupUse?.topic);
  const valid = Boolean(typeof matchupUse?.impact === 'string' && matchupUse.impact.trim() && (topic || form && matchupUse.topic === form.unused));
  return {request:restored,output:{...output,command:originalCommand},
    choice:valid ? {...matchupUse,source:topic ? {evidenceNumber:topic.evidenceNumber,pointer:topic.pointer} : null} : null,
    invalid:!valid};
}

export function retainedPurchaseChoiceProjectionV1({work,request,reply}) {
  if (work.role !== 'roster_workflow_strategy_decision' || work.status !== 'needs_repair' || work.operationState?.pending
    || !request.purchaseChoiceForm || reply.receipt?.providerSchemaValid !== true
    || reply.receipt?.contextHash !== request.contextHash || !work.operationState?.calls?.some(call => call.replyRef === work.operationState?.correction?.originalReplyRef
      && call.receipt?.outputHash === reply.receipt?.outputHash && call.receipt?.contextHash === request.contextHash))
    return false;
  const projected=unpackRosterMatchupChoiceV1(request,reply.output);
  return Boolean(projected.choice && work.operationState.correction.errors.some(error => error.code === 'owner_criterion_wire_invalid'
    && error.issues?.some(issue=>issue.path === '$.command.matchupUse' && issue.code === 'required_field_missing')));
}
