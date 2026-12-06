import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
import {directory,writeJson} from './poland-budget-root.mjs';
import {folder,solverVersion} from './poland-long-jobs.mjs';
import {handoffFile,openingHandoff,compareOpeningHandoffs} from './poland-opening-handoff-evidence.mjs';
import {gridReceipt} from './poland-opening-grid-store.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const args=process.argv.slice(2),follow=args.includes('--follow'),ids=args.filter(x=>x!=='--follow');
assert(ids.length===2&&ids[0]!==ids[1]&&ids.every(x=>/^[a-f0-9]{64}$/.test(x)));
const tag=hash(ids),output=new URL('equipped-match/opening-handoff-pair-'+tag.slice(0,12)+'.public.json',directory);
let last;
for(;;){
  const input=ids.map(id=>fs.existsSync(handoffFile(id))?JSON.parse(fs.readFileSync(handoffFile(id))):null);
  if(input.some(p=>!p)){if(!follow)throw Error('A requested handoff is not ready');await wait(3500);continue;}
  const marks=input.map(p=>{
    const db=new DatabaseSync(path.join(folder,p.job+'.sqlite'),{readOnly:true});
    try{
      db.exec('PRAGMA busy_timeout=2500');
      return db.prepare('SELECT count(*) AS count FROM edge WHERE parent=?').get(p.finish).count;
    }finally{db.close();}
  });
  const stamp=marks.join('/')+'/'+input.map(p=>p.finish).join('/');
  if(stamp===last){await wait(4000);continue;}
  const result=compareOpeningHandoffs(...ids);assert(result);
  const scopes=input.map(p=>openingHandoff(p.job));
  function formation(receipt){
    const p=receipt.proposal.parameters,lead=p.path.at(-1);
    const relative=m=>({...m,xMilliInches:m.xMilliInches-lead.xMilliInches,yMilliInches:m.yMilliInches-lead.yMilliInches});
    return {...p,path:p.path.map(relative),placements:p.placements.map(relative)};
  }
  const [ra,rb]=input.map(p=>gridReceipt(p.sourceReceipt));
  assert.equal(ra.matchBindingHash,rb.matchBindingHash);assert.equal(ra.previousJournalHash,rb.previousJournalHash);
  assert.equal(ra.preStateHash,rb.preStateHash);
  const sameFormation=ra.proposal.domainId===rb.proposal.domainId&&hash(formation(ra))===hash(formation(rb));
  const coverage=scopes.map((p,i)=>{
    const seen=new Set(p.replies.filter(row=>row.kind==='deploy').map(row=>row.unit));
    assert([...seen].every(unit=>p.offered.includes(unit)));
    return {job:ids[i],offered:p.offered.length,withPlacements:seen.size,remaining:p.offered.filter(x=>!seen.has(x)),sourceReceipt:p.sourceReceipt,path:p.path};
  });
  const exactOpponentValue=scopes.every(p=>Object.values(p.before).every(([lo,hi])=>lo===hi));
  const packet={version:solverVersion(),...result,sameFormation,coverage,exactOpponentValue,modelCalls:0};
  writeJson(output,packet);last=stamp;
  console.log('Comparable replies',result.common.length,coverage.map(c=>c.withPlacements+'/'+c.offered).join(' and '),output.pathname);
  const pairedUnits=new Set(result.common.map(c=>c.unit));
  if(!follow||scopes.every(p=>p.offered.every(unit=>pairedUnits.has(unit))))break;
  await wait(4000);
}
