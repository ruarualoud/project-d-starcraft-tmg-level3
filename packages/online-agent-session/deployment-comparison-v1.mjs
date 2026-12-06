import { deploymentFireRelations, deploymentFireDirectionConflict } from './deployment-fire-direction-v1.mjs';
import {decisionBoardMarkers} from './movement-opportunity-v1.mjs';

export const DEPLOYMENT_COMPARISON_VERSION = 'reserve_entry_comparison_v1';
const maximumSearches = 24;
const distance = (a,b) => Math.hypot(a.xMilliInches-b.xMilliInches, a.yMilliInches-b.yMilliInches);
const isPoint = p => Number.isSafeInteger(p?.xMilliInches) && Number.isSafeInteger(p?.yMilliInches);

function seedForEntry(segment, markers, reach) {
  const a = segment.startCoordinate, b = segment.endCoordinate;
  if (![a?.x,a?.y,b?.x,b?.y,reach].every(Number.isFinite)) return null;
  const dx=b.x-a.x, dy=b.y-a.y;
  const choices=markers.map(marker=>{
    const target=marker.footprint.center;
    const u=Math.max(0,Math.min(1,((target.xMilliInches/1000-a.x)*dx+(target.yMilliInches/1000-a.y)*dy)/(dx*dx+dy*dy||1)));
    const origin={xMilliInches:1000*(a.x+u*dx),yMilliInches:1000*(a.y+u*dy)};
    const gap=distance(origin,target), scale=Math.min(1,reach/(gap||1));
    return {targetId:marker.objectId,gap,anchor:{
      xMilliInches:Math.round(origin.xMilliInches+scale*(target.xMilliInches-origin.xMilliInches)),
      yMilliInches:Math.round(origin.yMilliInches+scale*(target.yMilliInches-origin.yMilliInches))}};
  }).sort((l,r)=>l.gap-r.gap||l.targetId.localeCompare(r.targetId));
  return choices[0];
}

export function deploymentSurveyPlan(input) {
  const space=input.spatialActionSpace, obs=input.spatialObservation;
  if (input.roomProjection?.state?.phase!=='movement' || !Array.isArray(obs?.units)
    || !space?.finiteActions?.some(f=>f.action?.actionType==='pass')) return null;
  const markers=decisionBoardMarkers(obs.markers || []).filter(m=>m.kind==='mission_marker' && isPoint(m.footprint?.center));
  const reserves=(space.parameterDomains || []).filter(d=>d.actionType==='deploy'
    && d.constraints?.supply?.poolRequirementSatisfied===true && d.constraints?.entrySegments?.length);
  if (!reserves.length || !markers.length) return null;
  const units=reserves.map(d=>({candidateId:d.domainId,unit:d.pieceId,cost:d.constraints.supply.requestedSupply,
    available:d.constraints.supply.available,entries:d.constraints.entrySegments.map(e=>e.segmentId)}));
  const byUnit=reserves.map(d=>d.constraints.entrySegments.map(e=>{
    const seed=seedForEntry(e,markers,d.constraints.maxDistanceMilliInches);
    return {candidateId:d.domainId,unit:d.pieceId,cost:d.constraints.supply.requestedSupply,
      entry:e.segmentId,side:e.side,target:seed?.targetId??null,anchor:seed?.anchor??null};
  }));
  // Interleave units before second entries, keeping unsampled cells visible when the cap binds.
  const cells=Array.from({length:Math.max(...byUnit.map(list=>list.length))},(_,i)=>byUnit.flatMap(list=>list[i]?[list[i]]:[])).flat();
  return {units,cells,maximumSearches,markers:markers.map(m=>m.objectId),
    fielded:obs.units.filter(u=>u.sideRelation==='own').map(u=>u.unitId),
    opponents:obs.units.filter(u=>u.sideRelation==='opponent').map(u=>u.unitId)};
}

function matches(a,b) {
  return Boolean(a && b && ['roomId','stateRevision','stateHash','seatKey','matchBindingHash','legalSpaceHash'].every(k=>a[k]!=null && a[k]===b[k]));
}
export function boundDeploymentSurvey(input) {
  const survey=input.deploymentComparison, room=input.roomProjection?.room;
  return survey?.version===DEPLOYMENT_COMPARISON_VERSION && matches(survey.authority,{...room,
    seatKey:input.roomProjection?.viewer?.seatKey,matchBindingHash:input.roomProjection?.matchBinding?.bindingHash,
    legalSpaceHash:input.legalSpace?.legalSpaceHash}) ? survey : null;
}

export function surveyFormationRequest(cell,index) {
  return {requestId:'reserve-entry-'+index,queryKind:'space.solve_formation',arguments:{
    domainId:cell.candidateId,preferredAnchor:cell.anchor,maximumOptions:1,maximumCandidateAttempts:16,
    tacticalPurpose:'Measure one legal reserve placement from the indicated entry toward '+cell.target,
    formationObjectives:[{kind:'control_objective',weight:5,targetIds:[cell.target]}]}};
}

function nearestFriendlyCenter(slots,models) {
  let closest=null;
  for(const slot of slots || []) for(const model of models) {
    if(!isPoint(slot.position) || !isPoint(model.position)) continue;
    const gap=Math.round(distance(slot.position,model.position));
    if(!closest || gap<closest.gap) closest={unit:model.unitId,gap};
  }
  return closest;
}

function summarizeEndpoint(cell,receipt,authority,before,friendlyModels) {
  const summary={unit:cell.unit,candidateId:cell.candidateId,cost:cell.cost,entry:cell.entry,target:cell.target};
  if (!matches(receipt?.authority,authority)) return {...summary,status:'unknown'};
  const evidenceRef=receipt.queryReceiptHash?.slice(0,12);
  const o=receipt.result?.formationOptions?.[0];
  if (receipt.status!=='exact' || !receipt.rulesAuthority || !receipt.result?.rulesAuthority
    || receipt.result.domainId!==cell.candidateId || !o?.rulesAuthority || !o.completeFormationPlacementChecked
    || o.domainId!==cell.candidateId || !o.actionHash)
    return {...summary,status:receipt.reason==='RULES_QUERY_NO_LEGAL_FORMATION_OPTION'?'bounded_miss':'unknown',evidenceRef};
  const edges=o.relationshipComparison?.relationships || [];
  const marker=edges.find(e=>e.edgeKind==='objective_relationship' && e.targetId===cell.target);
  const improvements={};
  for(const e of edges.filter(x=>x.edgeKind==='objective_relationship')){
    const gap=e.minimumBaseEdgeDistanceMilliInches, baseline=before[e.targetId];
    if (Number.isFinite(gap) && (baseline?.empty || Number.isFinite(baseline?.gap) && baseline.gap>gap))
      improvements[e.targetId]=gap;
  }
  const enemies=edges.filter(e=>e.edgeKind==='unit_spatial_relationship' && e.relation==='opposed');
  const weapons={};
  for(const [label,key] of Object.entries({stationary:'currentRoundStationaryThreatProfileKeys',
    afterMoveBand:'moveThenAttackProfileKeys',exposedStationary:'enemyCurrentRoundStationaryThreatProfileKeys',
    exposedAfterMoveBand:'enemyMoveThenAttackProfileKeys',unresolved:'currentRoundStationaryThreatUnknownProfileKeys',
    unresolvedIncoming:'enemyCurrentRoundStationaryThreatUnknownProfileKeys'})){
    const hits=enemies.filter(e=>e[key]?.length).map(e=>[e.targetId,e[key]]);
    if(hits.length)weapons[label]=hits;
  }
  return {...summary,status:'exact',evidenceRef,actualEntry:o.canonicalParameters?.entrySegmentId??null,
    anchor:o.anchor,actionHash:o.actionHash,unitGap:marker?.minimumBaseEdgeDistanceMilliInches??null,
    contest:marker?.markerQualification?.eligibleToContest??null,improvedArmyGaps:improvements,
    nearestFriendlyCenters:nearestFriendlyCenter(o.slots,friendlyModels),enemyPairsMeasured:enemies.length,weapons};
}

export async function collectDeploymentSurvey(input,authority,query) {
  const plan=deploymentSurveyPlan(input);
  if (!plan) return null;
  let relationships=[];
  if(plan.fielded.length){
    const r=await query({requestId:'reserve-current-coverage',queryKind:'space.inspect_relationships',
      arguments:{intent:'control_objective',subjectUnitIds:plan.fielded,targetIds:[...plan.markers,...plan.opponents],maximumRelations:64}});
    if(matches(r?.authority,authority)) relationships=r.result?.relationships || [];
  }
  const baseline=Object.fromEntries(plan.markers.map(id=>{
    if(!plan.fielded.length) return [id,{empty:true}];
    const edges=relationships.filter(e=>e.toObjectiveId===id && plan.fielded.includes(e.fromUnitId)
      && Number.isFinite(e.minimumBaseEdgeDistanceMilliInches));
    const complete=new Set(edges.map(e=>e.fromUnitId)).size===plan.fielded.length;
    return [id,complete?{gap:Math.min(...edges.map(e=>e.minimumBaseEdgeDistanceMilliInches))}:null];
  }));
  const currentThreats=Object.fromEntries(plan.opponents.map(id=>{
    const edges=relationships.filter(e=>e.toUnitId===id && plan.fielded.includes(e.fromUnitId));
    if(new Set(edges.map(e=>e.fromUnitId)).size!==plan.fielded.length) return [id,null];
    return [id,{
      stationary:edges.filter(e=>e.threats?.fromTo?.currentRoundStationaryProfileKeys?.length).map(e=>e.fromUnitId),
      afterMoveBand:edges.filter(e=>e.threats?.fromTo?.moveThenAttackProfileKeys?.length).map(e=>e.fromUnitId),
      unresolved:edges.filter(e=>e.threats?.fromTo?.currentRoundStationaryUnknownProfileKeys?.length).map(e=>e.fromUnitId)}];
  }));
  const friendlyModels=(input.spatialObservation.models || []).filter(m=>plan.fielded.includes(m.unitId));
  const rows=[];
  for(const [i,cell] of plan.cells.entries()){
    if(i>=maximumSearches || !cell.anchor){rows.push({...cell,status:'not_sampled'});continue;}
    const receipt=await query(surveyFormationRequest(cell,i));
    rows.push(summarizeEndpoint(cell,receipt,authority,baseline,friendlyModels));
  }
  return {version:DEPLOYMENT_COMPARISON_VERSION,authority,units:plan.units,baseline,currentThreats,rows,
    searchLimit:maximumSearches,attemptLimitPerCell:16,optionsPerCell:1};
}


export function projectDeploymentSurveyForPlanning(survey) {
  const rows = survey.rows.map(row => {
    if (row.status !== "exact") return row;
    const baseline = survey.baseline?.[row.target];
    const before = Number.isFinite(baseline?.gap) ? baseline.gap : null;
    const after = !Number.isFinite(row.unitGap) ? null
      : before !== null ? Math.min(before, row.unitGap) : baseline?.empty ? row.unitGap : null;
    // Stored surveys use improvedArmyGaps for the resulting distances, including first presence.
    const {improvedArmyGaps, weapons, ...placement} = row;
    return { ...placement, fireRelations: deploymentFireRelations(row), nearestTeamGapAfterByObjective: improvedArmyGaps ?? row.nearestTeamGapAfterByObjective ?? {},
      teamGapBefore: before, teamGapAfter: after,
      teamGapReduction: before !== null && after !== null ? before - after : null };
  });
  const exact = rows.filter(row => row.status === "exact");
  // Only compare endpoints measured against the same marker. Equal gaps share a rank.
  const gapsByMarker = {};
  for (const row of exact) {
    if (row.target && Number.isSafeInteger(row.unitGap))
      (gapsByMarker[row.target] ??= []).push({ref:row.evidenceRef,unit:row.unit,gapMilliInches:row.unitGap});
  }
  for (const group of Object.values(gapsByMarker)) {
    group.sort((a,b)=>a.gapMilliInches-b.gapMilliInches);
    for (const item of group) item.fartherThanNearestMilliInches=item.gapMilliInches-group[0].gapMilliInches;
  }
  // Current on-table measurements are stored per opponent with lists of
  // friendly shooters. Preserve the difference between an empty and an unknown result.
  const currentThreats = Object.fromEntries(Object.entries(survey.currentThreats || {}).map(([targetUnitId, bands]) => [
    targetUnitId, bands === null ? null : Object.entries(bands).flatMap(([kind, shooters]) =>
      shooters.map(shooterUnitId => ({shooterUnitId, targetUnitId, measurement: {
        stationary: 'stationary', afterMoveBand: 'after_move_band', unresolved: 'unresolved_stationary',
      }[kind]}))),
  ]));
  return { ...survey, currentThreats, rows, gapsByMarker, sampledCoverage: {
    exactPlacements: exact.length,
    placementsWithOpponentMeasurements: exact.filter(row => row.enemyPairsMeasured > 0).length,
    outgoingAfterMoveBandRefs: exact.filter(row => row.fireRelations.some(f => f.measurement === 'after_move_band' && f.shooterUnitId === row.unit)).map(row => row.evidenceRef),
    scope: "Only the measured placements and opponent pairs. An after-move weapon band is conditional geometry."
  } };
}

// Check affirmative descriptions of the measured endpoint only. A target identifies
// the objective being measured, not a placement on that objective.
export function measuredDeploymentDistanceConflict(survey, row, description) {
  if (typeof description !== 'string' || !Number.isFinite(row.unitGap)) return null;
  const before = survey.baseline?.[row.target]?.gap;
  const reduction = Number.isFinite(before) ? Math.max(0, before - row.unitGap) : null;
  for (const clause of description.split(/(?<=[.!?])\s+|[;。；！？]/u)) {
    const markers = clause.match(/mission-marker-\d+/giu) || [];
    if (markers.some(id => id.toLowerCase() !== row.target)) continue;
    // Conditional possibilities and explicitly negated placements are not assertions.
    if (/\b(?:not|never|cannot|can't|wouldn't)\b[^,;]{0,50}(?:anchor|land|reach)|(?:并未|不能|无法|未能)(?:到达|抵达|落在)/iu.test(clause)) continue;
    const at = /(?:\b(?:anchor|lands?|placed) (?:exactly |directly )?(?:at|on) |\bit reaches |(?:落点位于|直接落在|抵达))\s*(mission-marker-\d+)/iu.exec(clause);
    const existingAnchor = at && /(?:\b(?:already|existing|previous|friendly unit)\b|原有|已有)[^,;]{0,48}$/iu.test(clause.slice(0,at.index));
    if (at && !existingAnchor && at[1].toLowerCase() === row.target && row.unitGap > 0)
      return 'The selected unit ends '+(row.unitGap/1000)+' inches from '+row.target+'. That marker names the measurement target. Describe the actual endpoint and the measured contest flag.';
    const gain = /\b(?:improv\w*|reduc\w*|shorten\w*|clos\w*)\b[^,;.!?]{0,90}\bby\s+(\d+(?:\.\d+)?)\s*(milli[- ]?inches|inches|inch\b|[″"])/iu.exec(clause);
    if (!gain || !/\b(?:gap|distance|marker|lane|approach)\b/iu.test(clause)) continue;
    const scale=/^milli/iu.test(gain[2])?1:1000;
    const precision=scale / 10 ** (gain[1].split('.')[1]?.length || 0);
    if (reduction === null || Math.abs(Number(gain[1])*scale-reduction)>precision/2)
      return 'The measured remaining distance is '+(row.unitGap/1000)+' inches. The verified reduction in the nearest friendly gap is '+(reduction===null?'unavailable because there is no numeric baseline':(reduction/1000)+' inches')+'. Compare first presence or positioning using those facts.';
  }
  return null;
}

// Each alternative has its own measured endpoint. nowRef identifies the focal
// endpoint even when another row offers the same unit at a different entry.
export function comparedPlacementFacts(row, focal) {
  return {ref:row.evidenceRef, unit:row.unit, entry:row.actualEntry, target:row.target,
    remainingMilliInches:row.unitGap,
    gapDeltaFromNowMilliInches:row.target && row.target===focal.target && Number.isSafeInteger(row.unitGap) && Number.isSafeInteger(focal.unitGap)
      ? row.unitGap-focal.unitGap : null, supply:row.cost, supplyDeltaFromNow:row.cost-focal.cost};
}

// The evaluation belongs to this alternative. Only adjudicate current geometric
// comparisons with a known target and baseline. Threat, future reach and
// comparisons to a third placement remain separate tactical judgments.
function endpointOrderConflict(row, focal, text) {
  const delta=comparedPlacementFacts(row,focal).gapDeltaFromNowMilliInches;
  if (delta==null) return null;
  for (const part of text.split(/[,;。；，！？]|(?<=[.!?])\s+|\b(?:but|whereas)\b/iu)) {
    const markerIds=Array.from(part.matchAll(/\b(?:mission[- ])?marker[- ](\d+)\b/giu),m=>'mission-marker-'+m[1]);
    if (markerIds.some(id=>id!==row.target)) continue;
    const relation=/\b(closer|nearer|farther|further|equidistant|same (?:remaining )?(?:gap|distance))\b/iu.exec(part);
    if (!relation || /\b(?:if|could|might|would|not|never|no longer|cannot)\b/iu.test(part)) continue;
    if (!markerIds.length && !/\b(?:measured|remaining gap|distance|endpoint|focal|selected placement)\b/iu.test(part)) continue;
    // A comparative with a different explicit baseline/subject cannot be
    // interpreted as row versus nowRef.
    const rhs=/\bthan\s+(?:the\s+)?(.+)/iu.exec(part);
    const focalName=focal.unit?.replaceAll('_',' ');
    if (rhs && !/^(?:focal|selected|chosen|nowRef)\b/iu.test(rhs[1]) &&
        !(focalName && rhs[1].toLowerCase().startsWith(focalName))) continue;
    const subject=part.slice(0,relation.index).trim().toLowerCase();
    if (focal.unit!==row.unit && focalName && (subject.startsWith(focalName+' ') || subject.startsWith('the '+focalName+' '))) continue;
    if (/\b(?:enemy|opponent|threat|transport|cover|support)\b/iu.test(part.slice(relation.index)) && !rhs) continue;
    const direction=/^(?:closer|nearer)$/iu.test(relation[1]) ? -1 : /^(?:farther|further)$/iu.test(relation[1]) ? 1 : 0;
    if (Math.sign(delta)!==direction)
      return row.unit+' ends '+row.unitGap+' milli-inches from '+row.target+'; '+focal.unit+' at nowRef ends '+focal.unitGap+
        ' from the same marker. This alternative is '+(delta===0?'equally distant':Math.abs(delta)+' milli-inches '+(delta>0?'farther':'closer'))+
        '. Use the measured order and explain any separate tactical preference.';
  }
  return null;
}

function placementComparisonConflict(survey, row, focal, text) {
  const describe = r => r.unit+' at '+r.actualEntry+' ('+r.evidenceRef+'), '+r.cost+' Supply';
  const evidence = 'Measured alternative: '+describe(row)+'. Selected comparison nowRef: '+describe(focal)+'.';
  const focalEntry = /\b(?:focal|selected)\s+((?:red|blue)-entry-\d+)\b/iu.exec(text);
  if (focalEntry && focalEntry[1].toLowerCase()!==focal.actualEntry)
    return evidence+' Use the actual focal entry. Identify a different comparison explicitly when discussing another row.';
  const measured = survey.rows.filter(r=>r.status==='exact' && Number.isFinite(r.cost));
  const words = s => s.toLowerCase().replace(/[_-]/gu,' ');
  const namedUnit = fragment => measured.find(r=>(' '+words(fragment).replace(/[^a-z0-9 ]/gu,' ')+' ').includes(' '+words(r.unit)+' '));
  const relation = /\b(?:(less|more|the same|equal)\s+supply(?:\s+cost)?\b|(?:lower|higher|same)\s+supply\s+cost\b|(?:less|more) costly in supply\b|cheaper(?=\s+than\b))/giu;
  for (const clause of text.split(/[;。；！？]|(?<=[.!?])\s+/u)) {
    for (const match of clause.matchAll(relation)) {
      const before = clause.slice(0,match.index), after = clause.slice(match.index+match[0].length);
      if (/\b(?:if|unless|might|would)\b/iu.test(clause) || /\b(?:no|not|never|without)\b[^,]{0,24}$/iu.test(before)) continue;
      const explicit = /^\s+(?:than|as|to)\s+([^,.;]+)/iu.exec(after);
      if (explicit && /^(?:necessary|needed|required|before)\b/iu.test(explicit[1])) continue;
      const rhs = explicit && namedUnit(explicit[1].split(/\b(?:and|but|while|which)\b/iu)[0]);
      if (explicit && !rhs && !/^(?:(?:the|this|our)\s+)*(?:focal|selected|chosen|nowRef)\b/iu.test(explicit[1])) continue;
      const lhsContext = before.split(/[,;]|\b(?:while|but|whereas)\b/iu).at(-1);
      const explicitSubject = /^\s*(?:the\s+)?([a-z_ -]{1,45}?)\s+(?:spends?|costs?|has|is|uses?)\s*$/iu.exec(lhsContext);
      const subject = explicitSubject && namedUnit(explicitSubject[1]) || row;
      const base = rhs || focal;
      const direction = /^(?:cheap|less|lower)/iu.test(match[0]) ? -1 : /^(?:more|higher)/iu.test(match[0]) ? 1 : 0;
      if (Math.sign(subject.cost-base.cost)!==direction)
        return evidence+' The measured Supply costs for '+subject.unit+' and '+base.unit+' are '+subject.cost+' and '+base.cost+'. Reassess the positional tradeoff at those costs.';
    }
  }
  return null;
}

// Compare affirmative current claims with positive evidence. A bounded miss or a
// future opponent arrival cannot establish what another placement rules out.
export function measuredDeploymentFactConflict(input, survey, row, description, focal) {
  if (typeof description !== 'string' || !row || !description.trim()) return null;
  const fireConflict = deploymentFireDirectionConflict(input, row, description);
  if (fireConflict) return fireConflict;
  if (focal) {
    const conflict = placementComparisonConflict(survey,row,focal,description) || endpointOrderConflict(row,focal,description);
    if (conflict) return conflict;
  }
  const alternative = row.actualEntry && survey.rows.find(other => other.status === 'exact'
    && other.evidenceRef && other.unit && other.unit !== row.unit && other.actualEntry === row.actualEntry
    && other.target === row.target);
  const observation = input.spatialObservation;
  const empty = observation?.stateHash === survey.authority.stateHash
    && observation?.coverage?.visibleModelCount === 0 && observation.units?.length === 0;
  for (const clause of description.split(/[.;!?。；！？]/u)) {
    if (/\b(?:if|unless|might|could later|previously thought|had assumed)\b|如果|假设|若对方|此前以为/iu.test(clause)) continue;
    if (alternative) {
      const exclusive = /\b(?:only this [^,]{0,60}(?:placement|deployment|unit) is legal|(?:is|as) the (?:only|sole) (?:exact |legal |verified |top[- ]entry )*(?:placement|deployment)|(?:no|none of the) other (?:reserve )?units? can legally deploy)|(?:唯一(?:合法|可合法)(?:的)?(?:部署|入场)|其他(?:所有)?(?:预备队|单位)(?:均|都)?(?:无法|不能)合法(?:部署|入场))/iu;
      const narrower = /\b(?:except|at (?:these|the proposed|this exact) coordinates|at (?:this|the) (?:exact |same )?anchor|(?:deployment|placement) (?:that|which|with|for)|for (?:this|the selected) (?:unit|formation|tank))\b|仅就该坐标|这个精确锚点|对该单位而言/iu;
      if (exclusive.test(clause) && !narrower.test(clause) && !/\b(?:not|never) (?:the )?(?:only|sole)\b|并非唯一|不是唯一/iu.test(clause))
        return 'Another unit, '+alternative.unit+', also has a referee-checked deployment from '+row.actualEntry+' toward '+row.target+' (receipt '+alternative.evidenceRef+'). Compare their consequences at the measured scope.';
    }
    if (empty) {
      const affirmative = /\b(?:enemy|oppos(?:ing|ition)|opponent.s?)\b[^,.;]{0,100}\b(?:can (?:already |now )?|is (?:already )?able to )(?:charge|engage)\b|(?:敌方|对手)[^，。]{0,32}(?:已能|现在能|可以立即)(?:冲锋|接敌)/iu;
      const denied = /\b(?:not confirmed|not established|not shown|no evidence|no proof|cannot confirm|unknown whether|does not (?:mean|prove|confirm|establish)(?: that)?)\b|尚未确认|没有证据|并未证实/iu;
      if (affirmative.test(clause) && !denied.test(clause))
        return 'The current seat observation contains zero fielded models. Deploying this reserve adds no opposing attacker. A later enemy arrival is conditional; this placement does not verify an enemy charge.';
    }
  }
  return null;
}

export function measuredDeploymentSelection(input,candidateId,ref,purpose) {
  const survey=boundDeploymentSurvey(input);
  const row=survey?.rows.find(r=>r.candidateId===candidateId && r.evidenceRef===ref && r.status==='exact');
  if(!row || !String(purpose||'').trim()) return null;
  const cell=deploymentSurveyPlan(input)?.cells.find(c=>c.candidateId===candidateId && c.entry===row.entry && c.target===row.target);
  if(!cell?.anchor) return null;
  const {domainId,...search}=surveyFormationRequest(cell,0).arguments;
  return {search:{...search,tacticalPurpose:String(purpose)},evidenceRef:ref,actionHash:row.actionHash};
}

export function citesDeploymentEvidence(comparison,ref) {
  return Boolean(ref) && ((Array.isArray(comparison.reserveEntryRefs) && comparison.reserveEntryRefs.includes(ref))
    || String(comparison.evaluation || comparison.reason || '').includes(ref));
}

// Each evaluated row already identifies a candidate and a placement at the frozen revision.
export function sharedReserveEvaluations(survey, passId, comparison, candidateComparisons) {
  const rows = new Map(survey.rows.filter(r=>r.status==='exact').map(r=>[r.evidenceRef,r]));
  const byId = new Map();
  for (const comparison of candidateComparisons) {
    if (typeof comparison?.candidateId !== 'string') continue;
    const row = rows.get(comparison.candidateId);
    const id = row?.candidateId ?? comparison.candidateId;
    const entry = byId.get(id) ?? {...comparison,candidateId:id,reserveEntryRefs:[]};
    if (row && typeof comparison.evaluation === 'string' && comparison.evaluation.trim()) {
      (entry.placementEvaluations ??= []).push({ref:row.evidenceRef,evaluation:comparison.evaluation});
      entry.reserveEntryRefs.push(row.evidenceRef);
    }
    byId.set(id,entry);
  }
  if (!Array.isArray(comparison?.otherPlacements)) return [...byId.values()];
  const seen = new Set();
  function add(id, evaluation, ref) {
    const previous = byId.get(id);
    if (!previous) byId.set(id,{candidateId:id,evaluation,reserveEntryRefs:ref?[ref]:[]});
    else if (ref && !previous.reserveEntryRefs.includes(ref)) previous.reserveEntryRefs.push(ref);
  }
  const focal = {ref:comparison.nowRef,evaluation:comparison.deployNow};
  for (const item of [focal,...comparison.otherPlacements]) {
    const row = rows.get(item?.ref);
    if (!row || typeof item.evaluation!=='string' || !item.evaluation.trim()) {
      const error = new Error('Use distinct current measured refs with a tactical evaluation. nowRef is already included.');
      error.code = 'PLANNER_RESERVE_COMPARISON_ROW_INVALID';
      error.reserveRepairField = item===focal ? 'reserveComparison' : 'otherPlacements';
      throw error;
    }
    if (seen.has(item.ref)) continue;
    seen.add(item.ref);
    add(row.candidateId,item.evaluation,item.ref);
  }
  if (passId && typeof comparison.waitInstead==='string' && comparison.waitInstead.trim()) add(passId,comparison.waitInstead,null);
  return [...byId.values()];
}

export function missingDeploymentComparisons(survey, comparisons) {
  const witnessed=survey.rows.filter(r=>r.status==='exact' && r.actualEntry===r.entry);
  const cited=witnessed.filter(r=>comparisons.some(c=>c.candidateId===r.candidateId && citesDeploymentEvidence(c,r.evidenceRef)));
  const costs=witnessed.map(r=>r.cost).filter(Number.isFinite);
  const extremes=costs.length ? [...new Set([Math.min(...costs),Math.max(...costs)])] : [];
  const missing=extremes.filter(cost=>!cited.some(r=>r.cost===cost)).map(cost=>'a measured '+cost+' Supply placement');
  const entries=[...new Set(witnessed.map(r=>r.actualEntry))];
  const used=new Set(cited.map(r=>r.actualEntry));
  if (used.size<Math.min(2,entries.length)) missing.push('another actual entry from '+entries.filter(e=>!used.has(e)).join(', '));
  return missing;
}

export function deploymentPassEvidence(survey,comparisons) {
  return missingDeploymentComparisons(survey,comparisons).length===0;
}

export function deploymentPurposeReview(survey,planner,receipt) {
  if (!survey || !matches(receipt?.authority,survey.authority) || receipt?.status!=='exact') return null;
  const unit=survey.units.find(u=>u.candidateId===planner?.recommendedCandidateId);
  if(!unit || receipt.result?.domainId!==unit.candidateId) return null;
  return {declaredPurpose:planner.formationSearchRequest?.tacticalPurpose,
    objectives:planner.formationSearchRequest?.formationObjectives,
    remainingSupply:unit.available-unit.cost,
    options:(receipt.result.formationOptions || []).map(o=>{
      const edges=o.relationshipComparison?.relationships || [];
      const improvements=Object.fromEntries(edges.filter(e=>e.edgeKind==='objective_relationship'
        && Number.isFinite(e.minimumBaseEdgeDistanceMilliInches) && (survey.baseline[e.targetId]?.empty ||
          (Number.isFinite(survey.baseline[e.targetId]?.gap) && e.minimumBaseEdgeDistanceMilliInches<survey.baseline[e.targetId].gap)))
        .map(e=>[e.targetId,e.minimumBaseEdgeDistanceMilliInches]));
      const opponents=edges.filter(e=>e.relation==='opposed');
      const targets=key=>opponents.filter(e=>e[key]?.length).map(e=>e.targetId);
      return {optionId:o.formationOptionId,entry:o.canonicalParameters?.entrySegmentId??null,
        nearestTeamGapAfterByObjective:improvements,currentStationaryTargets:targets('currentRoundStationaryThreatProfileKeys'),
        moveThenAttackBands:targets('moveThenAttackProfileKeys'),incomingStationaryBands:targets('enemyCurrentRoundStationaryThreatProfileKeys')};
    }),instruction:'Compare the stated purpose with these specific endpoints, including coverage, reserve timing and exposure. Retain the deployment when those tradeoffs support it. A marker that cannot be contested now settles only the immediate-control part of the purpose.'};
}

export const deploymentSurveyInstruction='An ordinary phase Pass forfeits all remaining movement actions for your side this phase, including reserve deployment. Compare waiting against the Plan and the measured alternatives across units and lanes. Use the actual Supply cost of each row; the minimum can be tied. Distances are in milli-inches. gapsByMarker orders measured endpoints at each marker from near to far, with ties and excess distance above the nearest. This ranks distance alone. unitGap is the deployed unit’s distance to the objective AFTER placement. nearestTeamGapAfterByObjective contains resulting distances for objectives gaining a nearer or first friendly base. Only teamGapReduction measures distance saved (teamGapBefore minus teamGapAfter). An empty board has no numeric starting distance: describe first board presence and the remaining distance; never claim that remaining distance as a reduction. currentThreats describes the existing army; compare it to the new unit’s outgoing and incoming weapon bands. nearestFriendlyCenters is center-to-center proximity to an existing friendly model, without any assumed support effect. Empty lists cover measured pairs only. Each fireRelations entry names its shooterUnitId and targetUnitId. after_move_band describes conditional reach after the shooter moves; future control, support, survival and VP remain uncertain. Each row samples one formation. Check actualEntry; other anchors, targets, formations and reserve combinations remain open. To take a measured deployment, use the row evidenceRef as actionSelection.ref, state your purpose in plan.currentGoal, and leave formationSearchRequested false. For a different formation use the domain candidate ID and request a search with your objectives and preferredAnchor. For a finite action use its current action ID. For either deployment or Pass use the same reserveComparison: evaluate nowRef in deployNow, evaluate waiting in waitInstead, and add the other measured placements you considered in otherPlacements. Cover the least and greatest witnessed Supply costs and two actual entries when available. Compare game consequences, not the cost of filling the form. Explain what waiting retains and which positional opportunity it gives up if the phase closes. Spending all Supply is optional.';
