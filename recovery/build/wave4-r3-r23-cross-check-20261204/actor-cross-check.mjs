import fs from 'node:fs/promises';import path from 'node:path';import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';
const D=path.resolve(import.meta.dirname,'../wave4-r23-raptor-intervention-20261204'),rt=path.resolve(import.meta.dirname,'../wave4-offline-resume-20261204/code');
const {validateDecisionChangeReviewV1:validate}=await import(path.join(rt,'packages/online-agent-session/decision-change-review-v1.mjs'));
const prompt=JSON.parse(gunzipSync(await fs.readFile(D+'/Far-planning/prompt.private.gz')));const node=name=>prompt.nodes.find(n=>n.nodeId===name)?.content;
const pair=node('deployment-choice-review').rows, review=node('decision-change-review');
const input=JSON.parse(await fs.readFile(D+'/Far-planning/result.public.json')).submissions[0].arguments;
const context=review?.context ?? review;
assert.equal(context.contextHash,input.decisionChangeReview.contextHash);
const [a,b]=pair;const checks=[];
function check(goal,accepted,row=a,given=row){const sample=structuredClone(input);sample.plan.currentGoal=goal;sample.recommendedCandidateId=row.candidateId;
 if(accepted)assert.doesNotThrow(()=>validate(sample,context,given));else assert.throws(()=>validate(sample,context,given),/PLANNER_CURRENT_GOAL_ACTOR_MISMATCH/);
 checks.push({goal,accepted,selectedRow:row.ref,trustedIdentity:given?.unitId??null});}
check(input.plan.currentGoal,true);check('Deploy the reserve zealot now.',true);
check('Deploy the sentry now.',false);check('Deploy unit ID zealot now.',false);check('部署单位编号zealot。',false);
check('Deploy `zealot` now.',false);check('Deploy unit ID '+a.unitId+' now.',true);check('Deploy the Sentry now.',true,b);
check('Deploy '+a.unitId+' now.',false,b);check('Deploy Zealot now.',false,a,null);check('Deploy Zealot now.',false,a,b);
await fs.writeFile(path.join(import.meta.dirname,'combined-actor.public.json'),JSON.stringify({passed:checks.length,providerCalls:0,checks},null,2));console.log(checks.length,'actor regression controls passed');
