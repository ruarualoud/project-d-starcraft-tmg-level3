import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {folder} from './poland-long-jobs.mjs';
import {branchScene,branchDescription} from './poland-branch-room.mjs';
import {searchReceipt} from './poland-search-receipt.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {atomicWrite} from '../lib/development-context.mjs';
import {WAVE4_POLAND_EQUIPPED_RELEASE} from '../../packages/source-data/wave4-player-source-rulings-v1.mjs';

const match=path.join(folder,'..','equipped-match');
const json=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const choices=json(path.join(match,'opening-support-choice.public.json'));
const supported=json(path.join(match,'opening-opponent-windows.public.json'));
const queue=new DatabaseSync(path.join(folder,'queue.sqlite'),{readOnly:true});
queue.exec('pragma busy_timeout=12000');
const request=queue.prepare('select start from line_request where job=? and start=?');
async function fromDesk(endpoint){
  const response=await fetch('http://127.0.0.1:18946/equipped-receipts/'+endpoint+'.json');
  assert.equal(response.status,200);
  return response.json();
}
function receipt(job,journal){
  const r=searchReceipt(folder,job,journal);
  assert(r);assert.equal(r.journalHash,journal);
  const {journalHash,refereeSignature,audit,...content}=r;
  assert(verifyPolandReceipt(content,refereeSignature));
  return r;
}

try{
  assert.equal(choices.opening,supported.opening);
  const roster=await fromDesk('roster');
  const release=path.join(match,'..','equipped-release');
  const manifest=json(path.join(release,'player-manifest.json'));
  const initial=json(path.join(release,'first-deployment.public.json'));
  assert.equal(manifest.releaseId,WAVE4_POLAND_EQUIPPED_RELEASE);
  assert.equal(manifest.manifestHash,roster.manifest);
  assert.equal(initial.binding,roster.binding);assert.equal(initial.registry,roster.registry);
  assert.equal(initial.root,choices.opening);
  const source=json('content/adversarial-search/poland-r1.json');
  for(const [side,army] of Object.entries(roster.sides)){
    assert.equal(source.sides[side].name,army.player);
    assert.equal(source.sides[side].units.length,army.units);
    assert.equal(army.minerals,2000);assert.equal(army.gas,200);
    assert(source.sides[side].units.every(([key])=>key!=='archon'));
  }
  assert.equal(new Set(roster.definitions.map(d=>d.definitionId)).size,roster.total);
  assert(roster.definitions.every(d=>d.status==='executable_exact'));
  assert.equal(roster.exact,roster.total);assert.equal(roster.pending,0);
  const admission=json('coordination/wave4/ability-wiring-progress.json').activePlayerSourceAdmission;
  assert.equal(admission.implementedAtoms,admission.requiredBySourceReviewedRecords);
  const expectedSquads=new Set(source.sides.player2.units.map(([key],index)=>key+'-'+(index+1)));
  const controlledUnit='zealot-9',controlledLines=[];
  let controlledFormation;
  const windows=[];
  for(const c of choices.rows){
    const withSupport=supported.rows.find(r=>r.job===c.job);
    assert(withSupport);assert.deepEqual(c.point,withSupport.point);
    const place=receipt(c.job,c.parent),cast=receipt(c.job,c.support.receipt),end=receipt(c.job,c.finish.receipt);
    assert.equal(place.preStateHash,choices.opening);
    assert.equal(cast.previousJournalHash,c.parent);assert.equal(end.previousJournalHash,c.parent);
    assert.equal(cast.preStateHash,place.postStateHash);assert.equal(end.preStateHash,place.postStateHash);
    assert.equal(cast.legalSpaceHash,end.legalSpaceHash);
    const own=(await fromDesk('branches/'+c.scene)).bounds;
    assert.equal(own.isOpponent,false);
    assert([cast,end].every(r=>own.replies.some(v=>v.action===r.proposalHash&&v.receipt===r.journalHash)));
    for(const [usesSupport,scene,parent] of [[true,withSupport.scene,withSupport.parent],[false,c.withoutSupport,c.finish.receipt]]){
      const line=branchDescription(branchScene(scene)),r=receipt(c.job,parent);
      assert.equal(line.rootState,choices.opening);assert.equal(line.journal,parent);assert.equal(line.state,r.postStateHash);
      assert.equal(line.steps[0].journal,c.parent);
      assert.equal(line.step,usesSupport?3:2);
      assert.equal(line.steps[1].journal,usesSupport?c.support.receipt:c.finish.receipt);
      assert.equal(r.action.actionType,'finish_activation');
      const evidence=json(path.join(folder,'units-'+c.job+'-'+parent+'-lines.public.json'));
      assert.equal(evidence.state,line.state);assert.equal(evidence.side,'player2');
      const v=(await fromDesk('branches/'+scene)).bounds;
      assert.equal(v.isOpponent,true);
      assert.equal(v.deployments.offered,roster.sides.player2.units);assert.equal(v.deployments.verified,v.deployments.offered);
      assert.deepEqual(new Set(evidence.lines.map(e=>e.unit)),expectedSquads);
      assert.equal(new Set(evidence.lines.map(e=>e.domain)).size,v.deployments.verified);
      for(const e of evidence.lines){
        const s=receipt(c.job,e.receipt);
        assert.equal(s.previousJournalHash,parent);assert.equal(s.preStateHash,line.state);
        assert.equal(s.legalSpaceHash,evidence.legalSpace);assert.equal(s.applyingSeatKey,'player2');
        assert.equal(s.action.pieceId,e.unit);assert.equal(s.proposal.domainId,e.domain);
        assert(v.replies.some(a=>a.action===s.proposalHash&&a.receipt===e.receipt));
        assert(request.get(c.job,e.receipt));
        if(e.unit===controlledUnit){
          const parameters=s.proposal.parameters;
          const formation={leader:parameters.leadingModelId,point:parameters.path.at(-1),placements:parameters.placements};
          if(controlledFormation)assert.deepEqual(formation,controlledFormation);
          else controlledFormation=formation;
          controlledLines.push({job:c.job,receipt:e.receipt,opponentScene:scene,usesSupport,raynorPoint:c.point});
        }
      }
      windows.push({job:c.job,raynorPoint:c.point,ownScene:c.scene,usesSupport,opponentScene:scene,parent,
        source:line.state,legalSpace:evidence.legalSpace,queued:evidence.lines.map(e=>({unit:e.unit,receipt:e.receipt})),
        knownActions:v.replies.length,menuOpen:v.menuOpen,before:v.before,opening:v.opening});
    }
  }
  assert.equal(controlledLines.length,4);
  assert.equal(new Set(windows.map(w=>w.source)).size,4);
  assert.equal(new Set(windows.flatMap(w=>w.queued.map(x=>x.receipt))).size,4*roster.sides.player2.units);
  const proof={schema:'poland-opening-response-audit/v1',opening:choices.opening,roster:{binding:roster.binding,
    release:manifest.releaseId,manifest:roster.manifest,registry:roster.registry,sides:roster.sides,total:roster.total,exact:roster.exact,pending:roster.pending},
    wave4:{scope:admission.abilityScope,implemented:admission.implementedAtoms,required:admission.requiredBySourceReviewedRecords,
      retainedRecords:admission.builderSelectedRecords,sourceRecords:admission.sourceRecords,heldRecords:admission.remainingHeldRecordKeys,
      heldDefinitions:admission.remainingHeldDefinitions},windows,
    sameFormation:{unit:controlledUnit,...controlledFormation,lines:controlledLines},trainingTruth:false};
  await atomicWrite(path.join(match,'opening-response-audit.public.json'),JSON.stringify(proof,null,2)+'\n');
  console.log(windows.map(w=>({point:w.raynorPoint,support:w.usesSupport,queued:w.queued.length,known:w.knownActions})));
}finally{queue.close();}
