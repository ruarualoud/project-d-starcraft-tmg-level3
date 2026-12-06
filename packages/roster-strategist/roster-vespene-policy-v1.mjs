// Editable-army strategy policy. Native Builder remains the legality authority.
export const ROSTER_VESPENE_POLICY_V1='Spend the full Native vespene allowance by default for an editable army. Retain a lower-gas combination only if its concrete tactical advantage over a credible legal full-gas configuration is demonstrated for this matchup and verified independently. Cite the full-gas builder_audit or Native full-gas candidate receipt and the rule interaction or resolved tactical measurement that establishes the advantage. A preference, a deferred test, an empty menu, identical strength or unused gas alone does not establish it. Choose the cards yourself. For a fixed army explain the imposed allocation.';

export function applyRosterVespeneTargetV1(facts){
  const gas=facts.vespene,editable=facts.rosterEditsAllowed===true;
  const limit=gas.amounts?.limit,spent=gas.amounts?.spent;
  Object.assign(gas,{targetRequired:editable,target:editable?limit:null,
    targetMet:editable&&Number.isFinite(limit)&&Number.isFinite(spent)?spent===limit:null,
    exhaustionRequired:editable,retentionAllowedWithReason:false,verifiedStrengthExceptionAllowed:editable});
  return facts;
}

export function needsRosterVespeneExceptionV1(facts){
  const amounts=facts?.vespene?.amounts;
  return facts?.rosterEditsAllowed===true&&Number.isFinite(amounts?.limit)&&Number.isFinite(amounts?.spent)
    &&amounts.spent<amounts.limit;
}

// The independent reviewer judges the direction, magnitude and relevance of the
// interaction. The host checks that the cited originals actually exist for this
// scope and include a legal full-gas comparator and a separate tactical source.
export async function verifyRosterVespeneEvidenceV1({state,facts,check,readArtifact}){
  if(!needsRosterVespeneExceptionV1(facts))return true;
  return check?.verdict==='supported'&&hasRosterVespeneComparisonSourcesV1({state,facts,evidenceRefs:check.evidenceRefs,readArtifact});
}

export async function hasRosterVespeneComparisonSourcesV1({state,facts,evidenceRefs,readArtifact}){
  if(!Array.isArray(evidenceRefs)||!readArtifact)return false;
  const current=state.evidence.find(row=>row.id==='draft:r'+state.draftRevision+':builder');
  if(!current)return false;
  const active=await readArtifact(current.artifactRef),ours=(active?.value??active)?.audit?.armyResourceBudgetResult;
  if(!ours?.factionCard?.recordKey||ours.vespeneSpent!==facts.vespene.amounts.spent)return false;
  const selected=new Set([ours.factionCard.recordKey,...ours.unitRows.map(unit=>unit.recordKey),
    ...ours.tacticalCardRows.map(card=>card.recordKey)]);
  let full=false,tactical=false;
  for(const ref of evidenceRefs){
    const entry=state.evidence.find(row=>row.id===ref.id&&row.artifactRef===ref.artifactRef);
    if(!entry||!Object.entries(entry.bindings??{}).every(([key,value])=>state.scope[key]===value))continue;
    if(entry.kind==='official_source'){
      const source=await readArtifact(entry.artifactRef);
      if(selected.has(source?.recordKey))tactical=true;
      continue;
    }
    if(entry.kind!=='tool_receipt')continue;
    const published=entry.id.startsWith('resource-full-gas:v1:');
    if(!published&&!entry.id.startsWith('tool:'))continue;
    const artifact=await readArtifact(entry.artifactRef),body=artifact?.value??artifact;
    if(!published&&body?.status!=='completed')continue;
    const receipt=published?body?.audit:body?.receipt;
    if((published||body.operation==='builder_audit')&&receipt?.status==='legal'){
      const other=receipt.audit?.armyResourceBudgetResult,cap=other?.vespeneLimit;
      if(other?.sideKey===ours.sideKey&&other.factionCard?.recordKey===ours.factionCard.recordKey
        &&other.mineralBudget===ours.mineralBudget&&other.mineralSpent===ours.mineralBudget
        &&other.vespeneSpent===facts.vespene.amounts.limit&&cap?.denominator>0
        &&cap.numerator===other.vespeneSpent*cap.denominator)full=true;
    }else if(body.operation==='compare_observations'&&body.comparisonDecisionEvaluation?.sourceAuthorityVerified===true
      &&receipt?.resultStatus==='ok'&&receipt.comparisonMeaning?.status==='observed'
      &&Number.isFinite(receipt.observation?.difference)&&receipt.observation.difference!==0)tactical=true;
  }
  return full&&tactical;
}
