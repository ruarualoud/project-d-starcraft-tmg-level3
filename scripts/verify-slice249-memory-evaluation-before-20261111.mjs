import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {bindPostgameOpportunityV1} from '../packages/strategy-skills/postgame-strategy-coverage-v1.mjs';
const root=process.argv[2],policy=JSON.parse(await fs.readFile(root+'/memory-continuous-product/frozen-policy.json','utf8'));
const scope={schemaVersion:'postgame_strategy_opportunity_v1',phases:['movement'],actionTypes:['pass'],minimumDecisions:1,requiredCandidateEvidence:{kind:'memento2_policy'}};
assert.throws(()=>bindPostgameOpportunityV1(scope,{candidate:{entries:[],memento2Policy:policy},baseline:{entries:[]}}),/POSTGAME_OPPORTUNITY_DELIVERY_KIND_UNSUPPORTED/);
await fs.writeFile(root+'/memory-evaluation-before/result.json',JSON.stringify({status:'reproduced',error:'POSTGAME_OPPORTUNITY_DELIVERY_KIND_UNSUPPORTED',meaning:'The existing frozen numerical memory policy cannot register its actual delivery with the shared paired/matrix evaluator.',modelCalls:0,nativeActions:0},null,2));
