// Focused trial on an isolated revision fork. Same product Run/roles/tools/Native
// writer; imported Plan is a starting artifact, never a fresh generation result.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {projectRosterPlanningEntryV1} from '../packages/roster-strategist/roster-planning-entry-v1.mjs';
const root=process.cwd(),gateDir=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
if((await read(gateDir+'/product.json')).status!=='passed')throw Error('AFFECTED_PRODUCT_GATE_REQUIRED');
const c=await read(gateDir+'/case.json'),source=c.base+'/workspace/decision-workflows/'+c.id,original=await fs.readFile(source+'/workflow.json'),state=JSON.parse(original),draft=await read(source+'/artifacts/'+state.draftRef+'.json'),meta=await read(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json'),env=await read(c.base+'/product-environment.json');
const out=await fs.mkdtemp(root+'/build/slice272-planning-entry-live-e238-'),runId='planning-entry-'+randomUUID(),destination=out+'/workspace/decision-workflows/'+runId;
await fs.mkdir(destination+'/artifacts',{recursive:true});for(const name of await fs.readdir(source+'/artifacts'))if(/^[a-f0-9]{64}\.json$/u.test(name))await fs.link(source+'/artifacts/'+name,destination+'/artifacts/'+name);
await fs.writeFile(destination+'/workflow.json',original,{flag:'wx'});
const linkTree=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const e of await fs.readdir(a,{withFileTypes:true})){if(e.isDirectory())await linkTree(a+'/'+e.name,b+'/'+e.name);else await fs.link(a+'/'+e.name,b+'/'+e.name);}};
await linkTree(c.base+'/workspace/laboratory-sources',out+'/workspace/laboratory-sources');
await fs.writeFile(out+'/manifest.json',JSON.stringify({source,runId,sourceRevision:state.draftRevision,sourceDraftRef:state.draftRef,originalWorkflowHash:hash(original),freshGeneration:false,originalUnchanged:true,trial:'sync_then_planning_entries',sameProductWorkflow:true,roomStarted:false},null,2));
await fs.writeFile(out+'/product-environment.json',JSON.stringify(env));
const report={status:'starting',out,runId,sourceRevision:state.draftRevision,phases:[],paidReplies:0,usage:{inputUnits:0,outputUnits:0,totalUnits:0,inputCacheHitUnits:0,inputCacheMissUnits:0},roomStarted:false};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));const log=(file,value)=>fs.appendFile(out+'/'+file,JSON.stringify(value)+'\n');
let product,adapter,stop=false;process.on('SIGTERM',()=>{stop=true;});console.log(JSON.stringify({out,runId,stage:'preparing'}));await save();
try{
 adapter=await createRosterPlanningSecureDeliberationFactoryV1();
 product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,dataDirectory:out+'/workspace',deliberationFactory:adapter.factory});
 const run=await product.openDecisionWorkflow({runId,setup:meta.seed.setup,candidateInput:draft.candidateInput,shouldStopReadQuery:()=>stop,onEvent:e=>log('events.jsonl',e),onRequest:q=>log('requests.jsonl',q),onReply:async r=>{await log('replies.jsonl',r);report.paidReplies++;for(const k of Object.keys(report.usage))report.usage[k]+=r.receipt?.usage?.[k]??0;await save();}});
 await product.registerExistingDecisionWorkflow({runId,setup:meta.seed.setup,expectedRevision:state.draftRevision,expectedDraftRef:state.draftRef});
 for(const phase of ['sync','planning_options']){
  const before=await run.currentDraft(),id='e238:'+phase+':r'+before.revision;
  report.status='running';report.phase=phase;await save();
  await run.requestDecision({id,inputs:phase==='planning_options'?{planningEntryRequest:{source:'literal',value:projectRosterPlanningEntryV1({...before,planningEntry:'card_synergy'})}}:{},question:phase==='sync'?{
   goal:'先只修当前Plan与真实军表的同步缺口。公开说明与Plan均用中文；本轮保持军表不变。',
   confirmedInputIssues:['当前表已满2000矿，reinforcementPolicyText仍说后续补410矿。','lossConsequencesText仍称起始9 Supply/两Marine，实际Native汇总11 Supply/四Marine；检查部署段同样旧描述。','两支新增Marine在争点正文有职责但activationOrder未列出；补行动安排或明确条件性/暂缓职责。','局内触发不得把新购单位或改升级当成本局动作；分清局内重规划和下一军表建议。'],
   scope:'复用当前Native审计和实际完整Plan；只修相关段落，不重新审整局、不做假想对战。部分激活安排不是必须全单位固定排序，作者自主选择。不要把已定位事实修复转成无穷策略实验。',
   completion:'通过现有结构化修订端口提交真实Plan修订，保留军表与其他有据策略。'}:{
   goal:'试用新的卡牌能力组合和替换重构入口：基于已有Skill、地图与未知敌军边界，选择少量有实际价值的候选，比较后作一次明确决定。',
   scope:'当前2000矿并未锁表；可以删单位/升级、换卡和重新补位，也可以保留。先读相关卡的真实完整能力和条件，而不只看槽位；选定目标、受益单位和代价。若要比较减少某类型，使用显式candidateEdits加excludedNewUnitRecordKeys；保留部分用preserveUnitIds。Native审计完整候选，有限补位页不证明全局最优。',
   evidence:'复用已有有效测量；只为决定当前选择补必要事实。不模拟整场，不扩张未来对手假设；不强迫买卡、花满气或改表。不抄工程测试结论。',
   completion:'报告真正比较了什么、实际查询结果如何、采纳或保留的理由；若改表则同步Plan。一次明确决定即返回，不为显得优化持续循环。'}});
  let outcome;
  while(!stop){
   const s=await run.inspect(),d=await run.currentDraft(),w=s.work.find(w=>w.id===id);
   const failures=s.work.filter(w=>w.status==='needs_repair'||w.status==='blocked');
   if(failures.length){outcome={status:'blocked',failures:failures.map(w=>({id:w.id,failure:w.failure,correction:w.operationState?.correction}))};break;}
   if(d.revision>before.revision){outcome={status:'committed',revision:d.revision,draftRef:s.draftRef,history:d.history.slice(before.history.length)};await fs.writeFile(out+'/'+phase+'-draft.json',JSON.stringify(d,null,2));break;}
   if(w?.resultRef&&w.status==='evidence_ready'){const r=await run.readArtifact(w.resultRef);if(r.value?.decisions?.[0]?.disposition==='retain'){outcome={status:'retained',revision:d.revision,resultRef:w.resultRef};break;}}
   const advanced=await run.advance({concurrency:2});if(!advanced.ran?.length){outcome={status:'no_ready_work',workId:id};break;}
  }
  report.phases.push({phase,workId:id,...outcome});await save();
  if(!['committed','retained'].includes(outcome?.status))break;
  if(phase==='sync'&&outcome.status!=='committed'){report.status='sync_not_fixed';break;}
 }
 report.status=report.phases.length===2&&['committed','retained'].includes(report.phases.at(-1).status)?'trial_completed':report.status==='sync_not_fixed'?'sync_not_fixed':'stopped';
 const final=await run.currentDraft();report.finalRevision=final.revision;report.finalArmy=final.candidateInput;report.originalUnchanged=hash(await fs.readFile(source+'/workflow.json'))===hash(original);report.releaseAccepted=false;report.strategyImprovementProven=false;
}catch(e){report.status='failed';report.error={message:e.message,code:e.code,stack:e.stack};process.exitCode=1;}finally{await product?.closeDecisionWorkflows();await adapter?.close();await save();console.log(JSON.stringify({status:report.status,out,phases:report.phases,usage:report.usage}));}
