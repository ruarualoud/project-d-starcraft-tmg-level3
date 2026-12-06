import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile,writeFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {selectStarcraftTmgPlannerLocalReplayAttemptV1 as replay} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/live-flash-decision-port-v1.mjs';
const read=async f=>JSON.parse(await readFile(f));
const paid=await read('single-live/result.public.json'), summary=await read('comparison.public.json');
const {input:original,receipts}=JSON.parse(gunzipSync(await readFile('../wave4-r23-deployment-reachability-20261204/state/Gate-complete-input.gz')));
const input={...original,memory:original.matchMemory};
const key=paid.boundary.attemptKey,db=new DatabaseSync('single-live/live-decisions.sqlite',{readOnly:true});
let signed,sourceRevision;
try {
  for(const row of db.prepare('SELECT revision,payload FROM experiment_commits ORDER BY revision').iterate()){
    const snapshot=decode(row.payload);
    const candidate=Object.values(snapshot.decisions).find(c=>c.authority.stateHash===paid.board);
    if(candidate?.plannerResultAttemptKey===key && candidate.firstDeploymentPlanAccepted){
      signed=candidate;sourceRevision=row.revision;break;
    }
  }
}finally{db.close();}
assert(signed);
const actual=replay(signed,input,{eligibleAlreadyRevalidatedAttemptKeys:[key],onlyValid:true});
assert.equal(actual,key);
const formation=signed.plannerResult.formationIntentSource;
const solver=receipts.find(r=>r.queryReceiptHash===formation.queryReceiptHash);
const selected=signed.plannerResult.deploymentChoiceReview.selectedPlacement;
assert.equal(solver.result.formationOptions.length,1);
assert.equal(solver.result.formationOptions[0].actionHash,selected);
const raw=paid.submissions[0].arguments;
const former=await read('../wave4-r23-single-selection-live-20261204/single-live/result.public.json');
const old=former.submissions[0].arguments.deploymentDecision,current=raw.deploymentDecision;
assert.deepEqual([current.choice,current.priority,current.counterweight],[old.choice,old.priority,old.counterweight]);
Object.assign(summary,{coldRead:{sourceRevision,replayedAttempt:actual,actionHash:selected,formationSource:formation.kind},
  comparisonWithPrevious:{samePlacement:true,samePriority:true,sameCounterweight:true,declaredDecisionEffect:current.reflection.decisionEffect,
    modelGoal:raw.plan.currentGoal,modelOpponentBelief:raw.plan.opponentModel,contactFactsSuppliedBy:'referee'},
  afterPlanning:{roomActions:0,additionalProviderRequests:0,warning:paid.warnings,stop:paid.returnReason}});
await writeFile('comparison.public.json',JSON.stringify(summary,null,2)+'\n');
console.log('cold replay and exact formation match',sourceRevision,selected);
