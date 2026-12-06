// Publish an already-ready product draft through the same Web/App accept port.
// No Provider is attached; this command cannot generate, resume or start a game.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {ROSTER_PLANNING_WORKSPACE_API_PREFIX as prefix} from '../packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs';

const root=path.resolve(import.meta.dirname,'..');
const dir=path.resolve(process.argv[2]??'');
const expectedRevision=Number(process.argv[3]);
if(!['slice272-product-generation-v645-','slice272-resource-author-c28-'].some(name=>
  dir.startsWith(path.join(root,'build',name)))||!Number.isSafeInteger(expectedRevision)||expectedRevision<0)
  throw Error('EXACT_LOCAL_PRODUCT_DIRECTORY_AND_REVISION_REQUIRED');
const read=file=>fs.readFile(file,'utf8').then(JSON.parse);
const saved=await read(path.join(dir,'product-run.json'));
if(saved.environmentFile!=='product-environment.json')throw Error('PUBLIC_PRODUCT_ENVIRONMENT_REQUIRED');
const environment=await read(path.join(dir,saved.environmentFile));
const product=await createRosterPlanningProductModuleV1({root,fixtureRoot:environment.fixtureRoot,
  dataDirectory:path.join(dir,'workspace'),mapConfiguration:environment.mapConfiguration,
  ...(environment.referenceArmyRecipes?{referenceArmyRecipes:environment.referenceArmyRecipes}:{})});
try{
  const result=await product.handle({method:'POST',pathname:`${prefix}/workflows/${saved.workflowId}/accept`,body:{expectedRevision}});
  if(!result.response?.ok)throw Object.assign(Error(result.response?.reason??'PRODUCT_ACCEPT_REJECTED'),
    {code:result.response?.reason,httpStatus:result.status,detail:result.response?.detail});
  const {workflow,acceptance}=result.response;
  console.log(JSON.stringify({stage:'product_accepted',httpStatus:result.status,workflowId:saved.workflowId,
    draftRevision:workflow.draftRevision,status:workflow.status,formalPlanAccepted:workflow.formalPlanAccepted,
    roomStarted:workflow.roomStarted,planHash:acceptance.plan.planHash,
    acceptanceFile:path.join(dir,'workspace/decision-product-journeys',saved.workflowId,'acceptance.json'),
    providerAttached:false,modelCalls:0,regenerated:false,strategyImprovementProven:false}));
}finally{await product.closeDecisionWorkflows();}
