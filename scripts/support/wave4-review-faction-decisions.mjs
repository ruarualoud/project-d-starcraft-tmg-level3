import assert from 'node:assert/strict';
import path from 'node:path';
import {hash,seal,verifySeal} from '../../packages/skill-production/common.mjs';
import {validateStrategyProductionOutputV1} from '../../packages/strategy-skills/strategy-production-input-v1.mjs';
import {createStrategyRoleContractsV1} from '../../packages/strategy-skills/strategy-structured-workflow-v1.mjs';
import {outputContractRefStarcraftTmgV1} from '../../packages/structured-generation/output-contract-registry-v1.mjs';

export async function reviewFactionDecisions({base,input,notes,provider,capability,dir,lane,already,put}) {
  if(!notes)return {skill:base,proof:null};
  verifySeal(notes);
  assert.equal(notes.schema,'wave4_faction_card_decisions_v1');
  assert.equal(notes.inputHash,input.hash);
  assert.equal(notes.faction,base.factionRecordKey);
  assert.deepEqual(notes.sections.map(s=>s.axis),base.procedure.map(p=>p.axis));
  const sources=new Map(input.workspace.fullFrozenSources.sources.map(s=>[s.ref,s]));
  const cited=new Map();
  const procedure=base.procedure.map((p,i)=>{
    const add=notes.sections[i];
    assert.ok(add.sources.length&&typeof add.step==='string'&&add.step.trim());
    for(const {ref,sourceHash,excerpt} of add.sources){
      const row=sources.get(ref);
      assert.ok(row&&hash(row)===sourceHash);
      if(row.card)cited.set(ref,row);
      else {
        assert.ok(ref.startsWith('engineering:report:')&&typeof excerpt==='string'&&excerpt.trim()&&row.text.includes(excerpt));
        cited.set(ref,{ref,sourceHash,excerpt});
      }
    }
    const steps=[...p.decisionProcedure];
    if(add.replaceStep){
      const {before,after}=add.replaceStep;
      assert.ok(typeof after==='string'&&after.trim()&&after!==before);
      assert.equal(steps.filter(s=>s===before).length,1);
      steps[steps.indexOf(before)]=after;
    }
    const scoped={...p};
    for(const item of add.fields??[]){
      assert.ok(['title','when','objective'].includes(item.field));
      assert.deepEqual(scoped[item.field],item.before);
      scoped[item.field]=item.after;
    }
    return {...scoped,decisionProcedure:[...new Set([...steps,add.step])],
      ruleRefs:[...new Set([...p.ruleRefs,...add.sources.map(s=>s.ref)])]};
  });
  validateStrategyProductionOutputV1(input,{policies:procedure});
  const chunks=notes.sections.map(({axis,step,sources,replaceStep,fields})=>({axis,decision:step,...(replaceStep?{correctedProcedure:replaceStep.after}:{}),...(fields?{revisedScope:fields.map(f=>({field:f.field,value:f.after}))}:{}),ruleRefs:sources.map(s=>s.ref)}));
  const contract=createStrategyRoleContractsV1().review;
  const reviewFields=chunks.some(c=>c.revisedScope)?'correctedProcedure or revisedScope':'correctedProcedure';
  const instructions='Independently audit each Chinese faction decision and any '+reviewFields+' against its cited original card or frozen engine evidence excerpt. Verify printed costs, triggers, phases, timing, optionality, targets, distances, exceptions and conditional tactical inferences. Treat choices and conditionally worded planning advice as such. Report a concrete error or omission only if the claim would mislead play. For each finding name the axis in evidence and cite the offending exact rule ref. Return an empty findings list if the six decisions are supported. Answer in Chinese.';
  const body=JSON.stringify({faction:notes.faction,decisions:chunks,sourceCards:[...cited.values()]});
  const requestId='v31-faction-review-'+hash([base.hash,notes.hash,body,instructions]).slice(0,27);
  const file=path.join(dir,requestId+'.audit.json');
  let audit=await already(file);
  if(!audit){
    const result=await provider.adapter.complete({egressBinding:provider.binding,outputContract:contract,capabilityReceipt:capability,
      providerRequest:{schemaVersion:'starcraft_tmg_structured_provider_request_v1',requestId,
        roleRef:{id:'faction-card-source-review',version:'1',hash:hash(instructions)},instructions,input:body,
        outputContractRef:outputContractRefStarcraftTmgV1(contract),maxOutputUnits:2000}});
    const transport=await already(path.join(dir,requestId+'.receipt.json'));
    assert.equal(transport.status,200);
    audit=seal({inputHash:input.hash,baseHash:base.hash,notesHash:notes.hash,requestId,
      receiptHash:hash(transport),usageReceipt:result.usageReceipt,value:result.output});
    await put(file,audit);
  }
  verifySeal(audit);
  assert.equal(audit.baseHash,base.hash);
  assert.equal(audit.notesHash,notes.hash);
  assert.equal(audit.receiptHash,hash(await already(path.join(dir,requestId+'.receipt.json'))));
  if(audit.value.findings.length)throw Error('STRATEGY_FACTION_CARD_REVIEW_FINDINGS');
  const proof={baseSkillHash:base.hash,factionDecisionsHash:notes.hash,sourceAuditHash:audit.hash,
    receiptHash:audit.receiptHash,axes:chunks.map(c=>c.axis),composedPolicyHashes:procedure.map(p=>hash(p))};
  const {hash:baseHash,...baseBody}=base;
  const skill=seal({...baseBody,procedure,sourceRefs:[...new Set(procedure.flatMap(p=>p.ruleRefs))],factionDecisionProof:proof});
  const target=path.join(lane,'faction-candidate-'+skill.hash.slice(0,20)+'.public.json');
  const known=await already(target);
  if(known)assert.equal(verifySeal(known).hash,skill.hash);else await put(target,skill);
  return {skill,proof};
}
