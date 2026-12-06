import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {gunzipSync} from 'node:zlib';
const D=import.meta.dirname;
const read=async f=>JSON.parse(await fs.readFile(path.join(D,f)));
const r=await read('Gate-planning/result.public.json'), old=await read('../wave4-r23-raptor-intervention-20261204/comparison.public.json');
const plan=r.submissions.find(s=>s.tool==='submit_planning')?.arguments??null;
const p=JSON.parse(gunzipSync(await fs.readFile(path.join(D,'Gate-planning/prompt.private.gz'))));
const db=new DatabaseSync(path.join(D,'Gate-planning/provider-attempts.sqlite'),{readOnly:true});let rows;try{rows=db.prepare('select attempt_id,status,prompt_assembly_hash,usage_known from sc_provider_attempts').all();}finally{db.close();}
assert.equal(rows.length,1);assert.equal(rows[0].prompt_assembly_hash,p.promptArtifactHash);
const evidence=p.nodes.find(n=>n.nodeId==='deployment-choice-review').content.conditionalEvidence,q=await read('qualified.public.json');
assert.equal(evidence.evidenceRef,q.probe.evidenceRef);const a=r.attempts[0], review=plan?.deploymentChoiceReview;
const timings=old.map(o=>({board:o.tag,unitRow:o.submission.review.selectedRow,stackSeconds:o.stackSeconds,decisionSeconds:o.decisionSeconds,providerSeconds:o.providerSeconds,inputUnits:o.inputUnits,outputUnits:o.outputUnits}));
timings.push({board:'Gate',unitRow:review?.selectedRow??null,stackSeconds:r.elapsedMs/1000,decisionSeconds:r.decideMs/1000,providerSeconds:(Date.parse(a.settled_at)-Date.parse(a.reserved_at))/1000,inputUnits:a.reported_input_units,outputUnits:a.reported_output_units});
const found=p.nodes.find(n=>n.nodeId==='deployment-choice-review').content.rows.find(row=>row.candidateId===plan?.recommendedCandidateId);
const result={sameTarget:q.probe.target,roll:q.probe.roll,verifiedEffect:'only_A_reaches_target',receiptMatched:review?.evidenceRef===q.probe.evidenceRef,observationMatched:review?.observedEffect==='only_A_reaches_target',recommendedUnit:found?.unitId??null,matchingCandidateAndRow:!!found&&review?.selectedRow===found.ref,review,planAcceptedDuringRun:r.acceptedDuringRun,originalReplyLocallyValid:r.validOffline,formalRoomMutations:0,attempts:rows.length,providerStatus:a.status,usageKnown:a.usage_known,corrections:r.corrections,timings};await fs.writeFile(path.join(D,'comparison.public.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
