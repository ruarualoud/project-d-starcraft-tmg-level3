import assert from 'node:assert/strict';
import path from 'node:path';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {openWave4ProductionProvider,experiment} from './support/wave4-original-openai-worker.mjs';
import {jobs,outputRoot} from './support/wave4-skill-source-v1.mjs';
import {wave4QualificationCases,wave4QualificationIndex,wave4SupplementalQualificationCases,talRemediationTransferCases,stukovRemediationTransferCases} from './support/wave4-skill-heldout-v1.mjs';
import {hash,seal,verifySeal} from '../packages/skill-production/common.mjs';
import {createStrategyRoleContractsV1} from '../packages/strategy-skills/strategy-structured-workflow-v1.mjs';
import {outputContractRefStarcraftTmgV1} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import {gradeStrategyDecisionV1} from '../packages/strategy-skills/strategy-case-compiler-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
import {reviewFactionDecisions} from './support/wave4-review-faction-decisions.mjs';
const [consent,name,sourceRoot]=process.argv.slice(2);
const job=jobs.find(j=>j.name===name);
if(consent!=='--reuse-original-key='+experiment||!job||!sourceRoot)throw Error('EXPLICIT_WAVE4_RUN_REQUIRED');
const root=path.resolve(import.meta.dirname,'..'),out=path.join(root,outputRoot),lane=path.join(out,name);
const get=async file=>JSON.parse(await readFile(file,'utf8'));
const already=async file=>get(file).catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
const put=(file,x)=>writeFile(file,JSON.stringify(x,null,2)+'\n',{flag:'wx'});
const input=verifySeal(await get(path.join(lane,'input.public.json')));
const candidate=verifySeal(await get(path.join(lane,'candidate.public.json')));
assert.equal(candidate.skillId,job.id);assert.deepEqual(candidate.sourceBinding,input.contract.sourceBinding);
assert.deepEqual(candidate.procedure.map(p=>p.axis),input.contract.requiredAxes);
assert.equal(candidate.sectionProofs.length,candidate.procedure.length);
const sourceReviews=[];
for(const [i,policy] of candidate.procedure.entries()){
  const section=verifySeal(await get(path.join(lane,policy.axis+'.public.json')));
  assert.equal(section.hash,candidate.sectionProofs[i]);
  assert.equal(section.inputHash,input.hash);
  assert.equal(hash(section.policy),hash(policy));
  const final=(section.history??section.generation?.roleArtifacts)?.at(-1);
  verifySeal(final);
  const review=verifySeal(final.modelReview??final);
  assert.ok(['source-review','current-source-audit'].includes(review.stage));
  assert.equal(review.axis,policy.axis);
  assert.equal(review.inputHash,input.hash);
  assert.deepEqual(final.value.findings,[]);
  assert.match(review.receiptRef.hash,/^[a-f0-9]{64}$/);
  sourceReviews.push({axis:policy.axis,sectionHash:section.hash,reviewHash:review.hash,receiptHash:review.receiptRef.hash});
}
const parent=name==='general'?verifySeal(await get(path.join(root,'content/strategy-skills/ticket-18-foundational-v1/skills/general-rules-and-strategy.json'))):null;
const cases=await wave4QualificationCases(root,sourceRoot,job,input,parent);
const index=wave4QualificationIndex(input,{hash:input.lineage.parentHash},cases);
const frozen=verifySeal(await get(path.join(lane,'heldout-index.public.json')));
assert.equal(index.hash,frozen.hash,'FROZEN_QUALIFICATION_INDEX_DRIFT');
const supplemental=await wave4SupplementalQualificationCases(root,job,input);
let supplementalIndexHash=null;
if(supplemental.length){
  const extraIndex=wave4QualificationIndex(input,{hash:input.lineage.parentHash},supplemental);
  const predeclared=verifySeal(await get(path.join(lane,'supplemental-heldout-index.public.json')));
  assert.equal(extraIndex.hash,predeclared.hash,'FROZEN_SUPPLEMENTAL_INDEX_DRIFT');
  supplementalIndexHash=extraIndex.hash;
}
const contract=createStrategyRoleContractsV1().decision,ref=outputContractRefStarcraftTmgV1(contract);
const cap=(await get(path.join(out,'provider/capability-decision.json'))).capabilityReceipt;
const dir=path.join(lane,'evaluation-'+candidate.hash.slice(0,20));await mkdir(dir,{recursive:true});
const provider=await openWave4ProductionProvider({authorizedExperiment:experiment,
  beforeSend:r=>put(path.join(dir,r.requestId+'.intent.json'),{requestId:r.requestId,requestBodyHash:hash(r.body)}),
  afterSend:(r,result)=>put(path.join(dir,r.requestId+'.receipt.json'),result)});
try{
  const notes=await already(path.join(lane,'faction-decisions.public.json'));
  const {skill,proof}=await reviewFactionDecisions({base:candidate,input,notes,provider,
    capability:notes?(await get(path.join(out,'provider/capability-review.json'))).capabilityReceipt:null,dir,lane,already,put});
  const transferIndex=await already(path.join(lane,'remediation-transfer-index.public.json'));
  const transfer=transferIndex?(name==='stukov'?stukovRemediationTransferCases(input):talRemediationTransferCases(input)):[];
  if(transferIndex)assert.equal(verifySeal(transferIndex).hash,wave4QualificationIndex(input,{hash:input.lineage.parentHash},transfer).hash);
  const results=[];
  for(const entry of [...cases,...supplemental,...transfer]){
    const c=entry.case,policy=skill.procedure.find(p=>p.axis===entry.axis);assert.ok(policy);
    const originalId='v31-eval-'+hash([skill.hash,c.hash,entry.axis]).slice(0,28);
    let requestId='v31-eval-'+hash([skill.hash,c.hash,entry.axis,'comparison-roster-v2']).slice(0,28);
    const recovery=await already(path.join(dir,requestId+'.recovery.json'));
    if(recovery){
      verifySeal(recovery);assert.equal(recovery.schema,'wave4_interrupted_qualification_attempt_v1');
      assert.equal(recovery.skillHash,skill.hash);assert.equal(recovery.caseHash,c.hash);assert.equal(recovery.requestId,requestId);
      const transport=await get(path.join(dir,requestId+'.receipt.json'));
      assert.equal(transport.code,'PROVIDER_TRANSPORT_FAILED');assert.equal(transport.receipt.requestMayHaveBeenSent,true);
      assert.equal(recovery.transportHash,hash(transport));
      assert.equal(await already(path.join(dir,requestId+'.answer.json')),null);
      requestId='v31-reeval-'+hash([requestId,recovery.hash]).slice(0,28);
    }
    const file=path.join(dir,requestId+'.grade.json');
    let row=await already(file)??await already(path.join(dir,originalId+'.grade.json'));
    if(row){verifySeal(row);assert.equal(row.caseHash,c.hash);assert.equal(row.policyHash,hash(policy));}
    else{
      const answerFile=path.join(dir,requestId+'.answer.json');
      let answer=await already(answerFile);
      if(!answer){
        const comparisonRoster=c.prompt.candidates.map(({candidateId})=>candidateId);
        const response=await provider.adapter.complete({egressBinding:provider.binding,outputContract:contract,capabilityReceipt:cap,
          providerRequest:{schemaVersion:'starcraft_tmg_structured_provider_request_v1',requestId,
            roleRef:{id:'heldout-decision-consumer',version:'1',hash:hash('strategy-heldout-consumer')},
            instructions:'Independently choose the candidate best achieving the stated drill objective in priority order. Use the supplied advisory skill and player-visible observations only. The comparisons array must have one row per comparisonRoster entry, in roster order. Copy the corresponding literal ID into that row, then explain its tradeoff. Include the selected option in the comparisons too. Give a concrete opponent response and revise-if. Answer in Chinese.',
            input:JSON.stringify({policy,evaluationPrompt:c.prompt,comparisonRoster}),outputContractRef:ref,maxOutputUnits:1800}});
        answer=seal({requestId,caseHash:c.hash,policyHash:hash(policy),...(recovery?{priorAttempt:recovery.hash}:{}),decision:response.output,usageReceipt:response.usageReceipt});
        await put(answerFile,answer);
      }
      verifySeal(answer);assert.equal(answer.caseHash,c.hash);assert.equal(answer.policyHash,hash(policy));
      const grade=gradeStrategyDecisionV1(c,answer.decision);
      row=seal({caseHash:c.hash,caseId:c.prompt.caseId,axis:entry.axis,kind:entry.kind,policyHash:hash(policy),decision:answer.decision,answerHash:answer.hash,
        grade,usageReceipt:answer.usageReceipt,priorReceipt:entry.parentTestReceipt||null});
      await put(file,row);
    }
    results.push(row);console.log(JSON.stringify({case:row.caseId,axis:row.axis,passed:row.grade.decisionPreferencePassed}));
  }
  const passed=results.every(r=>r.grade.decisionPreferencePassed&&r.grade.legalCandidateSelected&&r.grade.rationaleStructurePassed);
  const summary=seal({skillHash:skill.hash,...(transferIndex?{transferIndexHash:transferIndex.hash}:{}),...(proof?{factionDecisionProof:proof}:{}),passed,sourceInputHash:input.hash,heldoutIndexHash:frozen.hash,...(supplementalIndexHash?{supplementalIndexHash}:{}),sourceReviews,grades:results.map(r=>({caseId:r.caseId,axis:r.axis,kind:r.kind,hash:r.hash,passed:r.grade.decisionPreferencePassed})),
    evidenceScope:'frozen_decision_and_source_drills',strategyEffectivenessProven:false,runtimeAccepted:false,trainingTruth:false});
  const q=path.join(lane,'qualification.public.json');
  const previous=await already(q);
  if(previous){
    verifySeal(previous);
    if(previous.hash!==summary.hash){
      assert.ok(!previous.passed&&previous.skillHash!==skill.hash&&notes?.revisesQualification===previous.hash);
      const archive=path.join(lane,'qualification-'+previous.hash+'.public.json');
      const saved=await already(archive);
      if(saved)assert.equal(verifySeal(saved).hash,previous.hash);else await put(archive,previous);
      await atomicWrite(q,JSON.stringify(summary,null,2)+'\n');
    }
  }else await put(q,summary);
  if(passed){
    const target=path.join(lane,'skill.public.json'), prior=await already(target);
    if(prior)assert.equal(verifySeal(prior).hash,skill.hash);else await put(target,skill);
  }else process.exitCode=1;
}finally{await provider.close();}
