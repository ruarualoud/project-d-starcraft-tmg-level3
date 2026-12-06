import assert from 'node:assert/strict';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {solverVersion} from './poland-long-jobs.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {openingGrids,openGrid,gridReceipt,gridBoundaryEvidence} from './poland-opening-grid-store.mjs';
import {verifyGridBound} from './poland-verify-grid-bound.mjs';

const {root,room}=restoreEquippedPolandRoom(),study=studyFor(root,{},room),menu=study.menu(root);
const db=openGrid();
try {
  const rows=db.prepare(`SELECT l.*,p.journal FROM lane l JOIN probe p ON p.lane=l.id AND p.ordinal=0
    WHERE l.version=? AND l.parent=? AND l.source=? AND p.journal IS NOT NULL ORDER BY l.rowid`).all(solverVersion(),root.journalHeadHash,root.stateHash);
  assert(rows.length,'No signed first-deployment templates');
  const certificates=[];
  for (const lane of rows) {
    const receipt=gridReceipt(lane.journal),base=receipt.proposal,window=JSON.parse(lane.window);
    assert.equal(receipt.legalSpaceHash,menu.space.legalSpaceHash);
    assert.equal(receipt.previousJournalHash,root.journalHeadHash);
    const d=menu.space.parameterDomains.find(d=>d.domainId===base.domainId);
    const edge=d.constraints.entrySegments.find(e=>e.segmentId===lane.entry);
    const proof=verifyGridBound(db,root,study,menu,{id:lane.id,base,domain:d,edge,window},receipt,{recheck:true});
    if(proof){
      const evidence=gridBoundaryEvidence(proof.digest,receipt);assert(evidence);
      certificates.push({base:lane.base,unit:lane.unit,entry:lane.entry,...evidence});
      console.log(lane.unit,lane.entry,'excluded',proof.excluded,'of',window.total);
    }
  }
  const {lanes}=openingGrids(solverVersion(),root.stateHash,root.matchBindingHash,rows[0].study);
  writeJson(new URL('equipped-match/opening-grid-bounds.public.json',directory),{version:solverVersion(),room:root.roomId,
    source:root.stateHash,parent:root.journalHeadHash,binding:root.matchBindingHash,legalSpace:menu.space.legalSpaceHash,
    certificates,lanes:lanes.map(({unit,entry,base,window,boundary,checked,rejected,probes})=>({unit,entry,base,window,boundary,checked,rejected,
      signed:probes.filter(p=>p.journal).map(({ordinal,along,depth,job,journal})=>({ordinal,along,depth,job,journal}))})),
    modelCalls:0,positionCoverageComplete:false,terminalValueProved:false,trainingTruth:false});
} finally {db.close();}
