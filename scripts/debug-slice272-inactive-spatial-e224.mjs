import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {projectRosterAuthorCommandV1} from '../packages/roster-strategist/roster-workflow-author-command-v1.mjs';
import * as inquiry from '../packages/roster-strategist/roster-workflow-fact-inquiry-v1.mjs';
const out=process.argv[2],red=process.argv.includes('--red'),read=p=>fs.readFile(p,'utf8').then(JSON.parse),c=await read(out+'/case.json'),dir=c.base+'/workspace/decision-workflows/'+c.id;
const request=await read(dir+'/artifacts/'+c.requestRef+'.json'),reply=await read(dir+'/artifacts/'+c.replyRef+'.json');
const mapped=projectRosterAuthorCommandV1({request,output:reply.output});assert.equal(mapped.errors.length,0);
const original=mapped.output.decisions[0],check=d=>inquiry.rosterDecisionInvestigationErrorV1(d,{requiredProofContractVersion:2,requiredCandidateQueryVersion:1});
if(red){assert.equal(check(original)?.code,'investigation_spatial_scope_invalid');await fs.writeFile(out+'/red.json',JSON.stringify({status:'reproduced',error:check(original),realProviderCalls:0},null,2));console.log('RED reproduced unnecessary map geometry scope rejection');}
else{
 const p=inquiry.projectRosterInactiveSpatialScopeV1(mapped.output);assert.equal(check(p.output.decisions[0]),null);
 assert.equal(p.projection.length,1);assert.deepEqual(p.projection[0].original,original.nextInvestigation.proofContract.obligations[0].spatialScope);
 assert.equal(p.output.decisions[0].nextInvestigation.proofContract.obligations[0].spatialScope,null);
 const expected=structuredClone(mapped.output);expected.decisions[0].nextInvestigation.proofContract.obligations[0].spatialScope=null;
 assert.deepEqual(p.output,expected);assert.notEqual(original.nextInvestigation.proofContract.obligations[0].spatialScope,null);
 for(const observation of ['arrival_round','marker_control']){
  const x=structuredClone(mapped.output),o=x.decisions[0].nextInvestigation.proofContract.obligations[0];o.observation=observation;o.proofRequirement=observation==='marker_control'?'state_verdict':'conditional_witness';o.roundScope={kind:'bounded_rounds',throughRound:2};o.spatialScope=null;
  const n=inquiry.projectRosterInactiveSpatialScopeV1(x);assert.equal(n.projection.length,0);assert.equal(check(n.output.decisions[0])?.code,'investigation_spatial_scope_invalid');
 }
 const joint=structuredClone(mapped.output),jo=joint.decisions[0].nextInvestigation.proofContract.obligations[0];jo.observation='marker_control';jo.proofRequirement='state_verdict';jo.spatialScope.relation='joint_state';
 assert.deepEqual(inquiry.projectRosterInactiveSpatialScopeV1(joint).output,joint);
 await fs.writeFile(out+'/local.json',JSON.stringify({status:'passed',checks:['actual map query unblocked without changing selected observation/proof/conditions/consequence/mutation','raw scope retained in projection and source unchanged','arrival without scope still rejected','control without scope still rejected','actual joint scope never removed'],projection:p.projection,realProviderCalls:0},null,2));console.log('GREEN 5 scope-boundary cases');
}
