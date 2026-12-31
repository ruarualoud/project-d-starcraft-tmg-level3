import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'

// Give a new build the whole worker. Restore at most one more existing table
// afterwards, so two polling players cannot evict each other on every read.
// Same-table requests (especially pause) bypass the cold admission queue.
export function admission(rooms) {
  const waiting=[]
  function drain(){
    if(!waiting.length)return
    const idle=[...rooms].sort((a,b)=>a[1].lastUsed-b[1].lastUsed)
    if(idle.some(([,entry])=>entry.active))return
    const {roomId,run,resolve,reject,create}=waiting.shift()
    try{
      const retain=create?0:1
      if(!rooms.has(roomId))for(const [id,entry] of idle.slice(0,Math.max(0,idle.length-retain))){
        rooms.delete(id)
        entry.native.close(true)
      }
      resolve(run())
    }catch(error){reject(error);queueMicrotask(drain)}
  }
  function admit(roomId,run,create=false){
    if(rooms.has(roomId))return run()
    return new Promise((resolve,reject)=>{
      waiting.push({roomId,run,resolve,reject,create})
      drain()
    })
  }
  return {admit,drain}
}

export function stageAutoplay(root){
  function change(file,edits){
    const target=path.join(root,file)
    let src=fs.readFileSync(target,'utf8')
    for(const [key,value] of edits){
      if(key instanceof RegExp)assert.equal(src.match(key)?.length,1)
      else assert.equal(src.split(key).length,2,file+' / '+key)
      src=src.replace(key,()=>value)
    }
    fs.writeFileSync(target,src)
  }
  change('scripts/serve-wave4-pvp-engineering-v1.mjs',[
    ['const recentIdleRoomLimit=2;','const tableSlots=('+admission.toString()+')(rooms);'],
    [/function evictIdleRooms\(\)\{[\s\S]*?\n\}\n(?=function reportTable)/g,''],
    ['  const owner=rooms.get(roomId);',String.raw`
  if(!newRecord&&!rooms.has(roomId))await fs.access(path.join(roomDirectory(roomId),'lineup-source.json'));
  return tableSlots.admit(roomId,()=>useTable(roomId,use,newRecord),!!newRecord);
}
async function useTable(roomId,use,newRecord){
  const owner=rooms.get(roomId);`],
    ['entry.lastUsed=Date.now();evictIdleRooms();','entry.lastUsed=Date.now();tableSlots.drain();'],
    ["process.on('SIGTERM',()=>void stop());\nprocess.on('SIGINT',()=>void stop());",
      "let stoppingTableHost;\nfunction stopOnce(){stoppingTableHost??=stop()}\nprocess.on('SIGTERM',stopOnce);\nprocess.on('SIGINT',stopOnce);"]
  ])
  // AI handoff is already tied to the requesting principal, base, grant and
  // receipt. Allow a full Standard menu, with independent raw and wire caps.
  change('scripts/support/after-commit.mjs',[
    ['original,result,includeRole) {','original,result,includeRole,menuLimit=65536) {'],
    ['Buffer.byteLength(JSON.stringify(legal))<=65536){','Buffer.byteLength(JSON.stringify(legal))<=menuLimit){']
  ])
  change('scripts/support/pd-rooms.mjs',[
    ['ownerSeat:seat,enabled:true,liveEnabled:true,usedFor:ai?', 'ownerSeat:seat,enabled:true,liveEnabled:true,...(ai&&jobId&&meter&&seat==="player1"?{autoTurns:true}:{}),usedFor:ai?'],
    ['original,packet,true)','original,packet,true,1572864)'],
    ['bytes.length>196608','bytes.length>2097152'],
    ['packed.length<=36864','packed.length<=294912']
  ])
  change('packages/room-runtime/in-memory-room-v1.mjs',[
    ['  const cut=timeline.entries.filter(x=>x.revision===n)',`  // Some public actions carry only a definition and a typed plan.
  // Project the printed skill and applied geometry only, never the plan.
  const effect=b.unitLifecyclePlan||b.battlefieldAssetPlan||b.relocationPlan||
    b.characteristicStatusPlan||b.reactionPlan||b.protossUniquePlan||b.terranUniquePlan||b.zergUniquePlan
  const identifier=b.definitionId||effect?.definitionId
  const parameters=effect?.canonicalParameters
  let ability
  if(identifier&&effect&&(!effect.definitionId||identifier===effect.definitionId)){
   for(const source of [state.officialUnitLifecycleFamilySourceBundle,state.officialBattlefieldAssetFamilySourceBundle,
     state.officialRelocationFamilySourceBundle,state.officialCharacteristicStatusFamilySourceBundle,state.officialReactionFamilySourceBundle,
     state.officialProtossUniqueFamilySourceBundle,state.officialTerranUniqueFamilySourceBundle,state.officialZergUniqueFamilySourceBundle]){
    const route=source?.routes?.find?.(row=>row.definitionId===identifier&&
      (!effect.sourceRouteHash||!row.routeHash||effect.sourceRouteHash===row.routeHash)&&
      (!effect.sourceFeatureHash||!row.sourceFeatureHash||row.sourceFeatureHash===effect.sourceFeatureHash))
    if(route?.abilityName){ability=route.abilityName;break}
   }
  }
  const applied=parameters?.coordinate
  const point=applied&&Number.isSafeInteger(applied.xMilliInches)&&Number.isSafeInteger(applied.yMilliInches)
    ?[{xMilliInches:applied.xMilliInches,yMilliInches:applied.yMilliInches}]:[]
  const cut=timeline.entries.filter(x=>x.revision===n)`],
    ['b.primaryTargetUnitId||named?.targetId','b.primaryTargetUnitId||parameters?.targetUnitId||parameters?.targetPieceId||named?.targetId'],
    ['a.abilityName||b.abilityName||cut.find','a.abilityName||b.abilityName||ability||events.find(x=>x.abilityName&&x.pieceId===b.pieceId)?.abilityName||cut.find'],
    ['to:points(p.finalModelPositions||b.relocationPlan?.canonicalParameters?.placements),','to:points(p.finalModelPositions||parameters?.placements||point),'],
    ['   gun:safe(b.weaponName||named?.weapon),',`   leader:safe(p.leadingModelId||p.canonicalPath?.leadingModelId||b.relocationPlan?.canonicalParameters?.leadingModelId||b.leadingModelId),
   gun:safe(b.weaponName||named?.weapon),`]
  ])
}
