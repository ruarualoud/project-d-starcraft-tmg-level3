import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import onlyReactionPass from './reaction-pass.cjs'

export function stageConditions(root){
 const panel=path.join(root,'packages/client-domain/battle-workbench-v1.mjs')
 const code=fs.readFileSync(panel,'utf8')
 const sites=/statuses: (index === 0 \? )?stringRows\((piece|model)\.statuses\)/g
 assert.equal(code.match(sites)?.length,3)
 // Keep the names for both plain string statuses and structured effects.
 // Never project the source object or its private references into the panel.
 const helper=`function statusRows(value, state, id) {
  const names = Array.isArray(value) ? value.map(row => object(row)
    ? text(row.statusName) || text(row.name) || text(row.status) || text(row.effect)
    : text(row)).filter(Boolean) : [];
  // The viewer projection strips statusName. Consult the same visible
  // status markers as the board, scoped to this unit, never the private state.
  if (id) for (const marker of rows(state.board?.effectMarkers)) {
    if (marker.schema !== "starcraft_tmg_official_characteristic_status_marker_v1" ||
        marker.targetPieceId !== id || marker.isRemoved || marker.expired ||
        marker.active === false || !text(marker.label)) continue;
    names.push(text(marker.label));
  }
  return [...new Set(names)];
}

`
 assert.equal(code.split('function tokenRows(value)').length,2)
 fs.writeFileSync(panel,code.replace('function tokenRows(value)',helper+'function tokenRows(value)')
   .replace(sites,s=>s==='statuses: stringRows(piece.statuses)'
     ?'statuses: statusRows(piece.statuses, state, id)':s.replace('stringRows','statusRows')))
 const bot=path.join(root,'scripts/support/pd-rooms.mjs')
 const host=fs.readFileSync(bot,'utf8')
 const decide='decisionPort:{async decide(request){'
 assert.equal(host.split(decide).length,2)
 fs.writeFileSync(bot,onlyReactionPass.toString()+'\n'+host.replace(decide,()=>decide+`
    const skip=onlyReactionPass(request.legalSpace,roomId,initial.stateRevision,'player2')
    if(skip&&request.legalSpace.stateHash===initial.envelope.stateHash){
      return detail={ok:true,proposal:{kind:'parameterized',domainId:skip,parameters:{}},
        actionType:'pass_reaction_family_window',selectedReason:'无可用反应，自动跳过',
        scoreOrPositionValue:'只有放弃反应可选',risk:'以裁判校验为准',
        providerTrace:{agentVersion:'forced-reaction-pass-v1',providerCalls:0,paidProviderUsed:false}}
    }`))
}
