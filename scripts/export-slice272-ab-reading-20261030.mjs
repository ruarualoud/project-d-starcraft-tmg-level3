// Read-only source export. No workflow resume, Provider, Native or source edits.
import fs from 'node:fs/promises';
import path from 'node:path';
import {isDeepStrictEqual} from 'node:util';
const root=path.resolve(import.meta.dirname,'..');
const out=await fs.mkdtemp(path.join(root,'build/slice272-ab-reading-'));
const arms=[['A','slice272-product-generation-v645-rXHPkv','decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12',[144,202,313,314,355]],
 ['B','slice272-resource-author-c28-FQEHDv','resource-author-slice272-resource-author-c28-FQEHDv',[465,583,630,665,712,835,1032,47]]];
const redact=s=>s.replace(/\b(?:j?sk)-[a-zA-Z0-9_-]{16,}\b/g,'[凭据已脱敏]').replace(/Bearer\s+[a-zA-Z0-9._~-]+/gi,'Bearer [已脱敏]');
const scrub=v=>typeof v==='string'?redact(v):Array.isArray(v)?v.map(scrub):v&&typeof v==='object'
 ?Object.fromEntries(Object.entries(v).filter(([k])=>!/(?:^authorization$|^cookies?$|api.?key|secret|reasoning_content|^reasoning$|chain_of_thought|^thinking$)/i.test(k)).map(([k,x])=>[k,scrub(x)])):v;
const write=(file,value)=>fs.writeFile(path.join(out,file),JSON.stringify(scrub(value),null,2)+'\n');
const summary=[];
for(const [arm,dir,id,numbers] of arms){
 const base=path.join(root,'build',dir,'workspace','decision-workflows',id),source=path.join(base,'workflow.json');
 const before=await fs.readFile(source),s=JSON.parse(before);
 const get=async ref=>JSON.parse(await fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8'));
 const accepted=JSON.parse(await fs.readFile(path.join(root,'build',dir,'workspace','decision-product-journeys',id,'acceptance.json'),'utf8'));
 const commits=s.events.filter(e=>e.type==='draft_committed'),first=commits.find(e=>e.revision===1),initial=await get(first.draftRef);
 const sections=['scoreRoute','lossResourceBudget','componentPurposes','deploymentConcept','opponentHypotheses','counterResponses','invalidationTriggers','publicSummaryText'];
 const changed=sections.filter(k=>!isDeepStrictEqual(initial.plan[k],accepted.plan[k]));
 const roles=new Map(),calls=[];
 for(const work of s.work)for(const call of work.operationState?.calls??[]){
  calls.push({workId:work.id,role:work.role,turn:call.turn,requestRef:call.requestRef,replyRef:call.replyRef,
   usage:call.receipt?.usage,latencyMs:call.receipt?.latencyMs,model:call.receipt?.modelVersion});
 }
 for(const e of commits.filter(e=>e.workId))roles.set(e.workId,'提交 r'+e.revision);
 for(const work of s.work.filter(w=>/teach/.test(w.role)))roles.set(work.id,'局部 Teach');
 for(const review of accepted.sessionReceipt.reviewRefs)roles.set(review.workId,'最终审核 '+review.domain);
 roles.set(accepted.sessionReceipt.strategyOwnerWorkId,'最终作者保留/比较决定');
 roles.set(accepted.sessionReceipt.comparisonReviewWorkId,'比较收尾审核');
 const selected=[],missing=[];
 for(const [workId,stage] of roles){
  const work=s.work.find(w=>w.id===workId),call=work?.operationState?.calls?.at(-1);
  if(!call){missing.push({stage,workId,reason:'无当前工作单模型调用记录'});continue;}
  const request=await get(call.requestRef),reply=await get(call.replyRef);
  const file=arm+'-stage-'+String(selected.length+1).padStart(2,'0')+'.json';
  await write(file,{stage,workId,status:work.status,requestRef:call.requestRef,replyRef:call.replyRef,
   request,output:reply.output,receipt:reply.receipt,resultRef:work.resultRef,
   result:work.resultRef?await get(work.resultRef):null,
   scope:'实际保存请求和公开操作/理由；不含隐藏思维链；原产物不修改'});
  selected.push({stage,workId,file,requestRef:call.requestRef,replyRef:call.replyRef});
 }
 const experiments=[];
 for(const number of numbers){
  // Product read-role assigns stable directory numbers as index+1. Preserve title
  // and identity so an older narrative's number is not silently reinterpreted.
  const e=s.evidence[number-1];if(!e){missing.push({number,reason:'目录不存在'});continue;}
  const file=arm+'-evidence-'+number+'.json';
  await write(file,{number,entry:e,value:await get(e.artifactRef)});
  experiments.push({number,title:e.title,id:e.id,artifactRef:e.artifactRef,file});
 }
 await write(arm+'-r1.json',{candidateInput:initial.candidateInput,plan:initial.plan});
 await write(arm+'-accepted.json',accepted);
 const tools=s.work.filter(w=>w.role==='roster_workflow_tool').map(w=>({workId:w.id,status:w.status,
  request:w.inputs?.request?.value,resultRef:w.resultRef,failure:w.failure}));
 const stats={arm,initialRevision:1,finalRevision:accepted.draftRevision,
  rosterUnchangedAfterFirstCommit:isDeepStrictEqual(initial.candidateInput,accepted.candidateInput),changedSections:changed,
  localTeachResultsBeforeFirstCommit:s.events.filter(e=>e.sequence<first.sequence&&e.type==='result_saved'&&/teach/.test(e.workId??'')).length,
  calls:calls.length,units:calls.reduce((n,c)=>n+(c.usage?.totalUnits??0),0),selectedStages:selected.length,
  originalWorkflowUnchanged:(await fs.readFile(source)).equals(before),missing,
  strategyImprovementProven:accepted.sessionReceipt.strategyImprovementProven};
 await write(arm+'-index.json',{...stats,commits:commits.map(({sequence,revision,workId,draftRef})=>({sequence,revision,workId,draftRef})),selected,experiments,calls,tools,
  scope:'不是严格无Teach随机对照。列出全部已保存调用和工具工作单索引；正文只导出各次提交、Teach、最终审核及选定实验。其余完整原件留在原内容寻址仓库，未复制整段历史。'});
 summary.push(stats);
}
await write('summary.json',{createdAt:new Date().toISOString(),sourceReadOnly:true,providerCalls:0,nativeCalls:0,summary});
console.log(JSON.stringify({out,summary},null,2));
