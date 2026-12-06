import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {prepareRosterInventoryClaimsV1,projectRosterInventoryClaimsV1} from '../packages/roster-strategist/roster-inventory-claims-v1.mjs';
import {projectRosterBuilderAuditNumericFactsV1} from '../packages/roster-strategist/roster-builder-candidate-facts-v1.mjs';
const out=process.argv[2],phase=process.argv[3],read=p=>fs.readFile(p,'utf8').then(JSON.parse),c=await read(out+'/case.json'),base=c.base+'/workspace/decision-workflows/'+c.id,art=base+'/artifacts/',s=await read(base+'/workflow.json'),d=await read(art+c.draftRef+'.json'),a=await read(art+c.inputRef+'.json'),q=await read(art+c.requestRef+'.json');
const report={phase,checks:[],providerCalls:0,nativeCalls:0};
try{
 const directory=a.evidenceDirectory;
 for(const e of s.evidence.filter(e=>e.id.startsWith('draft:r9:plan:'))){const val=await read(art+e.artifactRef+'.json');a.inputs['full-'+e.id]={source:'evidence',status:'read',evidenceId:e.id,pointer:'',value:val};}
 const e=directory.find(e=>e.id==='draft:r9:builder'),native=await read(art+e.artifactRef+'.json'),facts=projectRosterBuilderAuditNumericFactsV1({value:native,evidence:e});
 const req=prepareRosterInventoryClaimsV1({...q,promptNodes:[{kind:'workflow_role_assignment',inputs:a.inputs},{kind:'builder_audit_numeric_facts',audits:[facts]}]},{assignment:a,directory});
 await fs.writeFile(out+'/prepared-'+phase+'.json',JSON.stringify(req));
 const ps=req.inventoryVerificationState.passages;
 assert(ps.some(p=>p.text.includes('起始9 Supply')),'lossConsequencesText must be delivered, not silently omitted');
 assert(ps.some(p=>p.text.includes('补足410矿')),'reinforcementPolicyText must be delivered');
 report.checks.push('真实旧损失/部署文本进入同一库存提取路径');
 const target=ps.find(p=>p.text.includes('起始9 Supply'));
 const output={action:'finish',publicReason:'注入已定位事实错误；不判断策略',coverage:ps.map(p=>({passageId:p.id,status:p.id===target.id?'claims':'no_claim',publicReason:'定点测试'})),claims:[{passageId:target.id,quote:'当前军表起始9 Supply',subject:'roster',field:'startingSupply',operator:'equals',expectedValueJson:'9'}]};
 const result=projectRosterInventoryClaimsV1({request:req,output});assert.deepEqual(result.errors,[]);assert.equal(result.output.checks[0].verdict,'requires_revision');
 assert.equal(result.verification.comparisons[0].actual,11);
 report.checks.push('Native 11明确否决旧9；不是审核器战略偏好');
 report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
await fs.writeFile(out+'/'+phase+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
