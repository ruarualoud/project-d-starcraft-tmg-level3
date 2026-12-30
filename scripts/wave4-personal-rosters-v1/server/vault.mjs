import { DatabaseSync } from 'node:sqlite'
import { randomBytes, randomUUID, createHash, timingSafeEqual } from 'node:crypto'

export const prefix = '/starcraft-tmg-level3/product/v1'
export const digest = s => createHash('sha256').update(s).digest('hex')
const secret = () => randomBytes(32).toString('base64url')
const ttl = 30 * 86400000
const SID = '__Host-pdaccount'
const cookie = (sid, seconds=ttl/1000) =>
  SID+'='+sid+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+seconds
export function requireValue(ok, reason='INVALID_REQUEST', status=422) {
  if(!ok) throw Object.assign(new Error(reason), {reason,status})
}
export function failure(e) {
  return {status:e.status||500,body:{ok:false,reason:e.reason||'STORAGE_UNAVAILABLE'}}
}
const nameOf = raw => {
  const name = typeof raw==='string' ? raw.normalize('NFKC').trim() : ''
  requireValue(/^[\p{L}\p{N}_-]{2,32}$/u.test(name),'INVALID_USERNAME')
  return name
}
const canonical = a => JSON.stringify([a.officialDatasetHash,a.mineralsLimit,a.faction,
  a.factionCardId,a.tacticalCardIds,a.missionId,a.deploymentId,
  a.roster.map(u=>[u.unitId,u.size,u.activeUpgrades.map(i=>u.availableUpgrades[i]?.name)])])
export const hasSecret=value=>/\b(?:PD-[A-Za-z0-9_-]{43}|(?:j?sk)-[a-zA-Z0-9_-]{12,}|Bearer\s+[\w.=-]{8,})/iu.test(JSON.stringify(value))
function clean(a) {
  requireValue(a && typeof a.name==='string' && a.name.length<=160 &&
    ['Terran','Zerg','Protoss'].includes(a.faction) &&
    Number.isSafeInteger(a.mineralsLimit) && a.mineralsLimit>0 && Number.isFinite(a.gasLimit) &&
    [a.factionCardId,a.officialDatasetHash,a.missionId,a.deploymentId].every(k=>k==null||typeof k==='string') &&
    Array.isArray(a.tacticalCardIds) && a.tacticalCardIds.length<=64 && a.tacticalCardIds.every(x=>typeof x==='string') &&
    Array.isArray(a.roster) && a.roster.length<=256 &&
    a.roster.every(u=>u && typeof u.unitId==='string' && (u.name==null||typeof u.name==='string') && ['small','large'].includes(u.size) &&
      Array.isArray(u.activeUpgrades) && Array.isArray(u.availableUpgrades) &&
      u.activeUpgrades.every(i=>Number.isInteger(i) && typeof u.availableUpgrades[i]?.name==='string')),
    'ARMY_DRAFT_INVALID')
  const obj = {}
  for(const k of ['name','officialDatasetHash','faction','mineralsLimit','gasLimit','factionCardId',
    'tacticalCardIds','roster','missionId','deploymentId']) obj[k]=a[k]
  const str = JSON.stringify(obj)
  requireValue(!hasSecret(obj)&&Buffer.byteLength(str)<=512*1024 && !/"(?:apiKey|authorization|identityKey|seatToken|cookie|credential|secret|password|recoveryToken)"\s*:/i.test(str),'ARMY_DRAFT_INVALID')
  return obj
}
export function openVault(filename, now=Date.now) {
  const db=new DatabaseSync(filename)
  db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;')
  db.exec([
    'CREATE TABLE IF NOT EXISTS users(uid TEXT PRIMARY KEY, name TEXT, login TEXT UNIQUE, proof TEXT, created INTEGER)',
    'CREATE TABLE IF NOT EXISTS claims(ticket TEXT PRIMARY KEY, uid TEXT REFERENCES users, created INTEGER)',
    'CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, uid TEXT REFERENCES users, expiry INTEGER)',
    'CREATE TABLE IF NOT EXISTS armies(uid TEXT REFERENCES users, id TEXT, rev INTEGER, stamp INTEGER, deleted INTEGER DEFAULT 0, PRIMARY KEY(uid,id))',
    'CREATE TABLE IF NOT EXISTS versions(uid TEXT,id TEXT,rev INTEGER,content TEXT,hash TEXT,stamp INTEGER,PRIMARY KEY(uid,id,rev), FOREIGN KEY(uid,id) REFERENCES armies)',
    'CREATE TABLE IF NOT EXISTS defaults(uid TEXT, config TEXT, id TEXT, PRIMARY KEY(uid,config), FOREIGN KEY(uid,id) REFERENCES armies)',
    'CREATE TABLE IF NOT EXISTS shares(token TEXT PRIMARY KEY,uid TEXT,id TEXT,rev INTEGER,expiry INTEGER, FOREIGN KEY(uid,id,rev) REFERENCES versions)',
    'CREATE TABLE IF NOT EXISTS imports(uid TEXT, hash TEXT, id TEXT,PRIMARY KEY(uid,hash))',
    'CREATE TABLE IF NOT EXISTS commands(uid TEXT, nonce TEXT, hash TEXT, result TEXT, PRIMARY KEY(uid,nonce))'
  ].join(';'))
  const one=(s,...p)=>db.prepare(s).get(...p), all=(s,...p)=>db.prepare(s).all(...p)
  const run=(s,...p)=>db.prepare(s).run(...p)
  const readSession=header=>{
    const key=String(header||'').match(/(?:^|;\s*)__Host-pdaccount=([\w-]{43})(?:;|$)/)?.[1]
    return key && one('SELECT u.uid,u.name,s.token FROM sessions s JOIN users u USING(uid) WHERE token=? AND expiry>?',digest(key),now())
  }
  const projection=row=>({...JSON.parse(row.content),id:row.id,revision:row.rev,createdAt:row.created??row.stamp,updatedAt:row.stamp})
  const current='SELECT v.*,a.stamp AS created FROM armies a JOIN versions v USING(uid,id,rev) WHERE a.deleted=0 AND a.uid=?'
  function handle(path,b,session,claimTicket) {
    const uid=session?.uid, t=now()
    const done=(body={},headers={})=>({status:200,body:{ok:true,...body},headers})
    if(path==='session')return done({user:uid?{id:uid,name:session.name}:null})
    if(path==='claim'||path==='login'||path==='rotate'){
      const name=path==='rotate'?nameOf(session?.name):nameOf(b.username)
      const login=name.toLowerCase()
      let id,identityKey
      if(path==='claim'){
        requireValue(!session,'LOGOUT_REQUIRED',409)
        requireValue(claimTicket,'INVITATION_REQUIRED',403)
        requireValue(!one('SELECT 1 FROM claims WHERE ticket=?',claimTicket),'INVITE_CLAIMED',409)
        requireValue(!one('SELECT 1 FROM users WHERE login=?',login),'NAME_TAKEN',409)
        id=randomUUID()
        identityKey='PD-'+secret()
        run('INSERT INTO users VALUES(?,?,?,?,?)',id,name,login,digest(identityKey),t)
        run('INSERT INTO claims VALUES(?,?,?)',claimTicket,id,t)
      }else{
        const u=one('SELECT uid,proof FROM users WHERE login=?',login)
        requireValue(timingSafeEqual(Buffer.from(digest(String(b.identityKey||''))),Buffer.from(u?.proof||'0'.repeat(64)))&&u,'LOGIN_FAILED',401)
        id=u.uid
        if(path==='rotate'){
          requireValue(uid===id,'LOGIN_FAILED',401)
          identityKey='PD-'+secret()
          run('UPDATE users SET proof=? WHERE uid=?',digest(identityKey),id)
          run('DELETE FROM sessions WHERE uid=?',id)
        }
      }
      if(session)run('DELETE FROM sessions WHERE token=?',session.token)
      run('DELETE FROM sessions WHERE expiry<=?',t)
      const key=secret()
      run('INSERT INTO sessions VALUES(?,?,?)',digest(key),id,t+ttl)
      return done({identityKey},{'set-cookie':cookie(key)})
    }
    if(path==='shared'){
      const row=one('SELECT v.* FROM shares s JOIN versions v USING(uid,id,rev) JOIN armies a USING(uid,id) WHERE s.token=? AND s.expiry>? AND a.deleted=0',digest(String(b.token||'')),t)
      requireValue(row,'SHARE_MISSING',404)
      return done({army:JSON.parse(row.content),readOnly:true})
    }
    requireValue(uid && b.owner===uid,'SESSION_CHANGED',401)
    if(path==='logout'){
      run('DELETE FROM sessions WHERE token=?',session.token)
      return done({},{'set-cookie':cookie('',0)})
    }
    if(path==='rename'){
      const name=nameOf(b.username), login=name.toLowerCase()
      requireValue(!one('SELECT 1 FROM users WHERE login=? AND uid<>?',login,uid),'NAME_TAKEN',409)
      run('UPDATE users SET name=?,login=? WHERE uid=?',name,login,uid)
      return done()
    }
    if(path==='list')return done({armies:all(current+' ORDER BY v.stamp DESC',uid).map(projection),
      defaults:all('SELECT config,id FROM defaults WHERE uid=?',uid)})
    if(path==='pair'){
      requireValue(Array.isArray(b.armies)&&b.armies.length===2&&typeof b.nonce==='string','PAIR_INVALID')
      const [a,c]=b.armies.map(clean)
      requireValue(a.mineralsLimit===2000 && c.mineralsLimit===2000 && a.officialDatasetHash===c.officialDatasetHash &&
        a.faction===c.faction && canonical(a)!==canonical(c) && b.armies[0].id!==b.armies[1].id,'PAIR_INVALID')
      // One SQLite transaction. Failure of either write rolls back both.
      return done({saved:b.armies.map((army,i)=>handle('save',{owner:uid,army,id:army.id,revision:0,nonce:b.nonce+'-'+i},session).body.id)})
    }
    requireValue(typeof b.id==='string' && /^[A-Za-z0-9_-]{1,100}$/.test(b.id),'INVALID_ID')
    let id=b.id
    const row=one(current+' AND a.id=?',uid,id)
    if(path==='history')return done({history:row?all('SELECT * FROM versions WHERE uid=? AND id=? ORDER BY rev DESC LIMIT 30',uid,id).map(projection):[]})
    if(path==='share'||path==='revoke'){
      requireValue(row,'NOT_FOUND',404)
      if(path==='share')requireValue(b.revision===row.rev,'REVISION_CONFLICT',409)
      run('DELETE FROM shares WHERE uid=? AND id=?',uid,id)
      if(path==='revoke')return done()
      const token=secret(),expiry=t+7*86400000
      run('INSERT INTO shares VALUES(?,?,?,?,?)',digest(token),uid,id,row.rev,expiry)
      return done({token,expiry})
    }
    requireValue(['save','import','delete','default'].includes(path),'UNKNOWN_ACTION',404)
    requireValue(typeof b.nonce==='string' && /^[\w-]{12,80}$/.test(b.nonce),'NONCE_REQUIRED')
    const hash=digest(path+JSON.stringify(b))
    const old=one('SELECT * FROM commands WHERE uid=? AND nonce=?',uid,b.nonce)
    if(old){
      requireValue(old.hash===hash,'REQUEST_CHANGED',409)
      return done(JSON.parse(old.result))
    }
    const finish=result=>{
      run('INSERT INTO commands VALUES(?,?,?,?)',uid,b.nonce,hash,JSON.stringify(result))
      return done(result)
    }
    if(path!=='import'){
      requireValue(b.revision===(row?.rev??0),'REVISION_CONFLICT',409)
      if(!row)requireValue(path==='save'&&!one('SELECT 1 FROM armies WHERE uid=? AND id=?',uid,id),'REVISION_CONFLICT',409)
    }
    if(path==='delete'){
      run('UPDATE armies SET deleted=1 WHERE uid=? AND id=?',uid,id)
      run('DELETE FROM defaults WHERE uid=? AND id=?',uid,id)
      run('DELETE FROM shares WHERE uid=? AND id=?',uid,id)
      return finish({id})
    }
    if(path==='default'){
      const a=projection(row)
      requireValue(a.officialDatasetHash && a.factionCardId,'RECHECK_REQUIRED')
      const config=JSON.stringify([a.officialDatasetHash,a.mineralsLimit,a.factionCardId])
      run('INSERT OR REPLACE INTO defaults VALUES(?,?,?)',uid,config,id)
      return finish({id})
    }
    const a=clean(b.army), h=digest(canonical(a))
    if(path==='import'){
      const previous=one(current+' AND v.hash=?',uid,h) || one('SELECT i.id FROM imports i JOIN armies a USING(uid,id) WHERE i.uid=? AND hash=? AND a.deleted=0',uid,h)
      if(previous)return finish({id:previous.id,duplicate:true})
      id=randomUUID()
      run('INSERT OR REPLACE INTO imports VALUES(?,?,?)',uid,h,id)
    }
    const rev=path==='import'?1:(row?.rev??0)+1
    if(rev===1){
      requireValue(one('SELECT COUNT(*) AS n FROM armies WHERE uid=? AND deleted=0',uid).n<256,'LIBRARY_FULL',409)
      run('INSERT INTO armies(uid,id,rev,stamp) VALUES(?,?,?,?)',uid,id,rev,t)
    }else{
      run('UPDATE armies SET rev=? WHERE uid=? AND id=?',rev,uid,id)
      run('DELETE FROM defaults WHERE uid=? AND id=? AND config!=?',uid,id,JSON.stringify([a.officialDatasetHash,a.mineralsLimit,a.factionCardId]))
    }
    run('INSERT INTO versions VALUES(?,?,?,?,?,?)',uid,id,rev,JSON.stringify(a),h,t)
    return finish({id,rev})
  }
  return {readSession,close:()=>db.close(),execute(path,b,header,ticket){
    db.exec('BEGIN IMMEDIATE')
    try{
      const result=handle(path,b,readSession(header),ticket)
      db.exec('COMMIT')
      return result
    }catch(e){db.exec('ROLLBACK');return failure(e)}
  }}
}
