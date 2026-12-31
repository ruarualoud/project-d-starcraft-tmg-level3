// This predicate is embedded in both seat clients at build time. Inspect
// the complete legal menu, never the rendered (card- or actor-filtered) rows.
function onlyReactionPass(menu,roomId,revision,seat){
 if(!roomId?.startsWith('product-wave4-pvp-')||!['player1','player2'].includes(seat)||
   menu?.roomId!==roomId||menu.sideKey!==seat||!Number.isSafeInteger(revision)||menu.stateRevision!==revision||
   menu.terminal||menu.unsupportedCount||menu.legalSpaceComplete===false||
   !Array.isArray(menu.finiteActions)||menu.finiteActions.length!==0||
   !Array.isArray(menu.parameterDomains)||menu.parameterDomains.length!==1)return
 const d=menu.parameterDomains[0]
 if(d?.actionType!=='pass_reaction_family_window'||d.sideKey!==seat||d.disabled||d.isEnabled===false||
    !d.domainId||!d.windowHash||d.constraints?.voluntaryPass!==true||
    !Array.isArray(d.parameterSchema?.required)||d.parameterSchema.required.length)return
 return d.domainId
}
module.exports=onlyReactionPass
