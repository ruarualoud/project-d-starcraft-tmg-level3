import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import{prepareRosterSourceReviewRequestV1}from'../packages/roster-strategist/roster-source-review-presentation-v1.mjs';
import{rosterReviewOriginalQuestionCoverageErrorV1}from'../packages/roster-strategist/roster-review-data-questions-v1.mjs';
import{validateStarcraftTmgProviderJsonSchemaValueV1 as validate}from'../packages/structured-generation/output-contract-registry-v1.mjs';
const nav=JSON.parse(await fs.readFile('build/e123-live-current.json'));const raw=JSON.parse(await fs.readFile(nav.workflowDirectory+'/artifacts/eb68d073c0fc6f15edb6226413f7d6a11a4cdea54d2461c0cd86a7f284f0242f.json'));
const original=['保留原来的局部事实问题'];raw.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.originalDataQuestions={source:'literal',value:original};
const validateRows=(schema,rows)=>validate({type:'object',additionalProperties:false,properties:{dataQuestions:schema},required:['dataQuestions']},{dataQuestions:rows});
const report={providerCalls:0,nativeCalls:0};try{const r=prepareRosterSourceReviewRequestV1(raw),schema=r.responseFormat.schema.properties.checks.items.properties.dataQuestions;
// The form length assertions already passed; continue only the schema/consumer remainder.

const rows=[{question:original[0],classification:'future_condition',publicReason:'工程注入：该旧问题只涉及未来选择，不虚构观测',evidenceNumbers:[]}];assert.equal(validateRows(schema,rows).ok,true);assert.equal(rosterReviewOriginalQuestionCoverageErrorV1(original,[{dataQuestions:rows}]),null);
assert.equal(validateRows(schema,[{...rows[0],question:'新增无限未来问题'}]).ok,false);report.pass=true;
}catch(e){report.pass=false;report.error=e.message;process.exitCode=1;}console.log(JSON.stringify(report));
