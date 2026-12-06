import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
const checks=[];
for(const arm of ['Gate','Far']){
 const dir=arm+'-luna/live/';
 const r=JSON.parse(await fs.readFile(dir+'result.public.json'));
 const db=new DatabaseSync(dir+'live-decisions.sqlite',{readOnly:true});
 let record;try{record=decode(db.prepare('SELECT record_json from sc_live_decision_records').get().record_json);}finally{db.close();}
 const c=Object.values(record.decisions).find(c=>c.authority?.stateHash===r.board);
 if(!r.boundary?.accepted){checks.push({arm,signed:false});continue;}
 const selected=c.plannerResult,publicSummary=JSON.parse(selected.publicPlanSummary);
 const ref=selected.placementTradeoff.certifiedContact,who=ref.attacker.name,whom=ref.target.name;
 assert(publicSummary.deploymentTradeoff.includes('opposing '+who+' against friendly '+whom+' ('+ref.target.modelId+')'));
 const args=r.args;assert.equal(publicSummary.plan,args.plan.currentGoal);
 assert.equal(ref.factRef,Object.keys(args.deploymentDecision.contactAssessment)[0]);assert.equal(ref.stateHash,r.board);
 checks.push({arm,signed:true,observedFact:ref,judgeRendered:publicSummary.deploymentTradeoff,modelAuthoredGoal:publicSummary.plan,
    modelWeight:args.deploymentDecision.contactAssessment[ref.factRef],exact:r.cold.actionHash});
}
await fs.writeFile('signed-direction.public.json',JSON.stringify(checks,null,2)+'\n');
