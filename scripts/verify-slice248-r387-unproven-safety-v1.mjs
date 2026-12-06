import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inspectStarcraftTmgFormationThreatClaimsV1 as inspect} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
const [capturePath,reportPath]=process.argv.slice(2);
const bytes=await fs.readFile(capturePath),cap=JSON.parse(bytes);
const originalHash=createHash('sha256').update(bytes).digest('hex');
assert.equal(cap.authority.stateRevision,387);
const observation={units:cap.queryReceipts[0].result.nodes.units.map(n=>({unitId:n.nodeId,unitName:n.unitName,sideRelation:n.sideRelation}))};
const run=raw=>inspect({raw,queryReceipts:cap.queryReceipts,spatialObservation:observation});
const actual=run(cap.raw);
const report={schema:'r387_unproven_safety_regression_v1',sourceChoice:'choice-b8ef1960dee7a98c875a644d6a8dea3ee4ab8e001684e4f8f6a3fcbde71e69d4',sourceHash:originalHash,
 actualContradictions:actual.contradictions,checks:[],modelCalls:0,roomMutations:0};
try {
 assert.equal(actual.contradicted,false,'No queried endpoint is proven safe denies evidence of safety, not the current threat.');
 report.checks.push('actual paid Action is not a contradictory safety claim');
 const check=(reason,expected,label)=>{
  const raw={rejectedAlternatives:[{candidateId:cap.raw.rejectedAlternatives[1].candidateId,reason}]};
  const result=run(raw);assert.equal(result.contradicted,expected,label);report.checks.push(label);
 };
 check('Kerrigan Run forfeits the entire 5-die Energy Blast batch. No queried Run endpoint is proven outside every current-round Marine fire band, so the reposition is unproven safety rather than a demonstrated escape.',false,'first paid correction also passes');
 check('Kerrigan is currently outside every current-round Marine fire band.',true,'current false safety still blocks');
 check('No Kerrigan Run endpoint is proven outside every current-round Marine fire band, but Kerrigan is currently outside every current-round Marine fire band.',true,'independent positive false claim is not hidden');
 check('Kerrigan is not proven outside every current-round Marine fire band.',false,'explicit lack of proof is not safety');
 check('Kerrigan is proven outside every current-round Marine fire band.',true,'positive proof claim remains checked');
 assert.equal(createHash('sha256').update(await fs.readFile(capturePath)).digest('hex'),originalHash);
 report.checks.push('original paid answer and Native graph unchanged');
 report.status='passed';
}catch(error){report.status='failed';report.failure={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(reportPath,JSON.stringify(report,null,2));
console.log(JSON.stringify({status:report.status,checks:report.checks,failure:report.failure}));
