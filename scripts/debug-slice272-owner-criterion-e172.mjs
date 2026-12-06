// Concrete E158 bug: an owner writes current-minus-alternative in prose while
// increase_quantity executes alternative-minus-current. New author wire must
// have one source for direction; immutable paid contracts retain their meaning.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as intent from '../packages/roster-strategist/roster-comparison-intent-v1.mjs';
import {decisionVersionFixture} from './debug-slice272-decision-version-e171.mjs';
import {projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
const root=new URL('../',import.meta.url).pathname,out=await fs.mkdtemp(root+'build/slice272-owner-criterion-e172-');
const report={out,checks:[],realProviderCalls:0,nativeQueries:0};
try{
 const {binding}=await decisionVersionFixture(),policy=binding.decisionTest.decisionPolicy,old=structuredClone(policy);
 const schema={type:'object',properties:{policy:intent.ROSTER_COMPARISON_DECISION_POLICY_SCHEMA_V2},required:['policy'],additionalProperties:false};
 const request={roundKind:'roster_workflow_strategy_decision',contextHash:'offline-e172',promptNodes:[],responseFormat:{schemaName:'offline_policy',schema},userMessage:'OFFLINE author policy'};
 assert.equal(typeof intent.prepareRosterComparisonOwnerCriterionV1,'function','Author has no single-source criterion wire; contradictory prose is still independently writable');
 const fresh=intent.prepareRosterComparisonOwnerCriterionV1(request);
 assert(!fresh.responseFormat.schema.properties.policy.properties.criterion.properties.hypothesis);
 const wire={policy:structuredClone(policy)};delete wire.policy.criterion.hypothesis;
 const projected=projectRosterStrategyRepairOutputV1({request:fresh,output:wire});assert.deepEqual(projected.errors,[]);
 assert.match(projected.output.policy.criterion.hypothesis,/alternative.*higher than current/u);
 assert.deepEqual(projected.output.policy.outcomes,old.outcomes);assert.deepEqual(policy,old);
 assert.deepEqual(projectRosterStrategyRepairOutputV1({request,output:{policy:old}}).output.policy,old);
 report.checks.push('single-writable-direction-and-old-paid-contract-unchanged');
 wire.policy.criterion.intent='decrease_quantity';
 assert.match(projectRosterStrategyRepairOutputV1({request:fresh,output:wire}).output.policy.criterion.hypothesis,/alternative.*lower than current/u);
 wire.policy.criterion.hypothesis='the opposite';
 assert(projectRosterStrategyRepairOutputV1({request:fresh,output:wire}).errors.length);
 delete wire.policy.criterion.hypothesis;delete wire.policy.criterion.intent;
 assert(projectRosterStrategyRepairOutputV1({request:fresh,output:wire}).errors.length);
 report.checks.push('reverse-direction-conflict-and-missing-choice-rejected');report.status='passed';
}catch(e){report.status='failed';report.failure={message:e.message,stack:e.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
