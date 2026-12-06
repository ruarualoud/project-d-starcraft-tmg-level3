import assert from 'node:assert/strict';
import fs from 'node:fs';
import {judge} from '../validate.mjs';
import {read} from '../../../fixture.mjs';
for(const slot of ['full-projected-next','split-projected-finish']){
 const raw=read(new URL('../'+slot+'.plan.json',import.meta.url)),p=read(new URL('../'+slot+'.prompt.json',import.meta.url));
 const result=judge(raw,p);
 assert.equal(result.accepted,true);assert.equal(result.actual.lifecycleAssessment.successorEvidenceRef,raw.lifecycleAssessment.successorEvidenceRef);
 assert.match(result.actual.lifecycleAssessment.plannedFollowUpActions[0].actionType,/reassess/);
 console.log(slot,JSON.stringify({before:true,candidate:result.ref,followUp:result.actual.lifecycleAssessment.plannedFollowUpActions[0].actionType,unverifiedReference:result.actual.lifecycleAssessment.successorEvidenceRef}));
}
