import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {searchReceipt} from './poland-search-receipt.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {folder} from './poland-long-jobs.mjs';
import {fileURLToPath} from 'node:url';
import {atomicWrite} from '../lib/development-context.mjs';
import {directory} from './poland-budget-root.mjs';
import {releaseId,releaseVersion} from './poland-release-profile.mjs';

assert.equal(releaseVersion,'v2');
const origin='http://127.0.0.1:18947';
const local=name=>JSON.parse(fs.readFileSync(new URL(name,directory)));
async function get(path){
  const response=await fetch(new URL(path,origin));
  assert.equal(response.status,200,path+' returned '+response.status);
  return response.json();
}
function scene(name){
  assert.match(name,/^b[a-f0-9]{12}$/);
  return get('/equipped-receipts/branches/'+name+'.json');
}
function winBounds(move){
  assert.equal(move.interval?.length,2);assert.equal(move.protossInterval?.length,2);
  return {player1:move.interval,player2:move.protossInterval};
}
function verifySquadReplies(job,opponent,squads){
  const parent=opponent.journal,proof=local('deployment-to-outcome/units-'+job+'-'+parent+'.public.json');
  assert.equal(proof.job,job);assert.equal(proof.parent,parent);assert.equal(proof.source,opponent.state);
  assert.equal(proof.side,'player2');assert.equal(proof.offered,squads.length);
  assert.deepEqual(proof.units.map(u=>u.unit).sort(),squads);
  const q=new DatabaseSync(path.join(folder,'queue.sqlite'),{readOnly:true});
  try{
    const continuation=q.prepare('SELECT 1 FROM line_request WHERE job=? AND start=?');
    return proof.units.map(u=>{
      const signed=searchReceipt(folder,job,u.receipt);assert(signed);
      const {journalHash,refereeSignature,audit,...core}=signed;assert(verifyPolandReceipt(core,refereeSignature));
      assert.equal(signed.previousJournalHash,parent);assert.equal(signed.preStateHash,opponent.state);
      assert.equal(signed.legalSpaceHash,opponent.bounds.activationMenu.legalSpace);
      assert.equal(signed.applyingSeatKey,'player2');assert.equal(signed.proposal.domainId,u.domain);
      assert.equal(signed.action.pieceId,u.unit);
      const shown=opponent.bounds.replies.find(r=>r.receipt===journalHash);
      assert.equal(shown?.kind,'deploy');assert.equal(shown.action,signed.proposalHash);assert.equal(shown.unit,u.unit);
      const parameters=signed.proposal.parameters,point=parameters.path.at(-1);
      assert.deepEqual(u.point,[point.xMilliInches/1000,point.yMilliInches/1000]);assert(continuation.get(job,journalHash));
      return {unit:u.unit,receipt:journalHash,domain:u.domain,entry:parameters.entrySegmentId,
        leader:parameters.leadingModelId,point:u.point,members:parameters.placements,value:winBounds(shown)};
    });
  }finally{q.close();}
}
const root=local('equipped-release/first-deployment.public.json');
const roster=await get('/equipped-receipts/roster.json');
assert.equal(roster.release,releaseId);assert.equal(roster.binding,root.binding);
assert.equal(roster.registry,root.registry);assert.equal(roster.exact,88);assert.equal(roster.pending,0);
const allSquads=process.argv.includes('--all-squads');
const args=process.argv.slice(2).filter(arg=>arg!=='--all-squads');
assert(args.length===0||(args.length===2&&args[0]==='--opening'&&['0','1'].includes(args[1])));
const selected=args.length?[Number(args[1])]:[0,1],openings=[];
for(const i of selected){
  const localRun=local('equipped-match/edge-lock-opening-'+i+'.public.json');
  assert(localRun.complete);assert.equal(localRun.source,root.root);
  const listed=roster.examples.find(e=>e.scene===localRun.scene);
  assert(listed);assert.deepEqual(listed.point,localRun.point);
  assert.deepEqual([...listed.edges].sort(),['left','right']);
  const afterRaynor=await scene(listed.scene);
  assert.equal(afterRaynor.journal,localRun.parent);assert.equal(afterRaynor.binding,localRun.binding);
  const menu=afterRaynor.bounds.activationMenu;
  assert.equal(menu.legalSpace,localRun.menuHash);assert.equal(menu.side,'player1');
  const lock=menu.domains.find(d=>d.ability==='ComSat Station');
  assert.equal(lock.effect,'deployment_edge_lock');assert.deepEqual([...lock.verifiedEdges].sort(),['left','right']);
  assert.deepEqual([...lock.edgeSides].sort(),['left','right']);
  assert.deepEqual(new Set(localRun.positions.map(row=>row.edge)),new Set(['left','right',null]));
  const comparisons=[];
  for(const row of localRun.positions){
    const reply=afterRaynor.bounds.replies.find(r=>r.receipt===(row.lockReceipt??row.finishReceipt));
    assert(reply);if(row.edge)assert.equal(reply.edgeSide,row.edge);
    const opponent=await scene(row.opponentScene);
    assert.equal(opponent.journal,row.finishReceipt);assert.equal(opponent.binding,localRun.binding);
    const responseMenu=opponent.bounds.activationMenu;assert.equal(responseMenu.side,'player2');
    assert.equal(responseMenu.legalSpace,row.opponentMenu);
    const squads=[...new Set(responseMenu.domains.filter(d=>d.kind==='deploy').map(d=>d.unit))].sort();
    assert.deepEqual(squads,row.squads);assert.equal(squads.length,10);
    const formation=opponent.bounds.replies.find(r=>r.receipt===row.formationReceipt);
    assert(formation);assert.equal(formation.kind,'deploy');assert.equal(formation.members,row.models.length);
    const placed=await scene(row.formationScene);assert.equal(placed.journal,row.formationReceipt);
    assert.equal(placed.binding,localRun.binding);assert.equal(placed.steps.at(-1).unit,formation.unit);
    assert.deepEqual(row.activeEnemyEdgeLocks,row.edge?[row.edge]:[]);
    comparisons.push({edge:row.edge,card:row.orbitalReadiness,choice:row.lockReceipt??row.finishReceipt,
      opponentScene:row.opponentScene,formationScene:row.formationScene,formation:formation.unit,
      normalEntrySides:row.entrySegments.map(s=>s.side),offeredSquads:squads.length,models:row.models,
      afterChoice:winBounds(reply),afterFormation:winBounds(formation),
      ...(allSquads?{squadReplies:verifySquadReplies(localRun.job,opponent,squads)}:{})});
  }
  assert(comparisons.every(r=>JSON.stringify(r.models)===JSON.stringify(comparisons[0].models)));
  openings.push({point:listed.point,scene:listed.scene,legalMenu:menu.legalSpace,rootValue:afterRaynor.bounds.opening,
    value:afterRaynor.bounds.before,comparisons});
}
if(openings.length===2)assert.notDeepEqual(openings[0].point,openings[1].point);
const output={release:releaseId,root:root.root,registry:root.registry,boundDefinitions:roster.exact,openings,modelCalls:0,trainingTruth:false};
const name=allSquads?'edge-lock-squad-replies.public.json':'edge-lock-table.public.json';
if(openings.length===2)await atomicWrite(fileURLToPath(new URL('equipped-match/'+name,directory)),JSON.stringify(output,null,2)+'\n');
console.log(JSON.stringify({openings:openings.length,comparisons:openings.reduce((a,p)=>a+p.comparisons.length,0),root:root.root}));
