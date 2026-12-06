import assert from 'node:assert/strict';
import path from 'node:path';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {hash,seal,verifySeal} from '../packages/skill-production/common.mjs';
import {createStrategyRoleContractsV1} from '../packages/strategy-skills/strategy-structured-workflow-v1.mjs';
import {gradeStrategyDecisionV1} from '../packages/strategy-skills/strategy-case-compiler-v1.mjs';
import {outputContractRefStarcraftTmgV1} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import {STARCRAFT_TMG_TICKET_18_PORTABLE_STRATEGY_PACK_V2 as pack} from '../content/skill-generation/ticket-18-portable-strategy-pack-v2.mjs';
import {atomicWrite} from './lib/development-context.mjs';
import {experiment,openWave4ProductionProvider} from './support/wave4-original-openai-worker.mjs';
import {outputRoot} from './support/wave4-skill-source-v1.mjs';

const [consent,name]=process.argv.slice(2);
assert.equal(consent,'--reuse-original-key='+experiment);
assert.ok(['terran','kerrigan','tal-to-stukov','stukov-to-tal','terran-to-kerrigan','kerrigan-to-terran'].includes(name));
const root=path.resolve(import.meta.dirname,'..'),work=path.join(root,outputRoot),bundle=path.join(work,'skill-diffs'),lane=path.join(bundle,name);
const read=async(file)=>JSON.parse(await readFile(file,'utf8'));
const maybe=file=>read(file).catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
const put=(file,value)=>writeFile(file,JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const skill=verifySeal(await read(path.join(lane,'skill.public.json')));
const frozen=verifySeal(await read(path.join(bundle,'decision-cases.public.json')));
const packet=verifySeal(await read(path.join(bundle,'source-packet.public.json')));
assert.deepEqual(frozen.binding,skill.sourceBinding);assert.deepEqual(packet.sourceBinding,skill.sourceBinding);
const parentEntry=verifySeal(pack).entries.find(e=>e.skillId===skill.skillId);
const parent=parentEntry?verifySeal(await read(path.join(root,parentEntry.skillPath))):null;
assert.equal(parent?.hash??null,skill.parentSkillHash);
const delta=parent?verifySeal(await read(path.join(lane,'changes.public.json'))):null;
if(delta){assert.equal(delta.candidateHash,skill.hash);assert.equal(delta.parentHash,parent.hash);}
const dir=path.join(lane,'model-receipts');await mkdir(dir,{recursive:true});
const contracts=createStrategyRoleContractsV1(),caps={};
for(const kind of ['review','decision'])caps[kind]=(await read(path.join(work,'provider','capability-'+kind+'.json'))).capabilityReceipt;
const provider=await openWave4ProductionProvider({authorizedExperiment:experiment,
  beforeSend:r=>put(path.join(dir,r.requestId+'.intent.json'),{requestId:r.requestId,bodyHash:hash(r.body)}),
  afterSend:(r,result)=>put(path.join(dir,r.requestId+'.receipt.json'),result)});
async function call(kind,task,input){
  const contract=contracts[kind],ref=outputContractRefStarcraftTmgV1(contract);
  const id='cmp-'+hash([kind,task,input,ref]).slice(0,36);
  const file=path.join(dir,id+'.answer.json');
  let row=await maybe(file);
  if(!row){
    const result=await provider.adapter.complete({egressBinding:provider.binding,outputContract:contract,capabilityReceipt:caps[kind],
      providerRequest:{schemaVersion:'starcraft_tmg_structured_provider_request_v1',requestId:id,
        roleRef:{id:'skill-diff-'+kind,version:'1',hash:hash(task)},instructions:task,
        input:JSON.stringify(input),outputContractRef:ref,maxOutputUnits:kind==='review'?2600:1200}});
    const transport=await read(path.join(dir,id+'.receipt.json'));assert.equal(transport.status,200);
    row=seal({id,inputHash:hash(input),output:result.output,receiptHash:hash(transport),usageReceipt:result.usageReceipt});
    await put(file,row);
  }
  verifySeal(row);assert.equal(row.id,id);assert.equal(row.inputHash,hash(input));return row;
}
function policyFor(s,axis){
  if(Array.isArray(s.knowledge)&&s.knowledge[0]?.draft)return s.knowledge.filter(r=>r.section.axis===axis).flatMap(r=>r.draft.recommendations);
  return s.knowledge?.find(p=>p.axis===axis)?.policy??s.procedure.find(p=>p.axis===axis);
}
try{
  const changes=delta?delta.changes.filter(c=>c.after!==undefined&&!c.path.includes('ruleRefs')&&!c.path.includes('sourceRefs')).map(c=>({field:c.path,text:c.after})):skill.procedure;
  const audit=await call('review','Independently check newly authored Chinese tabletop policy claims against the bound original cards and FAQ. Read Friendly and Enemy from the printed card owner’s perspective. Resolve interactions using all relevant cards, including a faction card restricting a unit card in its placement round. Focus on changes, including seat ownership, window, printed value and exceptions. Ignore inherited text outside these changes. Conditional strategy and conditional named-unit examples do not assert that a roster always contains the unit. Report material inaccuracies with the exact offending clause and a cited source. For timing or engine-specific claims the evidence may include a versioned native excerpt. If correct return no findings. Answer in Chinese.',{own:skill.scope.ownFaction,opponent:skill.scope.opponentFaction??null,changes,sources:packet.lanes[name]});
  const cases=frozen.lanes[name],grades=[];
  for(const s of [parent,skill].filter(Boolean)){
    for(const c of cases){
      const candidates=c.options.map(intent=>({candidateId:'c-'+hash([c.id,intent]).slice(0,8),intent}));
      const prompt=seal({caseId:c.id,candidates,objective:{description:c.question},seatKey:'player1',policyAxes:[c.axis],binding:frozen.binding,trainingTruth:false});
      const compiled=seal({schema:'starcraft_compiled_strategy_case_v1',prompt,evaluation:seal({promptHash:prompt.hash,split:'heldout',preferredCandidateIds:[candidates[c.preferred].candidateId],proof:c.sources}),runtimeAccepted:false,trainingTruth:false});
      const decision=await call('decision','Choose the best option for the given tabletop position and stated objective using the supplied policy and visible conditions. Check faction exceptions, timing, targets and costs before ranking. Give one comparison for every supplied ID in roster order, including the selected one. Give a concrete opponent response and revise-if. Return Chinese prose.',{policy:policyFor(s,c.axis),prompt,comparisonRoster:candidates.map(x=>x.candidateId)});
      const grade=gradeStrategyDecisionV1(compiled,decision.output);
      grades.push({skillHash:s.hash,caseId:c.id,axis:c.axis,passed:grade.decisionPreferencePassed,gradeHash:grade.hash,answerHash:decision.hash,receiptHash:decision.receiptHash});
    }
  }
  const report=seal({schema:'wave4_skill_diff_model_review_v1',skillId:skill.skillId,skillHash:skill.hash,parentHash:parent?.hash??null,casesHash:frozen.hash,sourcePacketHash:packet.hash,sourceReview:audit.output,sourceAnswerHash:audit.hash,sourceReceiptHash:audit.receiptHash,grades,sourceAndCasesPassed:!audit.output.findings.length&&grades.filter(g=>g.skillHash===skill.hash).every(g=>g.passed),runtimeAccepted:false,trainingTruth:false});
  const historic=path.join(lane,'review-'+report.hash+'.json');if(!await maybe(historic))await put(historic,report);
  await atomicWrite(path.join(lane,'model-review.public.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({job:name,findings:audit.output.findings.length,current:grades.filter(g=>g.skillHash===skill.hash&&g.passed).length,total:cases.length}));
}finally{await provider.close();}
