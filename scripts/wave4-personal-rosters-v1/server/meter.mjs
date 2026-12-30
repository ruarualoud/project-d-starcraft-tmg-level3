import {DatabaseSync} from 'node:sqlite'
import {requireValue,hasSecret} from './vault.mjs'

export function createLedger(file) {
  const db=new DatabaseSync(file)
  db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;')
  db.exec('CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY, owner TEXT, version INTEGER, state TEXT, payload TEXT, changed INTEGER, room TEXT UNIQUE, ceiling INTEGER);'+
    'CREATE TABLE IF NOT EXISTS calls(request TEXT PRIMARY KEY,job TEXT,phase TEXT,reserved INTEGER,input INTEGER,output INTEGER,status TEXT,reply TEXT,stamp INTEGER);'+
    'CREATE INDEX IF NOT EXISTS calls_job ON calls(job)')
  const get=(s,...p)=>db.prepare(s).get(...p), run=(s,...p)=>db.prepare(s).run(...p)
  function read(id,owner) {
    const row=get('SELECT * FROM jobs WHERE id=? AND owner=?',id,owner)
    requireValue(row,'JOB_NOT_FOUND',404)
    return {...row,payload:JSON.parse(row.payload)}
  }
  function advance(job,state,payload=job.payload,room=job.room) {
    requireValue(run('UPDATE jobs SET state=?, payload=?, version=version+1,changed=?,room=? WHERE id=? AND owner=? AND version=?',
      state,JSON.stringify(payload),Date.now(),room,job.id,job.owner,job.version).changes,'JOB_CHANGED',409)
    return read(job.id,job.owner)
  }
  function meter(id) {
    const summary=()=> {
      const phases=db.prepare("SELECT phase,COUNT(*) AS calls,SUM(COALESCE(input,0)) AS input,SUM(COALESCE(output,0)) AS output,SUM(status!='settled') AS pending FROM calls WHERE job=? GROUP BY phase").all(id)
      const {ceiling,provider}=get("SELECT ceiling,COALESCE(json_extract(payload,'$.provider'),'deepseek') AS provider FROM jobs WHERE id=?",id)
      return {provider,phases,ceiling,total:phases.reduce((s,p)=>s+p.input+p.output,0),pending:phases.reduce((s,p)=>s+p.pending,0)}
    }
    async function submit(phase,request,send){
      const rid=request.requestId
      const payload=get("SELECT json_extract(payload,'$.provider') AS provider FROM jobs WHERE id=?",id)
      const envelope=payload?.provider==='luna'?(await import('./models.mjs')).forLuna(request):request
      const limit=Buffer.byteLength(JSON.stringify(envelope))+4096+envelope.maxOutputUnits
      db.exec('BEGIN IMMEDIATE')
      try{
        const job=get('SELECT state,ceiling FROM jobs WHERE id=?',id)
        requireValue(job && job.state!=='cancelled','JOB_CANCELLED',409)
        const spent=get('SELECT COALESCE(SUM(COALESCE(input+output,reserved)),0) AS n FROM calls WHERE job=?',id)
        requireValue(spent.n+limit<=job.ceiling,'TOKEN_LIMIT',409)
        requireValue(!get('SELECT 1 FROM calls WHERE request=?',rid),'ATTEMPT_ALREADY_SENT',409)
        run("INSERT INTO calls VALUES(?,?,?, ?,NULL,NULL,'pending',NULL,?)",rid,id,phase,limit,Date.now())
        db.exec('COMMIT')
      }catch(e){db.exec('ROLLBACK');throw e}
      // A transport exception can still be billable. Never synthesize zero usage or resend.
      const reply=await send()
      const r=reply.usageReceipt, u=r?.usage
      requireValue(r?.requestId===rid && r.status===200 && r.physicalAttempts===1 && r.automaticRetries===0 &&
        Number.isSafeInteger(u?.inputUnits)&&u.inputUnits>=0&&Number.isSafeInteger(u.outputUnits)&&u.outputUnits>=0 &&
        u.inputUnits+u.outputUnits===u.totalUnits,'USAGE_UNCONFIRMED',409)
      const sensitive=hasSecret(reply.output)
      run("UPDATE calls SET input=?,output=?,status='settled',reply=? WHERE request=?",
        u.inputUnits,u.outputUnits,sensitive||phase==='battle'||phase==='companion'?null:JSON.stringify(reply.output??null),rid)
      requireValue(!sensitive,'SENSITIVE_RESPONSE')
      return reply
    }
    return {summary,submit}
  }
  return {read,advance,meter,grantOwner(id){
    return get("SELECT owner FROM jobs WHERE id=? AND json_extract(payload,'$.accountKey')=1",id)?.owner
  },close:()=>db.close(),
    byRoom(room,owner){const row=get('SELECT id FROM jobs WHERE room=? AND owner=?',room,owner)
      requireValue(row,'JOB_NOT_FOUND',404);return meter(row.id).summary()},
    create(id,owner,stage,payload,ceiling){
      run('INSERT OR IGNORE INTO jobs VALUES(?,?,0,?,?,?,NULL,?)',id,owner,stage,JSON.stringify(payload),Date.now(),ceiling)
      return read(id,owner)
    },
    saved(id,request){return get('SELECT status,reply FROM calls WHERE job=? AND request=?',id,request)}
  }
}
