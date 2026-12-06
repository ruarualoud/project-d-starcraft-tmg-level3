import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {assessRosterComparisonPremisesV1} from '../packages/roster-strategist/roster-comparison-premises-v1.mjs';
import {confirmRosterFactClaimsV1} from '../packages/roster-strategist/roster-decision-fact-slots-v1.mjs';
const out=process.argv[2],red=process.argv.includes('--red'),read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const c=await read(out+'/case.json'),dir=c.base+'/workspace/decision-workflows/'+c.id;
const request=await read(dir+'/artifacts/'+c.requestRef+'.json'),review=await read(dir+'/artifacts/'+c.reviewResultRef+'.json');
const contract=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.comparisonPremises.value;
const result=assessRosterComparisonPremisesV1({contract,audit:review.value.premiseAudit,checks:review.value.checks});
if(red){
 assert.equal(result.accepted,false);assert.equal(result.rejectedPremises.length,2);
 assert(result.rejectedPremises.every(r=>r.claimed===2399&&r.actual===2000));
 await fs.writeFile(out+'/red.json',JSON.stringify({status:'reproduced',rejected:result.rejectedPremises,realProviderCalls:0},null,2));
 console.log('RED reproduced: registered source number interpreted as mineral claim');
}else{
 assert.equal(result.accepted,true,JSON.stringify(result.rejectedPremises));
 assert.equal(result.unconfirmedClaims.filter(c=>c.reason==='registered_source_reference_not_quantity').length,2);
 const slot=contract.factSlots.slots.find(s=>s.factId==='builder.army.mineralSpent');
 for(const [text,token,cited]of [['The army costs 1999 minerals (2399).','1999',[2399]],['The army costs 2399 minerals (2399).','2399',[2399]],['The army costs (2399 minerals).','2399',[2399]],['The army costs (2398).','2398',[]]]){
  const check=confirmRosterFactClaimsV1({packet:contract.factSlots,premise:{premiseId:'negative',text},
   claims:[{factId:slot.factId,quote:text,token}],citedEvidenceNumbers:cited});
  assert(check.confirmed.some(c=>c.contradiction),'Actual numeric assertion must still fail: '+text);
 }
 await fs.writeFile(out+'/local.json',JSON.stringify({status:'passed',cases:5,result,realProviderCalls:0},null,2));
 console.log('GREEN actual citation selection corrected; four numeric contradiction cases still rejected');
}
