import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {gunzipSync} from 'node:zlib';import path from 'node:path';
const D=import.meta.dirname,rt="/Users/rualoud/Downloads/codex_project/project-d/build/wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend/runtime",im=n=>import(path.join(rt,'packages/online-agent-session',n));
const {readBoundDeploymentReview:read,boundDeploymentRows:bind}=await im('bound-deployment-review-v2.mjs');
const {currentDeploymentProbe:project}=await im('deployment-probe-reading-v1.mjs');
const {probe}=JSON.parse(await fs.readFile(D+'/qualified.public.json')),s=JSON.parse(gunzipSync(await fs.readFile(D+'/state/Gate-complete-input.gz'))),i=s.input,auth={...i.spatialActionSpace.authority,spatialActionSpaceHash:i.spatialActionSpace.actionSpaceHash};
const choice={stage:'planning',authority:auth,queryReceipts:s.receipts,deploymentPeerEvidence:{authority:auth,rows:s.rows}};const rows=bind(i,choice),p=project(probe,rows,auth),e=code=>Object.assign(new Error(code),{code});
assert.equal(p.finding,'only_A_reaches_target');const checked=[];
function check(ref,basis,valid){const row=rows.find(r=>r.ref===ref);const review={selectedRow:ref,evidenceRef:p.evidenceRef,observedEffect:p.finding,choiceBasis:basis,goal:'Choose the current deployment.',opponentEffect:'These two full placements change contact with the same target.',payoffStatus:'conditional',marginalPayoff:'Balance the tested contact against bodies and supply.',switchIf:'Reconsider if the available charge budget changes.'};
 const verify=()=>read({deploymentChoiceReview:review},rows,row.candidateId,e,p);
 if(valid)assert.doesNotThrow(verify);else assert.throws(verify,{code:'PLANNER_DEPLOYMENT_CHOICE_EFFECT_UNPROVED'});
 checked.push({ref,basis,valid});
}
check('A','other_priority',true);check('B','other_priority',true);check('A','allow_this_contact',true);check('B','deny_this_contact',true);check('A','deny_this_contact',false);check('B','allow_this_contact',false);
assert.equal(project(probe,[...rows].reverse(),auth),null);assert.equal(project(probe,rows,{...auth,seatKey:'player1'}),null);
const spoof=structuredClone(choice);spoof.deploymentPeerEvidence.rows[1].receiptHash=s.rows[0].receiptHash;assert.equal(bind(i,spoof),null);await fs.writeFile(D+'/choice-controls.public.json',JSON.stringify(checked,null,2));console.log('choice controls passed');
