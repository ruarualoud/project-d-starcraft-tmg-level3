import fs from 'node:fs/promises';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
const root=process.cwd(),base=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),id='decision-37ee784a-09e2-4719-b7ed-93ee954d71d2',cycleId='product:strategy-hypothesis:v1:b3b1ea59fcf8ded0a4c6';
const env=await read(base+'/product-environment.json'),journey=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');let product;
try{product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:base+'/workspace',mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes});
const run=await product.openDecisionWorkflow({runId:id,setup:journey.seed.setup,candidateInput:journey.seed.candidateInput,onRequest(){throw Error('NO_PROVIDER')},onTool(){throw Error('NO_NATIVE')}});
const result=await run.reconsiderPriorInitialRetention({cycleId,authorWorkId:cycleId+':question:decision:plan-r23',expectedAuthorResultRef:'ca75db68dda068ceacbd2570d48818e0e3523259386949bf446513da430f5fa5',expectedDraftRevision:23,reason:'E188 passed Product/cold-recovery gate: prior reviewed retention omitted after Plan-only revision. Restore old choice/review and current Plan to owner; park terminal unknown-cost request without resend or choosing strategy.'});await fs.writeFile(base+'/e188-retention-recovery.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}finally{await product?.closeDecisionWorkflows();}
