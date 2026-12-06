import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {openGrid,gridReceipt} from './poland-opening-grid-store.mjs';
import {openQueue,folder,solverVersion} from './poland-long-jobs.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
const port=Number(process.argv[2]);assert(Number.isInteger(port)&&port>0&&port<65536);
const origin='http://127.0.0.1:'+port;
async function post(method,body){
  const response=await fetch(origin+'/desk-api/'+method,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(240000)});
  return {status:response.status,data:await response.json()};
}
const grid=openGrid(),q=openQueue();
try{
  const rows=grid.prepare(`SELECT p.job,p.journal,l.unit FROM probe p JOIN lane l ON l.id=p.lane
    WHERE l.version=? AND p.journal IS NOT NULL ORDER BY p.rowid DESC`).all(solverVersion());
  assert(rows.length>=2);
  const mainTree=id=>fs.existsSync(path.join(folder,id+'.sqlite'));
  const entry=rows.find(r=>!mainTree(r.job))??rows[0];
  const hadTree=mainTree(entry.job),other=rows.find(r=>r.job!==entry.job);
  const source=gridReceipt(entry.journal);assert.equal(source.action.pieceId,entry.unit);
  assert.equal((await post('branch',{job:other.job,receipt:entry.journal})).status,404);
  const opened=await post('branch',{job:entry.job,receipt:entry.journal});assert.equal(opened.status,200,JSON.stringify(opened.data));
  const scene=opened.data.scene;assert(/^b[a-f0-9]{12}$/.test(scene));
  const response=await fetch(origin+'/equipped-receipts/branches/'+scene+'.json');assert.equal(response.status,200);
  const branch=await response.json();assert(branch.sourceGrid);assert.equal(branch.journal,entry.journal);
  assert.equal(branch.rootJournal,source.previousJournalHash);assert.equal(branch.rootState,source.preStateHash);
  assert.equal(branch.state,source.postStateHash);assert.equal(branch.bounds.sourceGrid,true);
  for(;;){const p=await post('prepare',{scene});if(p.status===200&&p.data.ready)break;
    assert(p.status===202&&p.data.preparing,JSON.stringify(p));await delay(2500);}
  const state=await post('state',{scene});assert.equal(state.status,200);
  const table=state.data;assert.equal(table.revision,0);assert.equal(table.stateHash,source.postStateHash);
  assert.equal(table.branch.journal,entry.journal);assert.equal(table.branch.job,entry.job);assert.equal(table.origin,null);
  const stored=q.prepare('SELECT action,pre,root FROM job WHERE id=?').get(entry.job);
  assert.equal(stored.root,branch.sourceGrid.studyRoot);assert.equal(stored.action,source.proposalHash);
  const nativeRoom='poland-r1-equipped-e0-'+scene.slice(1);
  const native=await fetch(origin+'/starcraft-tmg-level3/product/v1/rooms/'+nativeRoom+'/revision');
  assert.equal(native.status,200);assert.equal((await native.json()).stateHash,source.postStateHash);
  const report={schema:'poland-opening-source-fork/v1',scene,unit:entry.unit,job:entry.job,sourceReceipt:entry.journal,
    sourceState:source.preStateHash,postState:source.postStateHash,room:nativeRoom,seat:table.seat,revision:table.revision,
    hadStudyTreeBeforeOpening:hadTree,rejectedWrongJob:true,terminalValueProved:false,trainingTruth:false};
  writeJson(new URL('equipped-match/opening-grid-fork.public.json',directory),report);console.log(JSON.stringify(report));
}finally{grid.close();q.close();}
