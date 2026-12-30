import {readFileSync,writeFileSync,readdirSync,statSync,symlinkSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {createLedger} from './server/meter.mjs'
import assert from 'node:assert/strict'

// Local test utility only, for a synthetic duel started here. Never installed by
// stage-server. No HTTP recovery route and no change to the model transport.
export function resumeFixture(root,ref,provider){
  assert(/^personal-server-\w{6}\/build\/wave4-web\/duel-\w{6}$/.test(ref))
  const dir=resolve(root,'..',ref)
  const read=f=>JSON.parse(readFileSync(join(dir,f+'.json')))
  const start=read('start')
  assert(start.paid&&start.provider===provider&&start.seedId==='standard-d6-2')
  const at=statSync(dir).birthtimeMs
  const parent=resolve(dir,'..')
  const vaults=readdirSync(parent).filter(v=>/^local-fixture-\w{6}$/.test(v)).map(v=>join(parent,v))
    .filter(p=>{const dt=at-statSync(p).birthtimeMs;return dt>=0&&dt<1000})
  assert.equal(vaults.length,1)
  const file=join(dir,'preparation.sqlite')
  const db=new DatabaseSync(file,{readOnly:true})
  const [job]=db.prepare("SELECT id,room FROM jobs WHERE state='launched'").all()
  db.close()
  assert.equal(job.id,start.id)
  const record=read('rooms/'+job.room+'/lineup-source')
  assert.equal(record.aiJob,job.id)
  assert.equal(record.aiProvider,provider)
  const moves=readdirSync(dir).filter(f=>/^move-\d+\.json$/.test(f)).map(f=>read(f.slice(0,-5))).sort((a,b)=>a.revision-b.revision)
  assert(moves.length)
  const data=join(root,'build/wave4-web/resume-'+randomUUID())
  symlinkSync(dir,data,'dir')
  const code=readFileSync(join(root,'scripts/serve-wave4-pvp-engineering-v1.mjs'),'utf8')
  const entry='scripts/test-round-'+randomUUID()+'.mjs'
  writeFileSync(join(root,entry),code+`
if(process.send){
  const roomId=${JSON.stringify(job.room)}
  assert.equal(directory,${JSON.stringify(data)})
  await withRoom(roomId,async({native,seats})=>{
    const head=await native.store.loadOwnedRoom(roomId)
    const issued=await native.room.issueSeatRecovery({roomId,seatToken:seats.player1.seatToken})
    assert(issued.ok)
    process.send({kind:'resume',last:head.envelope.state.log.at(-1)?.action?.actionType,recovery:issued.recovery.recoveryToken})
  })
}
`,{flag:'wx',mode:0o600})
  return {entry,data,vault:vaults[0],moves,room:job.room,record,job,usage(){
    const ledger=createLedger(file)
    try{return ledger.meter(job.id).summary()}finally{ledger.close()}
  }}
}
