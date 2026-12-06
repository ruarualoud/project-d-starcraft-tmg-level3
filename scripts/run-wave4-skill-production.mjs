import assert from 'node:assert/strict';
import path from 'node:path';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {prepareDshLoop} from '../packages/skill-production/loops.mjs';
import {openProductionStore} from '../packages/skill-production/store.mjs';
import {hash,seal,verifySeal} from '../packages/skill-production/common.mjs';
import {createStrategyStructuredWorkflowV2,materializeStrategyFieldPatchV2} from '../packages/strategy-skills/strategy-structured-workflow-v2.mjs';
import {validateStrategyProductionOutputV1} from '../packages/strategy-skills/strategy-production-input-v1.mjs';
import {experiment,openWave4ProductionProvider} from './support/wave4-original-openai-worker.mjs';
import {jobs,outputRoot,prepareWave4SkillInput,resumeWave4GeneralSourceInput} from './support/wave4-skill-source-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
import {setTimeout as delay} from 'node:timers/promises';
import {sessionCredentialArgument} from './support/wave4-session-key-v1.mjs';
import {wave4QualificationCases,wave4QualificationIndex,wave4SupplementalQualificationCases} from './support/wave4-skill-heldout-v1.mjs';
import {verifyWave4SourcePatch} from './support/wave4-source-adjudicated-patch-v1.mjs';

const [consent,jobName,runtimeRoot,existingProjection,priorSourceRoot]=process.argv.slice(2);
const job=jobs.find(j=>j.name===jobName);
if(consent!=='--reuse-original-key='+experiment||!job||!runtimeRoot||!existingProjection||!priorSourceRoot)throw Error('WAVE4_NAMED_PRODUCTION_INPUTS_REQUIRED');
const root=path.resolve(import.meta.dirname,'..'), out=path.join(root,outputRoot), lane=path.join(out,jobName);
const get=async file=>JSON.parse(await readFile(file,'utf8'));
const put=(file,x)=>writeFile(file,JSON.stringify(x,null,2)+'\n',{flag:'wx'});
const save=(file,x)=>atomicWrite(file,JSON.stringify(x,null,2)+'\n');
const required=job.scope.family==='general'?[]:job.scope.family==='faction'?[jobs[0]]:[jobs[0],
  ...[job.scope.ownFaction,job.scope.opponentFaction].map(key=>jobs.find(j=>j.scope.family==='faction'&&j.scope.ownFaction===key))];
const deps=await Promise.all(required.map(async j=>{
  const result=verifySeal(await get(path.join(out,j.name,'qualification.public.json')));
  const skill=verifySeal(await get(path.join(out,j.name,'skill.public.json')));
  assert.ok(result.passed&&result.skillHash===skill.hash);
  return skill;
}));
const {parent,previous,input:canonical}=await prepareWave4SkillInput(root,job,deps);
const prior=await get(path.join(lane,'input.public.json')).catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
const {input,erratum}=resumeWave4GeneralSourceInput(canonical,prior);
await mkdir(lane,{recursive:true});
const index=wave4QualificationIndex(input,parent,await wave4QualificationCases(root,priorSourceRoot,job,input,parent));
const indexFile=path.join(lane,'heldout-index.public.json');
try{await put(indexFile,index);}catch(e){
  if(e.code!=='EEXIST')throw e;
  assert.equal(verifySeal(await get(indexFile)).hash,index.hash,'FROZEN_QUALIFICATION_INDEX_DRIFT');
}
const extra=await wave4SupplementalQualificationCases(root,job,input);
if(extra.length){
  const extras=wave4QualificationIndex(input,parent,extra), file=path.join(lane,'supplemental-heldout-index.public.json');
  try{await put(file,extras);}catch(e){
    if(e.code!=='EEXIST')throw e;
    assert.equal(verifySeal(await get(file)).hash,extras.hash,'FROZEN_SUPPLEMENTAL_INDEX_DRIFT');
  }
}
if(erratum)await save(path.join(lane,'source-selection-erratum.public.json'),erratum);
await save(path.join(lane,'input.public.json'),input);
const records=new Map();
for(const k of ['notes','policy','review','decision']){
  const r=await get(path.join(out,'provider','capability-'+k+'.json'));assert.equal(r.ok,true);
  records.set(r.capabilityReceipt.outputContractRef.hash,r.capabilityReceipt);
}
const dsh=await prepareDshLoop(runtimeRoot,{sessionPolicy:'phased-v1',existingProjection});
const recipe=seal({task:experiment,job:job.id,inputHash:input.hash,dsh:dsh.binding.hash,
  dependencies:deps.map(d=>d.hash),protocol:'wave4-section-refresh-v1'});
const store=openProductionStore(path.join(lane,'production.sqlite'),{runId:job.name+'-v31',
  recipeHash:recipe.hash,maxCalls:240,maxCostMicros:500000000,maxTokens:80000000});
const provider=await openWave4ProductionProvider({authorizedExperiment:experiment,
  beforeSend:r=>put(path.join(lane,r.requestId+'.intent.json'),{requestId:r.requestId,contract:r.outputContractRef,bodyHash:hash(r.body)}),
  afterSend:(r,x)=>put(path.join(lane,r.requestId+'.receipt.json'),x)});
const receiptRegistry={resolve(req){const receipt=records.get(req.outputContractRef.hash);
  return receipt&&hash(receipt.providerProfileRef)===hash(req.providerProfileRef)?{ok:true,capabilityReceipt:receipt}:{ok:false};}};
async function sourceCorrection({axis,policy,review}){
  const checkpoint=seal({inputHash:input.hash,axis,policy,reviewHash:review.hash,
    findings:review.value.findings,independentReviewPassed:false});
  await save(path.join(lane,axis+'.needs-review.'+review.hash.slice(0,16)+'.public.json'),checkpoint);
  const file=path.join(lane,axis+'.source-patch.'+review.hash.slice(0,16)+'.public.json');
  const readPatch=()=>get(file).catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
  let record=await readPatch();
  if(!record&&process.argv.at(-1)===sessionCredentialArgument){
    console.log(JSON.stringify({event:'awaiting_source_adjudication',job:job.name,axis,patch:path.basename(file)}));
    const deadline=Date.now()+60*60*1000;
    while(!record&&Date.now()<deadline){await delay(2000);record=await readPatch();}
  }
  if(!record)throw Error('CURRENT_SOURCE_REVIEW_UNRESOLVED:'+axis);
  const patch=verifyWave4SourcePatch({record,input,policy,review});
  return {record,patch};
}
async function amendInterruptedReview({axis,policy}){
  const record=await get(path.join(lane,axis+'.interrupted-review.public.json')).catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
  if(!record)return null;
  verifySeal(record);assert.equal(record.inputHash,input.hash);assert.equal(record.axis,axis);
  const key='strategy-role.'+hash({input:input.hash,axis,stage:'current-source-audit',round:0,evaluation:null}).slice(0,48);
  const previous=verifySeal(store.artifact(key));
  assert.equal(previous.hash,record.quarantineHash);assert.equal(previous.code,'STRUCTURED_PROVIDER_AMBIGUOUS_SEND');
  assert.match(record.failedReceiptFile,/^structured-[a-f0-9]+\.receipt\.json$/);
  const {receipt}=await get(path.join(lane,record.failedReceiptFile));
  assert.equal(receipt.receiptHash,record.transportHash);assert.equal(receipt.requestMayHaveBeenSent,true);
  const snapshot=await get(path.join(lane,'faction-decisions-'+record.factionDecisionsHash+'.public.json')).catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
  const notes=verifySeal(snapshot??await get(path.join(lane,'faction-decisions.public.json')));
  assert.equal(notes.hash,record.factionDecisionsHash);assert.equal(notes.inputHash,input.hash);
  const add=notes.sections.find(s=>s.axis===axis);
  const ruleRefs=[...new Set([...policy.ruleRefs,...add.sources.map(s=>s.ref)])];
  for(const s of add.sources)assert.equal(hash(input.workspace.fullFrozenSources.sources.find(x=>x.ref===s.ref)),s.sourceHash);
  assert.ok(!policy.decisionProcedure.includes(add.step));
  return seal({axis,priorPolicyHash:hash(policy),interruptedReview:record.hash,
    policy:{...policy,ruleRefs,decisionProcedure:[...policy.decisionProcedure,add.step]},
    method:'faction_card_amendment_after_incomplete_response',runtimeAccepted:false});
}
async function refocusInterruptedTeach({axis,original}){
  const file=path.join(lane,axis+'.interrupted-teach.public.json');
  const record=await get(file).catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
  if(!record)return null;
  verifySeal(record);verifySeal(original);
  assert.equal(record.schema,'wave4_interrupted_teach_sources_v1');assert.equal(record.inputHash,input.hash);
  assert.equal(record.axis,axis);assert.equal(record.quarantineHash,original.hash);
  assert.equal(original.stage,'teach');assert.equal(original.code,'STRUCTURED_PROVIDER_AMBIGUOUS_SEND');
  assert.equal(original.outcome.candidateRef,null);
  assert.match(record.receiptFile,/^structured-[a-f0-9]+\.receipt\.json$/);
  assert.equal(original.outcome.issueRef.id,record.receiptFile.replace('.receipt.json','.issue'));
  const {receipt}=await get(path.join(lane,record.receiptFile));
  assert.equal(receipt.receiptHash,record.transportHash);assert.equal(receipt.requestMayHaveBeenSent,true);
  const cards=record.focus.map(({ref,sourceHash})=>{
    const source=input.workspace.fullFrozenSources.sources.find(s=>s.ref===ref);
    assert.ok(source?.card&&hash(source)===sourceHash);return source;
  });
  assert.ok(cards.length&&record.question);
  return seal({sourceReviewRecord:record.hash,interruptedRoleHash:original.hash,question:record.question,primarySources:cards});
}
const flow=createStrategyStructuredWorkflowV2({input,store,dsh,providerAdapter:provider.adapter,omitUntraceableTeachingNotes:true,bindExactFactionScope:true,refocusInterruptedTeach,
  capabilityReceiptRegistry:receiptRegistry,egressBinding:provider.binding,executionPolicy:{
    maxOutputUnits:4096,attemptEstimateMicros:2000000,attemptTokenReserve:400000},
  priceUsage:u=>Math.ceil((0.75*(u.inputUnits-(u.inputCacheHitUnits||0))+
    0.075*(u.inputCacheHitUnits||0)+4.5*u.outputUnits)*8)});
try{
  const policies=[],proofs=[];
  for(const axis of input.contract.requiredAxes){
    const target=path.join(lane,axis+'.public.json');
    let row=await get(target).catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
    if(row){verifySeal(row);assert.equal(row.inputHash,input.hash);}
    else if(!parent){
      const candidate=await flow.produceAxis(axis,{sourceCorrection,amendInterruptedReview,
        historicalReviewRounds:job.name==='tal-darim'&&axis==='army_resources'?3:0});
      row=seal({axis,inputHash:input.hash,policy:candidate.policy,generation:candidate,method:'teach_ctx2skill'});
    }else{
      const original=previous.find(p=>p.axis===axis);
      const sourceRows=input.workspace.sectionSourceChanges.find(r=>r.axis===axis).sourceChanges;
      const oldCaseIds=original.caseIds;
      let policy={...original,ruleRefs:sourceRows.map(s=>s.currentRef).filter(Boolean),caseIds:[]};
      // Superseded test results do not count as evidence against the new release.
      const history=erratum&&axis!=='objective_plan'?[erratum]:[],repairs=[];
      for(let round=0;;round++){
        // Reconstruct the original charged requests verbatim. Subsequent audits see the
        // current policy and all bound sources without the previous reviewers' opinions.
        const historical=jobName==='general'&&axis==='objective_plan'&&round<=3&&Boolean(erratum);
        const stage=historical?'source-review':'current-source-audit';
        const review=await flow.role({axis,stage,kind:'review',round,
          history:historical?history:erratum?[erratum]:[],currentPolicy:policy});
        history.push(review);
        if(!review.value.findings.length)break;
        if(round>=2){
          const {record,patch}=await sourceCorrection({axis,policy,review});
          policy=patch.policy;history.push(record);if(erratum)history.push(erratum);repairs.push(patch);
          continue;
        }
        const proposal=await flow.role({axis,stage:'targeted-repair',kind:'policy',round,history,
          currentPolicy:policy,findings:review.value.findings});
        const patch=materializeStrategyFieldPatchV2({before:policy,proposal:proposal.value.policy,findings:review.value.findings});
        policy=patch.policy;history.push(proposal);repairs.push(patch);
      }
      row=seal({axis,inputHash:input.hash,parentPolicyHash:hash(original),oldCaseIds,sourceRows,
        policy,history,repairs,method:'existing_field_patch_and_independent_source_review'});
    }
    await save(target,row);
    policies.push(row.policy);proofs.push(row.hash);
    console.log(JSON.stringify({job:job.name,axis,completed:policies.length,total:input.contract.requiredAxes.length}));
  }
  validateStrategyProductionOutputV1(input,{policies});
  const candidate=seal({schema:'project_d_game_skill_v1',gameId:'starcraft-tmg',skillType:'strategy',
    skillId:job.id,version:'v31.1',rulesVersion:input.workspace.releaseId,sourceBinding:input.contract.sourceBinding,
    scope:job.scope,factionRecordKey:job.scope.family==='faction'?job.scope.ownFaction:null,
    parentSkillHash:parent?.hash??null,sourceSelectionErratum:erratum?.hash??null,dependencies:deps.map(d=>d.hash),sectionProofs:proofs,
    procedure:policies,sourceRefs:[...new Set(policies.flatMap(p=>p.ruleRefs))],
    status:'offline_skill_candidate',humanReviewed:false,canAffectRules:false,
    runtimeAccepted:false,published:false,trainingTruth:false});
  await save(path.join(lane,'candidate.public.json'),candidate);
}finally{
  await save(path.join(lane,'production-summary.public.json'),store.summary());
  store.close();await provider.close();
}
