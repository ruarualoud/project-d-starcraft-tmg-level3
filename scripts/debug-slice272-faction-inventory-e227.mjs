import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {projectRosterBuilderAuditNumericFactsV1} from '../packages/roster-strategist/roster-builder-candidate-facts-v1.mjs';
import {prepareRosterInventoryClaimsV1,projectRosterInventoryClaimsV1,rosterInventoryRequestIdentityRecoveryV1} from '../packages/roster-strategist/roster-inventory-claims-v1.mjs';
const out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),c=await read(out+'/case.json'),source=c.base+'/workspace/decision-workflows/'+c.id;
const state=await read(source+'/workflow.json'),work=state.work.find(w=>w.id===c.workId),assignment=await read(source+'/artifacts/'+c.inputRef+'.json'),directory=assignment.evidenceDirectory;
const readArtifact=ref=>read(source+'/artifacts/'+ref+'.json');
const evidence=directory.find(e=>e.id===assignment.inputs.currentBuilder.evidenceId),native=await readArtifact(evidence.artifactRef);
const facts=projectRosterBuilderAuditNumericFactsV1({value:native,evidence:{...evidence,validity:'current'}});
const request={roundKind:work.role,responseFormat:{schema:{properties:{catalogueQueries:{}}}},promptNodes:[{kind:'workflow_role_assignment',...assignment},{kind:'builder_audit_numeric_facts',audits:[facts]}]};
if(process.argv.includes('--red')){assert.throws(()=>prepareRosterInventoryClaimsV1(request,{assignment,directory}),/ROSTER_INVENTORY_SOURCE_UNAVAILABLE/);await fs.writeFile(out+'/red.json',JSON.stringify({status:'reproduced',actualFailure:work.failure,nativeFaction:native.audit.armyResourceBudgetResult.factionCard.recordKey}));console.log('RED reproduced');}
else{const prepared=prepareRosterInventoryClaimsV1(request,{assignment,directory}),s=prepared.inventoryVerificationState;
assert.equal(s.subjects.find(x=>x.kind==='faction').recordKey,native.audit.armyResourceBudgetResult.factionCard.recordKey);
assert.deepEqual(s.subjects.find(x=>x.kind==='faction').allowedFields,[]);
assert(s.passages.some(p=>p.boundSubject==='faction'));
const subject=s.subjects.find(u=>u.unitInstanceId==='player1-marine-2'),passage=s.passages.find(p=>p.boundSubject===subject.handle);
const projected=projectRosterInventoryClaimsV1({request:prepared,output:{action:'finish',publicReason:'Offline extraction of the actual stale current-count assertion; not a complete review',coverage:s.passages.map(p=>({passageId:p.id,status:p.id===passage.id?'claims':'no_claim',publicReason:'focused fixture'})),claims:[{passageId:passage.id,quote:'9模型',subject:subject.handle,field:'startingModels',operator:'equals',expectedValueJson:'9'}]}});
assert.equal(projected.errors.length,0);assert(projected.verification.comparisons.some(x=>x.status==='contradiction'&&x.expected===9&&x.actual!==9));
const recovery=await rosterInventoryRequestIdentityRecoveryV1({work,readArtifact});assert(recovery&&recovery.nativeInventoryRef===evidence.artifactRef);
const wrong=structuredClone(assignment);Object.values(wrong.inputs).filter(x=>x.value?.componentKind==='faction_card').forEach(x=>x.value.recordKey='not-selected');
assert.throws(()=>prepareRosterInventoryClaimsV1(request,{assignment:wrong,directory}),/ROSTER_INVENTORY_SOURCE_UNAVAILABLE/);
await fs.writeFile(out+'/local.json',JSON.stringify({status:'passed',checks:['native faction identity delivered without invented quantities','actual stale Marine count remains factual contradiction','unissued exact-source recovery offered','wrong faction still refused'],recovery,comparison:projected.verification},null,2));console.log('GREEN 4');}
