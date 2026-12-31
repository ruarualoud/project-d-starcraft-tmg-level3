const assert=require('node:assert/strict')
// Run only on normalized, hash-checked factories. Refuse ambiguous edit locations.
module.exports=function(name,source){
  function one(key,value){
    assert.equal(source.split(key).length,2,name+' '+key.slice(0,64))
    source=source.replace(key,()=>value)
  }
  const seat='globalThis.__pdSeatUI'
  require('./web-conditions.cjs').applyConditions(name,one)
  const context='room:Ui.roomId,seat:pn.seatKey,zh:n'
  if(name==='authoritative-battle-workspace'){
    const head='const Hs = async e => {'
    one(head,seat+'.useStart(Ee.legalSpace, Xi, Ui, pn.seatKey, Boolean(Yi && Vn && !na && !ra && !xa && !jt && !Qn && !ta && !Wn?.openReaction && !Et && Cn && Dn && "referee"!==di && De.visible && De.online && "ready"===Ee.phase), key=>Ks({type:"preview_finite",actionKey:key}));\n    '+head)
    // Wrap only the unit tab. Retain the original per-model, status and action controls.
    const panel='["unit", "threat", "status", "markers"].includes(di) ? (0, te.jsx)(F.BattleWorkbenchReadPanel, {'
    one(panel,panel.split('? (0,')[0]+'? (0,te.jsx)('+seat+'.UnitPanel,{'+context+',piece:Ul,enabled:di==="unit",model:ze,children:(0, te.jsx)(F.BattleWorkbenchReadPanel, {')
    one('}) : "actions" === di && Ra ?', '})}) : "actions" === di && Ra ?')
    const begin='hi && !da && (0, te.jsx)(j.default, {', end=', !ha && (0, te.jsx)(T.default, {'
    const from=source.indexOf(begin), to=source.indexOf(end,from)
    assert(from>0&&to>from&&to-from<1800)
    one(source.slice(from,to),'hi && !da && (0,te.jsx)('+seat+'.Roster,{'+context+
      ',list:("reserve"===hi?pa:ca).map(id=>tn.find(p=>p.id===id)).filter(Boolean),'+
      'drag:Yi && "reserve"===hi && !xa && !jt?Io:null,active:ha,'+
      'renderPick:(e,label)=>(0,te.jsx)(ke,{guideKey:"actor:"+e,testID:"battle-actor-"+e,'+
        'compact:true,icon:an(e),active:ha===e,disabled:Boolean(xa)||null!==jt,'+
        'label:(n?"选择 ":"Select ")+ua(e)+label,onPress:()=>Rs(e)})})')
    one('拖动单位到地图上的入场区，或点选单位选择特殊入口。','点选单位部署，或拖动行末把手到入场区。')
    const anchor='children: [In && (0, te.jsxs)(S.default, {'
    one(anchor,'children: [ha && !hi && !xa && !Je && (0,te.jsx)('+seat+'.Selected,{'+context+',piece:tn.find(p=>p.id===ha)},ha), In && (0, te.jsxs)(S.default, {')
    one('label: o,\n                            disabled: !Dn || !Cn || Boolean(xa),','label:n&&o==="Proxy Pylon"?"前置水晶塔":o,\n                            disabled: !Dn || !Cn || Boolean(xa),')
    const list='[...ya.actions.rows, ...ya.deployment.rows, ...ya.abilities.rows, ...ya.cards.rows]'
    one(list,list+'.sort((a,b)=>Number((b.raw.sourceAction??b.raw).abilityName==="Proxy Pylon")-Number((a.raw.sourceAction??a.raw).abilityName==="Proxy Pylon"))')
    one('children: c\n                          })','children: n&&c==="Proxy Pylon"?"前置水晶塔":c\n                          })')
    source=require('./web-screen.cjs')(source)
    one('liveUnit: Hl,','liveUnit: Hl, cardResolved:!!'+seat+'.printed(Ul),')
  }
  if(name==='battle-workbench-read-panels'){
    one('if ("unit" === x) {','const showCard=e.cardResolved; if ("unit" === x) {')
    one('children: [l, f, x, z, O, L, q, Q]','children: showCard?[l,O,L,q,Q]:[l, f, x, z, O, L, q, Q]')
  }
  if(name==='native-action-form'){
    one('function C({\n    boardTokens: e,','function C({\n    onSkillMember,onCheckOnly,onReadyDraft,boardTokens: e,')
    const canSend=source.split('uiKey: "form",').at(-1).split('disabled: ')[1].split(',\n          onPress:')[0]
    assert(canSend.startsWith('w || !de.complete')&&canSend.length<240)
    one('}), _ && (0, y.jsx)(M, {', '}) , onCheckOnly&&(!Ke||ze||"review"===Ze?.id)&&(0,y.jsx)(M,{text:"仅校验落点",disabled:'+canSend+',onPress:()=>onCheckOnly(de.parameters)}), _ && (0, y.jsx)(M, {')
    one('ai.current = di;',[
      'const readyParams=onReadyDraft&&(!Ke||ze||"review"===Ze?.id)&&!('+canSend+')?JSON.stringify(de.parameters):null;',
      '(0,r.useEffect)(()=>{if(readyParams)return onReadyDraft(JSON.parse(readyParams))},[readyParams,h.domainId]);',
      'const only=Ut?.items?.properties?.modelId?.enum,',
      '  memberId=ut||Ft?.[Ge]?.modelId||(only?.length===1?only[0]:null),',
      '  leading=te.leadingModelId??te.placementPlan?.leadingModelId,rotation=Ft?.[Ge]?.rotationDegrees,token=Ft?.[Ge]?.tokenId,',
      '  chosenPoint=wt?Ft?.[Ge]:At?(E.groundPoint?te:te[At]):null,',
      '  pointX=chosenPoint?.xMilliInches??(Number.isFinite(chosenPoint?.xInches)?Math.round(chosenPoint.xInches*1000):null),',
      '  pointY=chosenPoint?.yMilliInches??(Number.isFinite(chosenPoint?.yInches)?Math.round(chosenPoint.yInches*1000):null),',
      '  radius=memberId&&(i?.get(memberId)??o?.get(memberId));',
      '(0,r.useEffect)(()=>{',
      ' if(!onSkillMember)return;',
      ' const point=Number.isSafeInteger(pointX)&&Number.isSafeInteger(pointY)?{xMilliInches:pointX,yMilliInches:pointY}:null;',
      ' onSkillMember(memberId||leading||token||rotation!=null||point?{domain:h.domainId,id:memberId,index:Ge,radius,rotation,token,leading,point}:null);',
      ' return ()=>onSkillMember(null);',
      '},[onSkillMember,h.domainId,memberId,Ge,radius,rotation,token,leading,pointX,pointY]);',
      'ai.current = di;'
    ].join('\n'))
    one('String($.abilityName || h.abilityName || O || "设置行动")','$.abilityName==="Proxy Pylon"?"前置水晶塔":String($.abilityName || h.abilityName || O || "设置行动")')
    one('"发动 " + $.abilityName','"发动 " + ($.abilityName==="Proxy Pylon"?"前置水晶塔":$.abilityName)')
    one('"直接点地图锁定落点，可改选或手动精调。距离和视线以裁判校验为准。"','$.abilityName==="Proxy Pylon"?"点地图上的地面层，距每个敌方模型都须超过 10 英寸。可改选或手动精调。":"直接点地图锁定落点，可改选或手动精调。距离和视线以裁判校验为准。"')
  }
  if(name==='product-room-provider-panel'){
    one(': j?.configured ? j.persisted ?',': j?.accountGrant ? "已关联账号 DeepSeek · 项目付费，发送前确认" : j?.configured ? j.persisted ?')
    one('r.provider.configured !== j?.configured ||','r.provider.accountGrant !== j?.accountGrant || r.provider.configured !== j?.configured ||')
    one('K, j?.configured, j?.providerType','K, j?.accountGrant, j?.configured, j?.providerType')
    assert.equal(source.split('!S && j?.configured && Y(').length,3)
    source=source.replaceAll('!S && j?.configured && Y(','!S && j?.configured && !j.accountGrant && Y(')
  }
  if(name==='authoritative-transport-adapters-v1'){
    // Return the verified delta as soon as it is ready. The existing response
    // header callback starts one authenticated menu read while the body arrives.
    one("'x-pd-menu': '1'","'x-pd-menu': '0'")
  }
  if(name==='client-domain-v1'){
    one('preview_parameterized: ["type", "domainId", "parameters"],','preview_parameterized: ["type", "domainId", "parameters", "checkOnly","silent"],')
    one('preview_finite: ["type", "actionKey"],','preview_finite: ["type", "actionKey","checkOnly","silent"],')
    one('o.parameters = Oe(e.parameters);','o.parameters = Oe(e.parameters);if(e.checkOnly===true)o.checkOnly=true;')
    one('o.actionKey = ut(e.actionKey, "intent.actionKey")','o.actionKey = ut(e.actionKey, "intent.actionKey"),e.checkOnly===true&&(o.checkOnly=true)')
    one('if ("read_model_los" === e.type && (','if(e.checkOnly===true&&e.silent===true&&["preview_parameterized","preview_finite"].includes(e.type))o.silent=true;\n    if ("read_model_los" === e.type && (')
    one('async function We(e) {',[
      'async function We(e) {',
      'const checkOnly=e.checkOnly===true,quiet=checkOnly&&e.silent===true;',
      'if(checkOnly&&M.pendingPreview)return quiet?{ok:false}:J("PREVIEW_ALREADY_PENDING");',
      'if(quiet){',
      ' try{',
      '  if(Ae({mutation:true})||!M.legalSpace||!N.roomId.startsWith("product-wave4-pvp-"))return {ok:false};',
      '  const proposal=Je(e),space=M.legalSpace,room=N;',
      '  const result=await Te("preview_action",{proposal,checkOnly:true,expectedStateRevision:space.stateRevision,expectedStateHash:space.stateHash,expectedMatchBindingHash:space.matchBindingHash,expectedLegalSpaceHash:space.legalSpaceHash});',
      '  return {ok:!!(N===room&&result?.ok&&result.checkedOnly&&result.stateRevision===He()&&result.legalSpaceHash===M.legalSpace?.legalSpaceHash)};',
      ' }catch{return {ok:false}}',
      '}'
    ].join('\n'))
    one('const e = await Te("preview_action", {\n          proposal: r',[
      'const space=M.legalSpace;',
      'const e = await Te("preview_action", {proposal:r,',
      ' ...(checkOnly?{checkOnly:true,expectedStateRevision:space.stateRevision,expectedStateHash:space.stateHash,expectedMatchBindingHash:space.matchBindingHash,expectedLegalSpaceHash:space.legalSpaceHash}:{})'
    ].join('\n'))
    one('const t = e.preview;\n        if (!Ne(t)',[
      'if(checkOnly&&e.checkedOnly===true)return e.stateRevision===He()&&e.legalSpaceHash===M.legalSpace?.legalSpaceHash?{ok:true,checkedOnly:true}:J("LEGAL_SPACE_STALE");',
      'const t = e.preview;\n        if (!Ne(t)'
    ].join('\n'))
    // Old host fallback for an explicit manual check. Never confirm a dry run.
    one('confirmedPath = e.canCommitPreview === true ? {',[
      'if(checkOnly){',
      ' const drop=await Te("discard_preview",{previewId:t.previewId,previewToken:t.previewToken,previewContentHash:t.previewSeal.contentHash});',
      ' if(!drop?.ok||drop.previewId!==t.previewId||drop.discarded!==true)return J("DISCARD_REJECTED");',
      ' if(t.core.expectedStateRevision!==He()||t.core.legalSpaceHash!==M.legalSpace?.legalSpaceHash)return J("LEGAL_SPACE_STALE");',
      ' return {ok:true,checkedOnly:true};',
      '}',
      'confirmedPath = e.canCommitPreview === true ? {'
    ].join('\n'))
    one('const first = listed && !D &&','const first = joint && !D &&')
    one('n.pendingPreview = proof;\n          if (first) {','n.pendingPreview = proof;\n        }\n        {\n          if (first) {')
    one('const i = await Ce("accepted_receipt", consumeRoomUpdate(a), a, early);',[
      'globalThis.performance?.mark?.("pd.order.receipt");',
      'const i = await Ce("accepted_receipt", consumeRoomUpdate(a), a, early);',
      'if(i.ok)globalThis.performance?.mark?.("pd.order.board");'
    ].join('\n'))
    // The signed menu of a continued room includes the supplemental rules identity.
    // Keep the original binding comparison and include every supplemental field in the hash.
    one('...(void 0 !== e.unsupportedDiagnosticsHash ? {',[
      '...(Object.prototype.hasOwnProperty.call(e,"rulesSupplement")?{rulesSupplement:Oe(e.rulesSupplement)}:{}),',
      '...(void 0 !== e.unsupportedDiagnosticsHash ? {'
    ].join('\n'))
    one('function tt(e, t, r) {',[
      'function validRoomSupplement(menu){',
      '  if(!Object.prototype.hasOwnProperty.call(menu,"rulesSupplement"))return true;',
      '  const ext=menu.rulesSupplement;',
      '  return We(ext,["fromRevision","scope","sourceRuntimeHash","runtimeHash","manifestHash"])',
      '    && ext.scope==="wave4_roster_v8" && /^product-wave4-pvp-/.test(menu.roomId)',
      '    && Je(ext.fromRevision) && ext.fromRevision>0 && ext.fromRevision<=menu.stateRevision',
      '    && ["sourceRuntimeHash","runtimeHash","manifestHash"].every(k=>typeof ext[k]==="string" && Ge(ext[k]))',
      '    && ext.sourceRuntimeHash===menu.rulesRuntimeBinding?.runtimeHash;',
      '}',
      'function tt(e, t, r) {'
    ].join('\n'))
    one('!We(e, Ee, ["unsupportedDiagnosticsHash", "unsupportedCount"])',
      '!We(e, Ee, ["unsupportedDiagnosticsHash", "unsupportedCount", "rulesSupplement"]) || !validRoomSupplement(e)')
    const marker=source.split('\n').find(s=>s.includes('i.seatToken && (c.authorization ='))
    assert(marker)
    one(marker,marker+'\n'+[
      'if(c.authorization && /^product-wave4-pvp-/.test(i.roomId) && ["send","continue"].includes(i.operation)){',
      'const response=await t(r+"/starcraft-tmg-level3/product/v1/rooms/"+encodeURIComponent(i.roomId)+"/provider-key",{headers:{authorization:c.authorization},cache:"no-store"});',
      'const status=await response.json();',
      'if(!response.ok||!status.ok||!status.provider?.configured)throw new j("PRODUCT_USER_KEY_REQUIRED","请重新核对本席副官设置");',
      'if(status.provider.accountGrant){',
      'if(!globalThis.confirm("本次副官请求将使用账号关联的 DeepSeek，由项目按实际用量付费。确认继续？"))throw new j("COMPANION_CANCELLED","已取消发送，未调用模型");',
      'c["x-pd-companion-billing"]="deepseek-project";',
      '}}'].join('\n'))
  }
  return require('./web-autoplay.cjs')(name,source)
}
