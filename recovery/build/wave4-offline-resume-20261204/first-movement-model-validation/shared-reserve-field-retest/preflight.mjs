import assert from 'node:assert/strict';
import {start,write,read} from './trial.mjs';
import {applyReserveFieldEdit} from '../../code/packages/online-agent-session/reserve-window-comparison-v1.mjs';
import {sharedReserveEvaluations,deploymentPassEvidence} from '../../code/packages/online-agent-session/deployment-comparison-v1.mjs';
const rows=[];
for(const step of [3,16,18]){
 const trial=start(step),{x,init,bad,choice}=trial;const a=bad.output.providerTurn.toolCalls[0].arguments,s=init.source,f=s.field;
 console.log('source',step,init.error.code,f);assert.equal(f,({3:'actionSelection',16:'reserveFields',18:'reserveFields'})[step]);
 const withValue=(value,field=f)=>({reserveEditKey:s.key,field,value,reason:'I retain this choice for its stated board tradeoff.'});
 const output=(name,args)=>({...bad.output,providerTurn:{...bad.output.providerTurn,toolCalls:[{...bad.output.providerTurn.toolCalls[0],name,arguments:args}]}});
 let v;
 if(step===3)v={kind:'measured',ref:a.reserveComparison.nowRef};
 if(step!==3){
  v={};const row=x.input.deploymentComparison.rows.find(r=>r.evidenceRef===a.reserveComparison.nowRef);
  const other=x.input.deploymentComparison.rows.find(r=>r.cost!==row.cost && r.actualEntry!==row.actualEntry);
  for(const field of s.fields){
   if(field==='otherPlacements')v[field]=[{ref:other.evidenceRef,evaluation:'This opposite entry and different cost change the deployment opportunity.'}];
   if(field==='deployNow'||field==='choiceReason')v[field]='The Adept stands 8.082 inches from marker 4 and does not contest it; the present benefit is presence by Alarak.';
   if(field==='passJustification')v[field]={immediatePassBenefit:null,laterUse:structuredClone(read('../pass-payoff-regression/final.json').find(i=>i.step===18).baseline.details.laterUse)};
  }
 }
 const edit=withValue(v);const applied=applyReserveFieldEdit(edit,s);const diff=structuredClone(a);
 if(f==='actionSelection')diff.actionSelection=v;else for(const [k,val] of Object.entries(v)){if(k==='passJustification')Object.assign(diff.reserveComparison,val);else diff.reserveComparison[k]=val;}assert.deepEqual(applied,diff);
 const judged=trial.evaluate(output('correct_reserve_field',edit));assert.ok(judged.accepted,judged.error?.message);
 assert.throws(()=>applyReserveFieldEdit({...edit,extra:true},s));assert.throws(()=>applyReserveFieldEdit({...edit,reserveEditKey:'stale'},s));
 if(step===3)assert.throws(()=>applyReserveFieldEdit(withValue({kind:'measured',ref:'a59902e39475'}),s));
 const prior=read('../pass-payoff-regression/'+x.outDir+'/turn-'+({3:3,16:2,18:2})[step]+'.response.json').output.providerTurn.toolCalls[0].arguments;
 const replan={...prior,reconsiderationReason:'A different measured placement offers a better position for the current round.'};
 // Reuse a legacy full response but populate its genuinely evaluated placement rows in the new common table.
 const reserve=replan.reserveComparison,survey=x.input.deploymentComparison;
 const seen=new Set([reserve.nowRef]);reserve.otherPlacements=[];
 for(const c of replan.candidateComparisons)for(const ref of c.reserveEntryRefs||[]){if(seen.has(ref)||!survey.rows.some(r=>r.evidenceRef===ref&&r.candidateId===c.candidateId))continue;seen.add(ref);reserve.otherPlacements.push({ref,evaluation:c.evaluation});}
 // Add known opposite-entry and cost witnesses when the old deploy-only submission exempted them.
 for(const r of survey.rows){if(!seen.has(r.evidenceRef)){reserve.otherPlacements.push({ref:r.evidenceRef,evaluation:'Counterexample fixture evaluating the measured cost and position of this alternative.'});seen.add(r.evidenceRef);}}
 const changed=trial.evaluate(output('submit_planning',replan));assert.ok(changed.accepted,changed.error?.message);
 const missing=structuredClone(replan);delete missing.reconsiderationReason;assert.equal(trial.evaluate(output('submit_planning',missing)).error.code,'PLANNER_RESERVE_RECONSIDERATION_REASON_REQUIRED');
 const pass=x.c.actionIndex.find(a=>a.action.actionType==='pass');
 for(const [cs,expected] of [[reserve,true],[{...reserve,otherPlacements:[]},false]]){
  const comparisons=sharedReserveEvaluations(survey,pass.id,cs,[]);assert.equal(deploymentPassEvidence(survey,comparisons),expected);
  for(const type of ['pass','deploy']){const {validateOpeningPassComparisonV1:verify}=await import('../../code/packages/online-agent-session/live-flash-decision-port-v1.mjs');
   if(expected)verify(x.input,{action:{actionType:type}},comparisons,x.receipts);else assert.throws(()=>verify(x.input,{action:{actionType:type}},comparisons,x.receipts),{code:'PLANNER_RESERVE_COST_AND_ENTRY_COMPARISON_UNBOUND'});}
 }
 write(x.outDir+'/seed.json',init.p);
 rows.push({step,source:s.key,field:f,old:trial.base.promptArtifactHash,keep:judged.accepted,remaining:judged.error?.reserveRepairField||null,reselect:changed.accepted,equalCoverage:true});
}
write('offline.json',rows);console.log(rows);
