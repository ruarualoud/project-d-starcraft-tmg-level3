import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';

// A tree edge is committed before its queue cursor is published. Only
// advance from the exact cursor which was used to select that edge.
export function publishLineProgress(filename,request,child,report){
  for(let attempt=0;attempt<2;attempt++){
    const db=new DatabaseSync(filename);
    try{
      db.exec('PRAGMA busy_timeout=12000');
      if(attempt){
        const checks=db.prepare('PRAGMA integrity_check').all();
        assert.deepEqual(checks.map(row=>row.integrity_check),['ok'],'Queue failed SQLite integrity checks');
      }
      db.exec('BEGIN IMMEDIATE');
      const result=db.prepare(`UPDATE line_request SET head=?,depth=?,round=?,winner=?,status=?,error=NULL,updated=?
        WHERE job=? AND start=? AND head IS ? AND EXISTS
          (SELECT 1 FROM job j WHERE j.id=line_request.job AND j.status<>'repairing')`).run(child.id,child.depth,child.round,child.winner,
        child.terminal?'terminal':'running',Date.now(),request.job,request.start,request.head);
      if(result.changes){
        db.prepare(`UPDATE job SET report=?,status=CASE WHEN status='needs_coverage' THEN 'queued' ELSE status END
          WHERE id=? AND coalesce(json_extract(report,'$.edges'),0)<=?`).run(JSON.stringify(report),request.job,report.edges);
      }
      db.exec('COMMIT');
      return result.changes===1;
    }catch(error){
      if(db.isTransaction)db.exec('ROLLBACK');
      if((error.errcode&255)!==11||attempt)throw error;
    }finally{db.close();}
  }
}
