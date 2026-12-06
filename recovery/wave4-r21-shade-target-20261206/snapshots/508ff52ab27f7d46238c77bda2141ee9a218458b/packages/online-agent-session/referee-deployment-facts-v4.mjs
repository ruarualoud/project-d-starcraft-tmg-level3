// For a witnessed pair the referee owns observed outcomes and receipt identity.
// The model owns its choice, relative priorities and the effect on its plan.
export const refereeDeploymentFactsVersion = 'deployment_referee_facts_v4';
export const placementTradeoffVersion = 'deployment_placement_tradeoff_v5';
export const directedDeploymentVersion = 'deployment_directed_contact_v6';
export const scopedContactGoalVersion = 'deployment_directed_contact_goal_v7';
export const deploymentRoleGoalVersion = 'deployment_contact_roles_v8';
export const deploymentAssertionVersion = 'deployment_contact_assertions_v9';
const assessmentFields = ['changedAssumptions','opponentModelUpdates','unresolvedRisks','nextDecisionFocus'];
const record = properties => ({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const owns = (obj,key) => Object.hasOwn(obj ?? {},key);

// The probe has already been matched to the revision and BOTH exact placements.
// Read names and ownership from that same seat's visible observation. A deployment
// candidate is never a substitute for either participant in the charge.
export function bindDeploymentContact(observed, spatial, seatKey) {
  const participant = (id, relation) => {
    const matches = spatial.units.filter(u => u.unitId === id && u.sideRelation === relation);
    if (matches.length !== 1) throw Error('PLANNER_DEPLOYMENT_CONTACT_PARTICIPANT_INVALID');
    return matches[0];
  };
  const attacker = participant(observed.actor,'opponent');
  const target = participant(observed.target,'own');
  if (attacker.unitId === target.unitId || attacker.sideKey === seatKey || target.sideKey !== seatKey ||
      !target.modelIds?.includes(observed.targetModel)) throw Error('PLANNER_DEPLOYMENT_CONTACT_PARTICIPANT_INVALID');
  const identity = u => ({unitId:u.unitId,name:u.unitName || u.unitId,sideKey:u.sideKey,relation:u.sideRelation});
  return {factRef:observed.observedFactRef,proofRef:observed.evidenceRef,stateHash:spatial.stateHash,
    attacker:identity(attacker),target:{...identity(target),modelId:observed.targetModel}};
}

// The referee bounds factual claims. The seat decides how much the measured
// difference matters and can select either exact placement.
function contactWeights(selected, other) {
  if (selected.status === other.status) return [selected.status === 'reachable'
    ? 'same_tested_exposure' : 'same_tested_protection'];
  return selected.status === 'reachable'
    ? ['accept_exposure_for_other_gain', 'exposure_immaterial_to_goal']
    : ['protect_target_decisive', 'protect_target_secondary', 'protection_immaterial_to_goal'];
}

const benefitField = row => ({type:'string',enum:Object.keys(row.benefits)});

// In "A can reach B and C does not remove that exposure", C is the
// subject of a deployment consequence. It is not an argument of "reach".
// Only classify independent subjects, never an additional coordinated
// object ("A reaches B and C") or the target of a passive charge.
function deploymentContextText(clause, rows, owner) {
  const candidates = [...new Set(rows.flatMap(row => [row.unitId,row.unitName]))]
    .sort((a,b) => b.length-a.length).map(RegExp.escape).join('|');
  const subjectStart = '(?:^|,\\s*|\\b(?:and|but|while|whereas|although|because|if|since|yet)\\s+)';
  const candidate = '(?:'+candidates+')(?![\\w-])';
  const auxiliaries = '(?:(?:does|do|did|will|would|can|cannot|could|may|might|should|wouldn’t|doesn’t|doesn\'t|won\'t)\\s+)?(?:(?:not|never|also|still|directly)\\s+)*';
  const consequence = '(?:remov(?:e|es|ed)|eliminat(?:e|es|ed)|mitigat(?:e|es|ed)|chang(?:e|es|ed)|reduc(?:e|es|ed)|offset(?:s)?|prevent(?:s|ed)?|block(?:s|ed)?|preserv(?:e|es|ed)|accept(?:s|ed)?|leav(?:e|es))';
  const stake = '(?:this|that|the|its|our|some|any)\\s+(?:(?:same|tested|measured|remaining|resulting|immediate)\\s+)*(?:risk|exposure|threat|contact)\\b';
  const subject = new RegExp('('+subjectStart+owner+')'+candidate+'(?=\\s+'+auxiliaries+consequence+'\\s+'+stake+')','gi');
  // Deployment verbs also identify their own object when there is no suffix
  // on the unit name, e.g. "after deploying C, A can reach B".
  const deploymentObject = new RegExp('(\\b(?:deploying|fielding|choosing|selecting)\\s+'+owner+')'+candidate,'gi');
  return clause.replace(subject,'$1the deployment').replace(deploymentObject,'$1the deployment');
}

// Resolve the object of a deployment command as one roster reference, even
// when the seat prints both its instance ID and its display name. An ensuing
// contact claim can still name the same unit independently as a combatant.
function contactAssertionText(sentence, rows, owner) {
  const references = rows.flatMap(({unitId,unitName}) => {
    const id = RegExp.escape(unitId), name = RegExp.escape(unitName);
    return [id+'\\s+'+name,id,name];
  }).sort((a,b) => b.length-a.length);
  const command = new RegExp('((?:^|[,:]\\s*|\\b(?:and|then|if we|when we|we|I)\\s+)'+
    '(?:deploy|field|select|choose)\\s+'+owner+')(?:'+references.join('|')+')(?![\\w-])','gi');
  const text = sentence.replace(command,'$1the deployment');
  // Carry the original measured scope into every new assertion. A payoff
  // introduced by "so" cannot add a third party to the preceding engagement.
  // Ellipsis and a second claimed interaction still undergo the role check.
  const conclusions = text.split(/(?:,\s*|\s+)(?:so|therefore|hence|thus)\s+/iu);
  return conclusions.filter((part,index) => {
    if (index === 0) return true;
    const valuesDeployment = /\b(?:worth|payoff|prefer\w*|prioriti[sz]\w*|benefit\w*|costs?|supply|models?|screen|pressure|board presence|marker control)\b/iu.test(part);
    const assertsInteraction = /\b(?:charg\w*|attack\w*|reach\w*|unreachable|contact|engag\w*|target\w*|victim|expos\w*|threat\w*|(?:can|could|does|did|is|was)\s+(?:too|also|as well))\b/iu.test(part);
    const carriesPredicate = /^(?:can|could|does|did|is|was|will|would)\b/iu.test(part.trim());
    return !valuesDeployment || assertsInteraction || carriesPredicate;
  }).join(', ');
}

// A goal is still an intention. If it explicitly attributes a measured charge
// to two named units, reject a contrary reading there as well. Unrelated future
// combat plans are not additional geometric evidence.
function checkStatedContact(raw,input,error) {
  const {attacker,target} = input.directedContact;
  const parties = [attacker,target,...input.deploymentPair.map(r => ({name:r.unitName,unitId:r.unitId}))];
  const idsByName = new Map();
  for (const unit of parties) {
    for (const name of [unit.unitId, unit.name, unit.name.split(' (')[0]]) {
      const key = name.toLowerCase();
      if (!idsByName.has(key)) idsByName.set(key,new Set());
      idsByName.get(key).add(unit.unitId);
    }
  }
  const names = [...idsByName.keys()].sort((a,b) => b.length-a.length).map(RegExp.escape).join('|');
  const unit = '('+names+')';
  const owner = '(?:(?:the|our|their|my|friendly|own|opposing|enemy)\\s+)*';
  const active = new RegExp('(?<![\\w-])'+unit+'\\s+(?:(?:can|could|is|was|will)\\s+)?(?:attack(?:s|ing)?|charg(?:e|es|ing)|engag(?:e|es|ing)|reach(?:es|ing)?)\\s+'+owner+unit+'(?![\\w-])','gi');
  const passive = new RegExp('(?<![\\w-])'+unit+'\\s+(?:(?:can be|is|was|gets)\\s+)?(?:attacked|charged|engaged|reached)\\s+by\\s+'+owner+unit+'(?![\\w-])','gi');
  for (const text of [raw.plan?.currentGoal,raw.formationTacticalPurpose]) {
    if (typeof text !== 'string') continue;
    const witnessed = text.split(/[.!?;。！？；]/u).filter(sentence =>
      /\b(?:tested|witnessed|measured|certified|fixed[ -]roll)\b/i.test(sentence));
    const assertions = input.checkDeploymentAssertions
      ? witnessed.map(sentence => contactAssertionText(sentence,input.deploymentPair,owner)) : witnessed;
    for (const clause of assertions) {
      if (input.checkScopedContactGoal && /\b(?:charg\w*|attack\w*|contact|engag\w*|reach\w*|unreachable|expos\w*)\b/i.test(clause)) {
        // A placement modifies the test. A unit named as a combatant must
        // resolve to the tested pair. Decline ambiguous attributions rather
        // than interpreting another deployed unit as the victim.
        const asPlacement = new RegExp('(?<![\\w-])(?:'+names+')(?:[’\']s)?\\s+(?:placement|formation|deployment|landing)\\b','gi');
        const asParticipant = new RegExp('(?<![\\w-])'+unit+'(?![\\w-])','gi');
        const roleText = input.checkDeploymentRoles ? deploymentContextText(clause,input.deploymentPair,owner) : clause;
        const named = [...roleText.replace(asPlacement,'the placement').matchAll(asParticipant)];
        if (named.length) {
          const [first,second] = named;
          const matches = (mention,unitId) => idsByName.get(mention[0].toLowerCase()).has(unitId);
          const between = second ? first.input.slice(first.index+first[0].length,second.index) : '';
          const passiveReading = /\b(?:by|from)\b[^,;]*$/i.test(between);
          const from = passiveReading ? target : attacker, to = passiveReading ? attacker : target;
          if (named.length !== 2 || !matches(first,from.unitId) || !matches(second,to.unitId))
            throw error('PLANNER_DEPLOYMENT_CONTACT_PARTICIPANTS','In a measured engagement claim, use the opposing attacker and friendly target from the contact record. Describe each placement as a placement; put the intended payoff in a separate sentence.');
        }
      }
      for (const pattern of [active,passive]) {
        for (const match of clause.matchAll(pattern)) {
          const [source,destination] = pattern === active ? [match[1],match[2]] : [match[2],match[1]];
          if (!idsByName.get(source.toLowerCase()).has(attacker.unitId) ||
              !idsByName.get(destination.toLowerCase()).has(target.unitId))
            throw error('PLANNER_DEPLOYMENT_CONTACT_REVERSED','The tested charge is by opposing '+attacker.name+' against friendly '+target.name+'.');
        }
      }
    }
  }
}

function comparisonFields(selected, other, rows, contact) {
  const byPlacement = Object.fromEntries(rows.map(row => {
    const alternative = row === selected ? other : selected;
    return [row.placement, {...record({gain:benefitField(row), forgo:benefitField(alternative)}),
      description:row.unitName + ' at this exact placement: choose a gain and a benefit forgone from the competing placement.'}];
  }));
  const weight = {type:'string',enum:contactWeights(selected,other),
    description:'How the certified opponent-to-target contact comparison bears on your choice, within the tested scope.'};
  if (contact) return {byPlacement:record(byPlacement),contactAssessment:{
    ...record({[contact.factRef]:weight}),description:'Weight the tested charge by opposing '+contact.attacker.name+
      ' against friendly '+contact.target.name+'. Explain the value of the chosen deployment in plan.currentGoal.'}};
  return {byPlacement:record(byPlacement),contactWeight:weight,
    reason:{type:'string',minLength:1,maxLength:480,
      description:'Briefly explain why the chosen gain is worth its cost and risk for your current goal. Say what the tested contact difference or tie changes for you.'}};
}

function readPlacementTradeoff(decision, selected, other, rows, error, contact) {
  const fail = message => { throw error('PLANNER_DEPLOYMENT_PLACEMENT_TRADEOFF',message); };
  const {byPlacement,reason} = decision;
  let contactWeight = decision.contactWeight;
  if (contact) {
    const assessment = decision.contactAssessment;
    if (owns(decision,'reason') || owns(decision,'contactWeight') || !assessment ||
        typeof assessment !== 'object' || Array.isArray(assessment) || Object.keys(assessment).length !== 1 ||
        !owns(assessment,contact.factRef))
      throw error('PLANNER_DEPLOYMENT_DIRECTED_CONTACT','Weight only the current certified attacker-to-target fact. Keep the strategic valuation in plan.currentGoal.');
    contactWeight = assessment[contact.factRef];
  }
  if (!byPlacement || typeof byPlacement !== 'object' || Array.isArray(byPlacement) ||
      Object.keys(byPlacement).length !== rows.length || !rows.every(row => owns(byPlacement,row.placement)))
    fail('Compare gains and costs for both exact placement IDs on the current board.');
  for (const row of rows) {
    const entry = byPlacement[row.placement];
    const alternative = row === selected ? other : selected;
    if (!entry || Object.keys(entry).length !== 2 || !owns(row.benefits,entry.gain) ||
        !owns(alternative.benefits,entry.forgo)) fail('Bind each gain and forgone benefit to the corresponding side.');
  }
  if (!contactWeights(selected,other).includes(contactWeight)) fail('Weight the verified contact comparison for the selected placement.');
  if (!contact && (typeof reason !== 'string' || !reason.trim() || [...reason].length > 480)) fail('Give a short decision reason for this pair.');
  if (owns(decision,'priority') || owns(decision,'counterweight')) fail('Express the competing benefits once in the placement comparison.');
  return contact ? {byPlacement,contactWeight,certifiedContact:contact} : {byPlacement,contactWeight,reason};
}

export function refereeDeploymentSchema(schema, successorRefs, changeContext, tradeoffRows, contact) {
  const fields = schema.properties;
  const ordinary = {};
  for (const key of assessmentFields) {
    ordinary[key] = fields.assessment.properties[key];
    delete fields.assessment.properties[key];
  }
  fields.assessment.required = Object.keys(fields.assessment.properties);
  for (const key of ['publicPlanSummary','lifecycleAssessment','decisionChangeReview']) {
    if (!fields[key]) continue;
    ordinary[key] = fields[key];
    delete fields[key];
  }
  ordinary.lifecycleAssessment.properties.successorEvidenceRef = {type:'string',enum:['',...new Set(successorRefs)]};
  schema.required = Object.keys(fields);
  const review = ordinary.decisionChangeReview?.properties;
  for (const branch of fields.deploymentDecision.anyOf) {
    const props = branch.properties;
    if (props.priority) {
      delete props.selectedContact;
      delete props.alternativeContact;
      if (tradeoffRows) {
        const selected = tradeoffRows.find(row => row.placement === props.choice.enum[0]);
        const other = tradeoffRows.find(row => row !== selected);
        delete props.priority;
        delete props.counterweight;
        Object.assign(props,comparisonFields(selected,other,tradeoffRows,contact));
      }
      if (review) {
        const {factIds,assumptionRef,impact} = review.impacts.items.properties;
        const impacts = {...review.impacts,items:record({factIds,assumptionRef,impact})};
        const material = changeContext?.facts?.filter(fact => fact.material) ?? [];
        if (material.length && material.length <= impacts.maxItems) {
          const checks = Object.fromEntries(material.map(fact => [fact.factId, {
            ...record({assumptionRef,impact}),
            description: [fact.kind, fact.after?.name ?? fact.subject].join(' / '),
          }]));
          props.reflection = record({decisionEffect:review.decisionEffect,material:record(checks),
            additionalImpacts:{...impacts,minItems:0,maxItems:impacts.maxItems-material.length}});
        } else {
          props.reflection = record({decisionEffect:review.decisionEffect,impacts});
        }
      }
    } else {
      props.ordinary = record(ordinary);
    }
    branch.required = Object.keys(props);
  }
}

// Plans can still express strategic preferences and future contingencies. Catch
// the specific unconditional current-menu claims observed escaping into prose.
function contradictsWitnessedAlternatives(value) {
  if (Array.isArray(value)) return value.some(contradictsWitnessedAlternatives);
  if (value && typeof value === 'object') return Object.values(value).some(contradictsWitnessedAlternatives);
  if (typeof value !== 'string') return false;
  return value.split(/[.!?。；;！？]/u).some(clause => {
    if (/\b(?:if|unless|might|could|previously|assumed|next round|later|not the only)\b|如果|假设|并非唯一|不是唯一/u.test(clause.toLowerCase())) return false;
    return /\bno (?:other|alternative) (?:current |currently )?(?:legal|available) (?:actions?|deployments?|choices?) (?:exists?|remains?|is available)\s*$|\b(?:exactly|only) one (?:current |reserve |exact |verified |legal )*(?:deployment|deploy) (?:option|candidate)(?: that is (?:exact|legal)[^,;]*)?\s*$|(?:当前|目前)(?:没有其他合法动作|只有一个合法部署)(?:可选)?\s*$/iu.test(clause.trim());
  });
}

export function expandRefereeDeployment(raw,input,error) {
  const decision = raw.deploymentDecision;
  const fail = message => { throw error('PLANNER_DEPLOYMENT_REFEREE_FIELDS',message); };
  if (!decision || typeof decision.choice !== 'string') fail('Select a current deploymentDecision.choice.');
  if (!raw.assessment || Object.keys(raw.assessment).some(k => !['verdict','health'].includes(k)) ||
      [...assessmentFields,'publicPlanSummary','decisionChangeReview','lifecycleAssessment','successorEvidenceRef',
        'selectedContact','alternativeContact'].some(k => owns(raw,k)) ||
      ['selectedContact','alternativeContact'].some(k => owns(decision,k)))
    fail('The referee supplies the measured outcomes, assessment evidence, public summary and successor reference.');
  if (contradictsWitnessedAlternatives(raw))
    throw error('PLANNER_DEPLOYMENT_MENU_CONTRADICTION','Both witnessed deployments are current alternatives.');
  if (owns(raw,'placementTradeoff')) fail('Supply the placement comparison only in deploymentDecision.');
  const selected = input.deploymentPair.find(row => row.placement === decision.choice);
  const {ordinary,reflection,...choice} = decision;
  const result = {...raw,assessment:{...raw.assessment},deploymentDecision:choice};
  const context = input.decisionChangeReview;
  const full = context?.mode === 'full';
  if (!selected) {
    if (input.deploymentPair.some(row => row.candidateId === decision.choice)) fail('Use the measured placement entry for this unit.');
    const keys = [...assessmentFields,'publicPlanSummary','lifecycleAssessment',...(full ? ['decisionChangeReview'] : [])];
    if (!ordinary || owns(decision,'reflection') || Object.keys(ordinary).length !== keys.length ||
        keys.some(k => !owns(ordinary,k))) fail('Other candidates use their ordinary planning evidence.');
    for (const k of assessmentFields) result.assessment[k] = ordinary[k];
    result.publicPlanSummary = ordinary.publicPlanSummary;
    result.lifecycleAssessment = ordinary.lifecycleAssessment;
    if (full) result.decisionChangeReview = ordinary.decisionChangeReview;
    return result;
  }
  if (owns(decision,'ordinary') || full !== owns(decision,'reflection'))
    fail('Use only the measured choice, its competing priorities and the required change review.');
  const other = input.deploymentPair.find(row => row !== selected);
  if (input.placementTradeoffRequired) {
    if (input.directedContact) checkStatedContact(raw,input,error);
    const comparison = readPlacementTradeoff(decision,selected,other,input.deploymentPair,error,input.directedContact);
    result.placementTradeoff = {choice:selected.placement,...comparison};
    delete choice.byPlacement;
    if (input.directedContact) delete choice.contactAssessment;
    else {
      delete choice.reason;
      delete choice.contactWeight;
    }
    choice.priority = comparison.byPlacement[selected.placement].gain;
    choice.counterweight = comparison.byPlacement[selected.placement].forgo;
  }
  const observation = input.firstDeploymentFacts.observation;
  choice.selectedContact = selected.status;
  choice.alternativeContact = other.status;
  const scope = observation.scope;
  const check = 'Recheck the tested contact when positions, initiative or the roll change.';
  Object.assign(result.assessment,{changedAssumptions:[],opponentModelUpdates:[],unresolvedRisks:[scope],nextDecisionFocus:check});
  if (full) {
    if (!reflection || !owns(reflection,'decisionEffect')) fail('Specify how the current facts affect the plan.');
    let submitted = reflection.impacts;
    if (owns(reflection,'material')) {
      const required = context.facts.filter(fact => fact.material);
      const checked = reflection.material;
      if (Object.keys(reflection).length !== 3 || !checked || typeof checked !== 'object' || Array.isArray(checked)
          || Object.keys(checked).length !== required.length || !Array.isArray(reflection.additionalImpacts)
          || !required.every(fact => owns(checked,fact.factId)))
        fail('Assess each listed material fact for the current board.');
      submitted = required.map(fact => {
        const item = checked[fact.factId];
        if (!item || Object.keys(item).length !== 2 || !owns(item,'assumptionRef') || !owns(item,'impact'))
          fail('Choose the assumption and effect for each material fact.');
        return {factIds:[fact.factId],assumptionRef:item.assumptionRef,impact:item.impact};
      }).concat(reflection.additionalImpacts);
    } else if (Object.keys(reflection).length !== 2 || !Array.isArray(submitted)) {
      fail('Specify the plan effect and its cited impacts.');
    }
    const impacts = submitted.map(item => {
      if (!item || Object.keys(item).length !== 3 || !['assumptionRef','factIds','impact'].every(k => owns(item,k)) ||
          !Array.isArray(item.factIds)) fail('Use the current fact references, assumption and impact.');
      const facts = item.factIds.map(id => context.facts.find(f => f.factId === id));
      if (facts.some(f => !f)) fail('Use observed change facts from the current revision.');
      const reason = facts.map(f => f.kind + ' (' + f.subject + ')').join(', ') +
        ' / ' + item.assumptionRef + ' / ' + item.impact;
      return {...item,reason};
    });
    result.decisionChangeReview = {contextHash:context.contextHash,menu:context.menu,impacts,
      decisionEffect:reflection.decisionEffect,nextCheck:check};
    result.assessment.changedAssumptions = impacts.filter(i => ['weakens','invalidates'].includes(i.impact)).map(i => i.reason);
  }
  result.publicPlanSummary = {plan:raw.plan?.currentGoal,risk:scope,reviseIf:[check]};
  result.lifecycleAssessment = {currentPhase:input.roomProjection?.state?.phase,
    acknowledgesForfeitedCurrentActions:false,forfeitedCurrentActionTypes:[],plannedFollowUpActions:[],
    successorEvidenceRef:null,opportunityCostSummary:'Selecting '+selected.unitName+' for this deployment forgoes the competing '+other.unitName+' placement on this action.'};
  return result;
}
