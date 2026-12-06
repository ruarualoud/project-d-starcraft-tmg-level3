import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {inspectStarcraftTmgActionParametersV1,compileStarcraftTmgActionParameterContractV1} from '../packages/online-agent-session/action-parameter-contract-v1.mjs';
const [choiceFile,out]=process.argv.slice(2);
const choice=JSON.parse(await fs.readFile(choiceFile,'utf8'));
const domain=choice.actionIndex.find(x=>x.id===choice.plannerResult.recommendedCandidateId).action;
const ids=n=>n.map(i=>'player2-swarmling-model-'+i);
const report={status:'running',checks:[],modelCalls:0};
try {
 const bad=inspectStarcraftTmgActionParametersV1(domain,{casualtyModelIds:ids([13,4,15])});
 report.originalInvalidInspection=bad;
 assert.equal(bad.valid,false,'Original r419 illegal ordered casualty selection must be rejected by the shared contract');
 assert.deepEqual(bad.fieldIssues[0].allowedValues,ids([4,6,8,9]));
 assert.deepEqual(compileStarcraftTmgActionParameterContractV1(domain).casualtySelection.legalNextModelIds,ids([4,6,8,9]));
 for(const sequence of [[4,6,8],[9,8,4]])assert.equal(inspectStarcraftTmgActionParametersV1(domain,{casualtyModelIds:ids(sequence)}).valid,true);
 for(const sequence of [[4,4,8],[4,6,13],[4,6,999],[4,6]])assert.equal(inspectStarcraftTmgActionParametersV1(domain,{casualtyModelIds:ids(sequence)}).valid,false);
 report.checks.push('Current native prefix facts are exposed; legal choices accepted, original error/duplicate/count/unknown and later-prefix errors rejected');
 report.status='passed';
}catch(e){report.status='failed';report.error=e.message;}
await fs.writeFile(out,JSON.stringify(report,null,2));console.log(JSON.stringify({status:report.status,error:report.error}));process.exitCode=report.status==='passed'?0:1;
