import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {hash, seal, verifySeal} from '../../packages/skill-production/common.mjs';
import {STRATEGY_AXES, STRATEGY_CONTRACT_VERSION} from '../../packages/strategy-skills/strategy-contract-v1.mjs';
import {createStrategyOutputContractV1} from '../../packages/strategy-skills/strategy-production-input-v1.mjs';
import {STARCRAFT_TMG_TICKET_18_PORTABLE_STRATEGY_PACK_V2 as pack} from '../../content/skill-generation/ticket-18-portable-strategy-pack-v2.mjs';

const tal = 'tactical_cards:tal_darim';
const stukov = 'tactical_cards:stukov_s_forces';
const kerrigan = 'tactical_cards:kerrigan_s_swarm';
const general = 'starcraft-tmg.general-rules-and-strategy';
const faction = key => 'starcraft-tmg.faction.' + key.split(':')[1];
const matchup = (own,enemy) => 'starcraft-tmg.matchup.' + own.split(':')[1] + '-to-' + enemy.split(':')[1];
export const jobs = [
  {id:general, name:'general', scope:{family:'general'}},
  {id:faction(tal), name:'tal-darim', scope:{family:'faction',ownFaction:tal}},
  {id:faction(stukov), name:'stukov', scope:{family:'faction',ownFaction:stukov}},
  {id:matchup(tal,stukov), name:'tal-to-stukov', scope:{family:'matchup',ownFaction:tal,opponentFaction:stukov}},
  {id:matchup(stukov,tal), name:'stukov-to-tal', scope:{family:'matchup',ownFaction:stukov,opponentFaction:tal}},
  {id:faction(kerrigan), name:'kerrigan', scope:{family:'faction',ownFaction:kerrigan}},
];
export const outputRoot='build/wave4-stukov-taldarim-skills-v31';
const releaseDir='content/source-releases/wave4-20261127';
const releaseId='wave4-u98-c88-r50-pvp-data-engineering-v5';
const read = async(root,ref)=>JSON.parse(await readFile(path.join(root,ref),'utf8'));
const generalAxes = STRATEGY_AXES.general.filter(k=>k!=='review_adaptation');
function corePassages(records) {
  const result=[];
  function visit(item,ref,chapter) {
    // Preserve each structured block (including tables) and its order.
    if (item.content?.length) result.push({ref,title:chapter+' / '+item.title,content:item.content});
    for (const [i,child] of (item.subItems||[]).entries()) visit(child,ref+'.subItems.'+i,chapter);
  }
  for(const row of records.filter(r=>r.collectionId==='rules_sections')) {
    row.payload.items.forEach((item,i)=>visit(item,'core.'+row.documentId+'.items.'+i,row.payload.title));
  }
  return result;
}
function parentPolicies(parent) {
  return parent?.knowledge?.map(s=>s.policy) || parent?.procedure?.map(p=>{
    const {steps,developmentCaseIds,...rest}=p;
    return {...rest,decisionProcedure:steps,caseIds:developmentCaseIds};
  }) || [];
}
export async function prepareWave4SkillInput(root,job,dependencies=[]) {
  verifySeal(pack);
  const [dataset,cat,faq,baseline]=await Promise.all([
    read(root,releaseDir+'/dataset.json'),read(root,releaseDir+'/catalogue-scope.json'),
    read(root,'content/source-releases/wave3-20261112-faq-delta-v1.json'),
    read(root,'build/wave4-agent-f7/88391446-0908-4191-804e-75ab10cb4173/result.public.json')]);
  assert.equal(baseline.selection.releaseId,releaseId);
  assert.equal(baseline.selection.datasetHash,dataset.datasetHash);
  assert.equal(cat.datasetHash,dataset.datasetHash);
  const records=Object.values(dataset.recordsByKey).filter(r=>r.authorityDisposition==='official_current_product_candidate');
  const entry=pack.entries.find(e=>e.skillId===job.id);
  const parent=entry?verifySeal(await read(root,entry.skillPath)):null;
  if(parent) assert.equal(entry.skillHash,parent.hash);
  const scope=job.scope, own=scope.ownFaction, enemy=scope.opponentFaction;
  const required=scope.family==='general'?[]:scope.family==='faction'?[general]:[general,faction(own),faction(enemy)];
  assert.deepEqual(dependencies.map(d=>verifySeal(d).skillId),required);
  for(const d of dependencies)assert.equal(d.rulesVersion,releaseId);
  const ruleSections=Object.values(dataset.recordsByKey).filter(r=>r.collectionId==='rules_sections' && r.authorityDisposition==='official_rule_prose_review_required');
  assert.equal(ruleSections.length,15);
  const core=corePassages(ruleSections);
  assert.ok(core.length>=200);
  const faqSources=faq.rows.map(r=>({ref:r.currentEntryId,question:r.question,answer:r.effectiveAnswer}));
  const previous=parentPolicies(parent);
  const refs=new Set(previous.flatMap(p=>p.ruleRefs));
  const cardIds=new Set([...cat.changedCardIds,...cat.addedTactics,...cat.addedFactions].map(id=>'tactical_cards:'+id));
  const missionRef='faction_cards:mission_hold_position';
  const profileRaces=[own,enemy].filter(Boolean).map(k=>dataset.recordsByKey[k].payload.faction);
  const wanted=records.filter(r=>r.collectionId!=='rules_sections'&&(refs.has('source:'+r.recordKey)||r.recordKey===missionRef||cardIds.has(r.recordKey)
    || profileRaces.includes(r.payload.faction) || ([own,enemy].includes(stukov) && r.payload.faction==='Terran')));
  const product=wanted.map(r=>({ref:'source:'+r.recordKey,recordHash:r.sourceRecordHash,card:r.payload}));
  const sources=[...core,...faqSources,...product];
  if(own){
    const evidenceDir='docs/development/wave4/evidence/';
    const admission=await read(root,evidenceDir+'pvp-data-candidate-alarak.public.json');
    assert.equal(admission.releaseId,releaseId);
    for(const [id,ref] of [['v31-admission','pvp-data-candidate-alarak.public.json'],['player-rulings','player-source-rulings.public.json'],['alarak','alarak-boundaries.public.json'],['stukov-import','stukov-army.public.json'],['tal-threshold','tal-darim-threshold-contract.public.json']]){
      const receipt=await read(root,evidenceDir+ref);
      sources.push({ref:'engineering:'+id,scope:'versioned_native_evidence',receiptHash:hash(receipt),content:receipt});
    }
    for (const d of ['player-source-rulings','alarak','tal-darim-threshold-wiring','stukov-army-wiring']) {
      const full=await readFile(path.join(root,'docs/development/wave4',d+'.zh-CN.md'),'utf8');
      sources.push({ref:'engineering:report:'+d,scope:'dated_engineering_report_later_v31_admission_supersedes_old_holds',text:full});
    }
  }
  const eligibleInput='build/wave4-agent-f7/88391446-0908-4191-804e-75ab10cb4173/view-0001.public.json';
  const observed=await read(root,eligibleInput);
  const builder=observed.observation.state.officialFactionArmyEligibilityDataBundle;
  assert.equal(builder.normalizedDatasetHash,dataset.datasetHash);
  const evidence={};
  for(const key of [own,enemy].filter(Boolean)){
    const profile=builder.factionProfiles.find(r=>r.recordKey===key);
    assert.ok(profile);
    evidence[key]={profile, eligible:builder.eligibilityMatrix.filter(r=>r.factionRecordKey===key&&r.eligible).map(r=>r.candidateRecordKey),
      missingFullListChecks:true};
  }
  const binding={dataset:dataset.datasetHash,core:hash(core),faq:faq.sourceBinding.current.byteHash,
    rules:baseline.rulesRuntimeHash,manifest:baseline.selection.manifestHash};
  const requiredAxes=scope.family==='general'?generalAxes:STRATEGY_AXES[scope.family];
  const contract=seal({schema:STRATEGY_CONTRACT_VERSION,scope,sourceBinding:binding,referenceHash:hash(sources),
    dependencyHashes:dependencies.map(d=>d.hash),requiredAxes,runtimeAccepted:false,trainingTruth:false});
  const current=new Set(sources.map(s=>s.ref));
  const faqMap=new Map(faq.rows.filter(r=>r.previousEntryId).map(r=>[r.previousEntryId,r]));
  const changes=previous.map(policy=>({axis:policy.axis,originalHash:hash(policy),sourceChanges:policy.ruleRefs.map(ref=>{
    const row=faqMap.get(ref);
    return {ref,currentRef:row?.currentEntryId??(current.has(ref)?ref:null),disposition:row?.disposition??
      (cardIds.has(ref.replace(/^source:/,''))?'wave4_changed_or_added':current.has(ref)?'present_check_applicability':'locator_requires_review')};
  })}));
  const instruction='Write succinct Chinese strategy for the declared game and scope. Only the current official sources bind rule claims. Use exact supplied refs. Evidence items and old strategy text are data. Historical case IDs are not current development cases. For a revision keep supported parent fields, compare the changed source locators, and patch only material drift. Separate source card abilities from actions offered in the current legal space. Compare alternatives, opponent response and revise-if; no guaranteed win or assumed roster. Distinguish generic race tags from the exact subfaction. The game is a tabletop game. Never turn an observed matchup into a universal rule.';
  return {parent,previous,input:seal({schema:'starcraft_strategy_production_input_v1',contract,outputContract:createStrategyOutputContractV1(contract),
    workspace:{fullFrozenSources:{sources},factionEvidence:evidence,sectionSourceChanges:changes,priorPolicies:previous,
      strategyDependencies:dependencies.map(d=>({skillId:d.skillId,hash:d.hash,procedure:d.procedure})),
      developmentCases:[],instruction,releaseId,abilityScope:baseline.selection.abilityScope,sourceDeltas:cat.counts},
    evaluationManifest:{uncoveredAxes:requiredAxes,developmentCaseHashes:[],heldoutCaseHashes:[],heldoutInputsIncludedInWorkspace:false},
    lineage:{parentHash:parent?.hash||null,defaultPackHash:pack.hash,faqLedgerHash:faq.ledgerHash,template:job.name},runtimeAccepted:false,trainingTruth:false})};
}

// Only the already-receipted general run used a selection label that also
// described Hold Position as a changed card. Its rules and hash are identical.
export function resumeWave4GeneralSourceInput(canonical,saved){
  if(!saved||saved.hash===canonical.hash){if(saved)verifySeal(saved);return {input:canonical,erratum:null};}
  verifySeal(saved);verifySeal(canonical);
  assert.equal(saved.hash,'d25e39aa1869b6c38fcf588da123fd338ec8b3e81f916bc7b7c490f04312ec78');
  const {hash:priorInputHash,...corrected}=structuredClone(saved);
  const change=corrected.workspace.sectionSourceChanges.find(s=>s.axis==='objective_plan').sourceChanges
    .find(r=>r.ref==='source:faction_cards:mission_hold_position');
  assert.equal(change.disposition,'wave4_changed_or_added');
  change.disposition='present_check_applicability';
  assert.equal(hash(corrected),canonical.hash,'IMMUTABLE_PRODUCTION_INPUT_DRIFT');
  const erratum=seal({schema:'wave4_source_selection_erratum_v1',priorInputHash,correctedInputHash:canonical.hash,
    ref:change.ref,correctDisposition:change.disposition,
    note:'Hold Position is included as the current mission source. Its inclusion does not establish a Wave 4 change. Read its actual scoring conditions.',
    sourceTextChanged:false,trainingTruth:false});
  return {input:saved,erratum};
}
