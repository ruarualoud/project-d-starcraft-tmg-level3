import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createSkillOptOriginalRuntimeV1,compileSkillOptOriginalManifestV1 } from '../packages/strategy-skills/postgame-skillopt-original-runtime-v1.mjs';
const out=path.resolve(process.argv[2]||'build/ticket-23-slice-249-skillopt-original-engineering-v1');
await fs.mkdir(out,{recursive:true});
const read=async f=>JSON.parse(await fs.readFile(f,'utf8'));
const save=async(f,v)=>fs.writeFile(f,JSON.stringify(v,null,2));
let report;try{report=await read(out+'/result.json')}catch{report={status:'running',checks:[],realModelCalls:0,nativeActions:0,interpretation:'Original Trainer and EnvAdapter protocol proof with injected rollout metrics; not a gameplay or strategy-quality result.'}}
const passed=n=>report.checks.includes(n);
const mark=async n=>{if(!passed(n))report.checks.push(n);await save(out+'/result.json',report)};
const input={id:'original-skillopt-engineering',scope:{route:'RS',ownerSeat:'player1'},skillContent:'# Engineering Skill\nCompare route and exposure before committing.\n',cases:[...Array.from({length:8},(_,i)=>({id:'train-'+i,split:'train',ancestorGroup:'train-'+i,sourceRef:'injected:engineering-'+i})),...['val','test'].flatMap(split=>[0,1].map(i=>({id:split+'-'+i,split,ancestorGroup:split+'-'+i,sourceRef:'injected:'+split+'-'+i})))],config:{batch_size:4,num_epochs:2,train_size:8,seed:17,edit_budget:1,min_edit_budget:1,sel_env_num:2,test_env_num:2,eval_test:true,analyst_workers:1,minibatch_size:1,slow_update_samples:4}};
async function records(dir){let names=[];try{names=await fs.readdir(dir+'/calls')}catch{}return Promise.all(names.filter(x=>x.endsWith('.json')).map(x=>read(dir+'/calls/'+x)))}
const dir=out+'/runtime';
const risky={op:'append',content:'ENGINEERING_RISKY: leave the defended objective.'};
const safe={op:'append',content:'ENGINEERING_SAFE: compare the counterattack before leaving the objective.'};
const extra={op:'append',content:'ENGINEERING_OTHER: retain the original policy.'};
let ports=0;
let savedOnly=false;try{const latest=await read(dir+'/latest.json');savedOnly=latest.outcome?.errorType==='KeyError' && latest.outcome.message==="'total_tokens'"}catch{}
const optimizer=async req=>{
  if(savedOnly)throw Error('UNEXPECTED_NEW_EXTERNAL_REQUEST_AFTER_SAVED_ALL_STAGES');
  ports++;
  let reply;
  if(req.stage==='analyst')reply={failure_summary:[{failure_type:'engineering_fixture',count:1,description:'Synthetic diagnostic case, not real game evidence.'}],patch:{reasoning:'Injected original analyst format',edits:[safe]}};
  else if(req.stage==='merge')reply={reasoning:'Injected merge with three competing edits',edits:[risky,safe,extra]};
  else if(req.stage==='ranking'){
    const earlier=(await records(dir)).filter(x=>x.status==='complete'&&x.request.operation==='optimizer'&&x.request.payload.stage==='ranking').length;
    reply={selected_indices:[earlier===0?0:1],reasoning:'Injected reject then accept branch.'};
  }else if(req.stage==='slow_update')reply={reasoning:'Injected adjacent-epoch comparison',slow_update_content:'ENGINEERING_SLOW: preserve validated route comparisons.'};
  else throw Error('UNEXPECTED_ORIGINAL_STAGE:'+req.stage);
  return {text:JSON.stringify(reply),usage:{input_tokens:0,output_tokens:0},injected:true};
};
const rollout=async req=>{
  ports++;
  return {results:req.cases.map((c,i)=>{const training=c.split==='train';const hard=training?(i%2):req.skillContent.includes('ENGINEERING_SAFE')?1:req.skillContent.includes('ENGINEERING_RISKY')?0:(i%2);return {id:c.id,hard,soft:hard,task_type:'starcraft-tmg',task_description:'Injected interface case; no Rules result claimed.',n_turns:1,fail_reason:hard?'':'Fixture failure',conversation:[{type:'tool_call',cmd:{kind:'engineering_probe',caseId:c.id},obs:{hard,scope:'injected_only'}}]}})};
};
try{
 if(!passed('manifest_split_boundary')){assert.throws(()=>compileSkillOptOriginalManifestV1({...input,cases:[...input.cases,{id:'leak',split:'val',ancestorGroup:'train-0',sourceRef:'injected'}]}),/ANCESTOR_SPLIT_LEAK/);await mark('manifest_split_boundary')}
 if(!passed('saved_reply_recovery')){
   let injected=false;
   const first=createSkillOptOriginalRuntimeV1({directory:dir,optimizer,rollout,hooks:{afterResponseSaved:async()=>{if(!injected){injected=true;throw Error('INJECTED_AFTER_REPLY_SAVED')}}}});
   await assert.rejects(first.run(input),/INJECTED_AFTER_REPLY_SAVED/);
   const before=await records(dir);assert.equal(before.length,1);assert.equal(before[0].status,'complete');
   await save(out+'/saved-boundary.json',{requestKey:before[0].key,externalCalls:ports});
   await mark('saved_reply_recovery');
 }
 if(!passed('original_trainer_complete')){
   const second=createSkillOptOriginalRuntimeV1({directory:dir,optimizer,rollout});
   const result=await second.run(input);
   const all=await records(dir), stages=all.filter(x=>x.request.operation==='optimizer').map(x=>x.request.payload.stage);
   assert.equal(result.status,'complete');
   for(const stage of ['analyst','merge','ranking','slow_update'])assert(stages.includes(stage),stage);
   const summary=result.outcome.result;
   assert.equal(summary.total_steps,4);assert(summary.total_rejects>=1);assert(summary.total_accepts>=1);
   const analyst=all.filter(x=>x.request.payload.stage==='analyst');
   assert(analyst.some(x=>x.request.payload.user.includes('ENGINEERING_RISKY')&&/reject/i.test(x.request.payload.user)),'Rejected candidate must reach a later original reflection prompt');
   const boundary=await read(out+'/saved-boundary.json');assert.equal(all.filter(x=>x.key===boundary.requestKey).length,1);
   await save(out+'/summary.json',{status:result.status,totalSteps:summary.total_steps,accepts:summary.total_accepts,rejects:summary.total_rejects,stages,externalCalls:all.length,trainingClaim:false});
   await mark('original_trainer_complete');
 }
 if(!passed('unresolved_transport_stops_without_fallback')){
   const failDir=out+'/transport-failure';let attempted=0;
   const bad=createSkillOptOriginalRuntimeV1({directory:failDir,optimizer,rollout:async()=>{attempted++;throw Error('INJECTED_TRANSPORT_RESULT_UNKNOWN')}});
   await assert.rejects(bad.run({...input,id:'unknown-result'}),/INJECTED_TRANSPORT_RESULT_UNKNOWN/);
   const again=createSkillOptOriginalRuntimeV1({directory:failDir,optimizer,rollout:async()=>{attempted++;throw Error('MUST_NOT_REISSUE')}});
   await assert.rejects(again.run({...input,id:'unknown-result'}),/EXTERNAL_RESULT_UNRESOLVED/);
   assert.equal(attempted,1);assert.equal((await records(failDir)).length,1);
   await mark('unresolved_transport_stops_without_fallback');
 }
 report.status='passed';await save(out+'/result.json',report);console.log(JSON.stringify(report));
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};await save(out+'/result.json',report);console.error(error);process.exitCode=1}
