import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {jobFolder} from './poland-budget.mjs';

function status(id){
  const folder=jobFolder(id),db=new DatabaseSync(path.join(folder,'job.sqlite'),{readOnly:true});
  try{
    db.exec('PRAGMA busy_timeout=15000; BEGIN');
    const binding=JSON.parse(db.prepare('SELECT binding FROM meta').get().binding);
    const edges=db.prepare('SELECT COUNT(*) count FROM edge').get().count;
    const lanes=db.prepare('SELECT id,depth,status FROM lane ORDER BY id').all();
    db.exec('COMMIT');
    const checkpoints=fs.readdirSync(folder).filter(f=>/^run-\d+\.json$/.test(f))
      .map(f=>JSON.parse(fs.readFileSync(path.join(folder,f)))).sort((a,b)=>b.edgeLimit-a.edgeLimit);
    const file=path.join(folder,'report.public.json'),report=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):null;
    return {id,rootRevision:binding.request.rootRevision,edges,lanes,lastFinishedBudget:checkpoints[0]??null,
      published:report?{portfolioEdges:report.coverage.portfolioReceipts,probes:report.coverage.challengeReceipts,
        outrightWin:report.after[binding.request.goal].interval}:null};
  }finally{db.close();}
}
const ids=process.argv.slice(2);
if(!ids.length)throw Error('Pass at least one existing job ID');
console.log(JSON.stringify(ids.map(status),null,2));
