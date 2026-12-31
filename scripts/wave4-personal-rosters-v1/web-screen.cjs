const assert=require('node:assert/strict')
// One in-flight read and one replaceable draft. Never send from the queue
// after a click, a cancellation, a hidden tab or a change of authority.
function orderQueue(){
 let timer,waiting,busy=false,last,at
 const clear=()=>{clearTimeout(timer);waiting=null}
 function flush(){
   if(busy||!waiting||waiting.due>performance.now()+1)return
   const item=waiting
   waiting=null
   if(!item.live()||globalThis.document?.hidden)return
   if(item.key===last&&performance.now()-at<35000)return
   busy=true
   Promise.resolve().then(()=>item.live()&&item.dispatch({...item.intent,checkOnly:true,silent:true}))
    .then(reply=>{
      if(!reply?.ok)return
      last=item.key;at=performance.now()
      globalThis.performance?.mark?.('pd.order.prepared')
    }).catch(()=>{}).finally(()=>{busy=false;flush()})
 }
 return {clear,queue(intent,key,live,dispatch,ms){
   clear()
   const item=waiting={intent,key,live,dispatch,due:performance.now()+ms}
   timer=setTimeout(flush,ms+2)
   return ()=>{if(waiting===item)clear()}
 }}
}
// Adapt only visible form metadata. A position can describe a token, not the model casting it.
function placementGuide(d,aim,member,profiles){
 const c=d?.constraints
 if(!c)return {aim,member}
 if(c.rangePerModelMilliInches>0){
  return {aim,emitter:member?.id,member:null}
 }
 if(c.createdUnitRecordKey&&d.abilityName!=='Proxy Pylon'){
  const profile=Object.values(profiles??{}).find(p=>p.recordKey===c.createdUnitRecordKey)
  const r=profile?.baseShape==='round'?profile.baseWidthMilliInches/2:0
  if(c.friendlyAnchorRangeMilliInches>0)aim={...aim,range:c.friendlyAnchorRangeMilliInches}
  if(r>0){
   aim={...aim,marker:r}
   member={...member,radius:r,index:member?.index??0}
  }
 }
 return {aim,member,allFriendly:c.anyExistingFriendlyUnitMayAnchor===true}
}
module.exports=function(source){
 function one(k,v){
  assert.equal(source.split(k).length,2,k)
  source=source.replace(k,()=>v)
 }
 function before(k,t){one(k,t+k)}
 const screen='globalThis.__pdScreen'
 const view=(component,props)=>'(0,te.jsx)('+screen+'.'+component+',{'+props+'})'
 const skill=screen+'.Skill'
 // Derive the draft and the final action from the very same serializers.
 const params=source.slice(source.indexOf('if ("preview_parameterized" === e.type) {',source.indexOf('const Ks = async')),source.indexOf('Ps.current = !0;',source.indexOf('const Ks = async')))
 assert(params.includes('pointDefenseRemovedDieIds')&&params.length<850)
 one(params,'e=completeOrder(e);\n        globalThis.performance?.mark?.("pd.order.start");preparation.clear();\n        ')
 const landing=source.slice(source.indexOf('const i = ga.entrySegments.find',source.indexOf('Yo = async (e = et')),source.indexOf('}, Boolean(i && (0, ee.isDeploymentEdge)(i)));')+1)
 assert(landing.includes('if (Yi) return Ks({')&&landing.length<1600)
 before('const Ks = async (e, t = !1) => {',[
   'const completeOrder=e=>{'+params+'return e};',
   'const preparation=_.useMemo(('+orderQueue.toString()+'),[]);',
   'const draftOrder=(intent,ms=410)=>{',
   ' if(!Yi||!Dn||!Cn||!Vn||xa||!pn.seatKey||!intent||Ps.current||jt||!Ui.roomId?.startsWith("product-wave4-pvp-"))return;',
   ' const e=completeOrder(intent);',
   ' return preparation.queue(e,JSON.stringify([quickKey,e]),()=>Ns.current===Bs&&!Ps.current,Ce,ms);',
   '};',
   '_.useEffect(()=>()=>preparation.clear(),[preparation,Bs,Je,Vn,xa,jt]);',
   'const landingOrder=e=>{'+landing.replace('if (Yi) return Ks({','return {')+'};'
 ].join('\n')+'\n')
 before('onPlacementDraft: Yi ? Xe : void 0,',
  'onReadyDraft:Yi?params=>{const id=r?r.resolve(params.paymentCardInstanceIds):t.domainId;return id?draftOrder({type:"preview_parameterized",domainId:id,parameters:params}):undefined}:undefined,')
 before('testID: e ? "native-domain-" + s : "native-finite-" + s,',[
  '...((i||e?.support==="parameterless"||e?.actionType==="pass_reaction_family_window")?{',
  'onPointerEnter:()=>draftOrder(i?{type:"preview_finite",actionKey:i.actionKey}:{type:"preview_parameterized",domainId:s,parameters:{}},260),',
  'onFocus:()=>draftOrder(i?{type:"preview_finite",actionKey:i.actionKey}:{type:"preview_parameterized",domainId:s,parameters:{}},260),',
  'onPointerLeave:()=>preparation.clear(),onBlur:()=>preparation.clear()}:{}),'
 ].join(''))
 before('const Uo = e => {',[
   'const idleEnd=!Je&&!et&&!quick&&!ta&&!bi&&!Ve&&da?.domain?.support==="parameterless"?da.domain.domainId:null;',
   'const specific=quick?.key===quickKey?quick.intent:Aa?.parameters&&ta?{type:"preview_parameterized",domainId:ta.domainId,parameters:Aa.parameters}:',
   'zs?{type:"preview_parameterized",domainId:zs.domainId,parameters:zs.parameters}:Gs?{type:"preview_finite",actionKey:Gs}:idleEnd?{type:"preview_parameterized",domainId:idleEnd,parameters:{}}:null;',
   '_.useEffect(()=>specific?draftOrder(specific,idleEnd?850:300):undefined,[quickKey,JSON.stringify(specific),Dn,Cn,Vn,xa,jt]);'
 ].join('\n')+'\n')
 before('Ho = Uo(et),',[
  'preparedLanding=Yi&&Uo(et)&&typeof et.mode!=="object"?landingOrder(et):null,',
  'orderEffect=_.useEffect(()=>preparedLanding?draftOrder(preparedLanding,420):undefined,[quickKey,JSON.stringify(preparedLanding),Dn,Cn,Vn,xa,jt]),'
 ].join('\n'))
 before('const Ks = async (e, t = !1) => {',[
  'const [orderCheck,setOrderCheck]=_.useState(null);',
  'const checkKey=JSON.stringify([Bs,Ee.legalSpace?.legalSpaceHash,Je,skillMember?.point]);',
  'const checked=orderCheck?.key===checkKey?orderCheck:null;',
  'const checkOrder=async(domainId,parameters,title)=>{',
  ' if(!domainId||!Dn||!Cn||!Vn||Ps.current||xa||jt||!pn.seatKey)return;',
  ' Ps.current=true;kt("preview");setOrderCheck(null);Dt(null);At("正在校验"+title+"，不会提交。");',
  ' try{',
  '  const reply=await Ce({type:"preview_parameterized",domainId,parameters,checkOnly:true});',
  '  if(Ns.current!==Bs){At(null);return}',
  '  const ok=!!(reply.ok&&reply.checkedOnly);',
  '  const text=ok?title+"校验通过，尚未提交。":title+"未提交 · "+(reply.ok?"请刷新行动":se(reply,n));',
  '  if(Je){setOrderCheck({key:checkKey,ok,text});Dt(null);At(null);return}',
  '  if(ok){At(text);return} At(null);Dt(text);',
  ' }catch{At(null);Dt("校验不可用，本手未提交。")}finally{Ps.current=false;kt(null)}',
  '};\n'].join('\n'))
 before('!da && (0, te.jsxs)(S.default, {\n                  style: Te.wrapRow,\n                  children: [pa.length',[
  'Yi&&da?.domain?.support==="parameterless"&&Cn&&Vn&&!xa&&!Je&&(0,te.jsx)(ke,{',
  'compact:true,disabled:!Dn||jt!==null,label:n?"预检结束激活":"Check end activation",',
  'onPress:()=>checkOrder(da.domain.domainId,{},"结束激活")}),'].join(''))
 before('onPlacementDraft: Yi ? Xe : void 0,',
  'onCheckOnly:Yi&&'+skill+'.gap(t.raw)?params=>checkOrder(r?r.resolve(params.paymentCardInstanceIds):t.domainId,params,"落点"):undefined,')
 one('Ze.current = e, ut(null), xi(!0), wi(null), Mi(null), Dt(null), At(n ? \'请在战桌上点选位置。\' : \'Choose a position on the table.\');',
  'Ze.current=e;ut(null);xi(true);wi(null);if(!skillMember?.point){Mi(null);Dt(null);At(n?"请在战桌上点选位置。":"Choose a position on the table.")}')
 one('return Ze.current(e), Mi(e), void At(', 'return Dt(null),setOrderCheck(null),Ze.current(e), Mi(e), void At(')
 before('i ? Hs(i.actionKey) : e && (Ts(), r || (',[
   'if(e?.actionType==="finish_activation"&&Je&&skillMember?.point&&'+skill+'.gap(Zs?.raw)){',
   ' At(null);Dt(n?"落点尚未提交。请先发动技能，或取消设置后再结束激活。":"Use the ability or cancel the draft before ending activation.");return;',
   '}'].join(''))
 one('let reason = !detail || detail === r.code || detail === r.details?.rulesReason ? suggestion : detail;',
  'let reason = !detail || detail === r.code || detail === r.details?.rulesReason ? suggestion+(r.details?.rulesReason?" ("+r.details.rulesReason+")":"") : detail;')
 before('[bi, xi] =','[skillMember,setSkillMember]=_.useState(null),[quick,setQuick]=_.useState(null),')
 one('const Ks = async (e, t = !1) => {',[
  'const quickKey=JSON.stringify([Bs,Ee.legalSpace?.legalSpaceHash]);',
  '_.useEffect(()=>{setQuick(null);setSkillMember(null);setOrderCheck(null)},[quickKey]);',
  '_.useEffect(()=>{setOrderCheck(null)},[Je]);',
  'const Ks = async (e,t=false,reviewed=false)=>{',
  ' if(Yi&&!reviewed&&!t&&Dn&&Cn&&Vn&&!Ps.current&&!xa&&pn.seatKey){',
  '   const raw='+skill+'.immediate(Ee.legalSpace,e,Je);',
  '   if(raw){setQuick({raw,intent:e,key:quickKey});return}',
  ' }'].join('\n'))
 one('testID: "battlefield-table-tools",\n              children: [',
   'testID: "battlefield-table-tools",\n              children: ['+view('Skill.Quick','item:quick?.key===quickKey?quick:null,names:nn,close:()=>setQuick(null),apply:()=>{if(quick?.key!==quickKey)return;setQuick(null);Ks(quick.intent,false,true)}')+',')
 one('onPlacementDraft: Yi ? Xe : void 0,','onSkillMember: Yi?setSkillMember:undefined,onPlacementDraft: Yi ? Xe : void 0,')
 before('Je === t.domainId && (0, te.jsx)(U.NativeActionForm, {',
   'Yi&&Je===t.domainId&&'+view('Skill.Summary','raw:t.raw')+',checked&&Je===t.domainId&&(0,te.jsx)(T.default,{style:{color:checked.ok?"#8af5ff":"#ff8190",fontWeight:"bold"},children:checked.text}),')
 const component='Xi.officialBattlefieldAssetComponentProfile?.componentEvidence'
 one('eo = (0, Z.nativeAimV1)(Zs?.raw, Ji?.actionGeometry, '+component+'),',
   'skillDomain='+skill+'.source(Zs?.raw),skillGuide=('+placementGuide.toString()+')(skillDomain,'+
   skill+'.projectAim(skillDomain,(0,Z.nativeAimV1)(skillDomain,Ji?.actionGeometry,'+component+'),'+component+'),'+
   'skillMember?.domain===Je?skillMember:null,Xi.officialModelBaseGeometryDataBundle?.profiles),eo=skillGuide.aim,')
 one('Ui.models.filter(e => !e.destroyed && e.pieceId === Zs.pieceId && "model" === e.kind)',
   'Ui.models.filter(e=>skillGuide.allFriendly?e.kind==="model"&&!e.destroyed&&e.sideKey===pn.seatKey:'+
   '(!skillGuide.emitter||e.id===skillGuide.emitter)&&'+skill+'.origin(eo,Zs,skillGuide.member,e))')
 one('r: (0, Z.nativeAimLimitV1)(eo, Math.max(e.baseWidthMilliInches || 0, e.baseDepthMilliInches || 0) / 2),',
   'r:'+skill+'.limit(eo,Math.max(e.baseWidthMilliInches||0,e.baseDepthMilliInches||0)/2,Z.nativeAimLimitV1),')
 one('no = !bi || ht || xa ? null : _i || vi,',
   'skillLock=skillMember?.domain===Je&&skillMember.point||_i,no=!bi||ht||xa?null:skillLock||vi,')
 one('children: [_i ? "落点已锁定','children: [skillLock ? "落点已锁定')
 one(' : " \\xb7 落点待校验", eo.sight', ' : checked?(checked.ok?" · 预检通过，尚未发动":" · 预检未通过"):" · 落点待校验", eo.sight')
 one('"在地图选位置", no ?', '"在地图选位置",'+skill+'.gap(Zs?.raw)?" · "+'+skill+'.aimHint(Zs?.raw):"", no ?')
 one('label:n&&o==="Proxy Pylon"?"前置水晶塔":o,',
   'label:n&&o==="Proxy Pylon"?"前置水晶塔":n&&t.abilityName===o&&'+skill+'.info(t)?.title?'+skill+'.info(t).title.split(" · ").at(-1)+" · "+o:o,')
 before('BATTLEFIELD_ASSET_CREEP_SOURCE_RANGE_REQUIRED:',[
  'PSIONIC_TRANSFER_EFFECT_BINDING_INVALID:["使徒投影或潜地标记的来源与本局规则不一致，本手未生效。请保留对局并反馈。","The existing Shade or Burrow marker does not match the room rules. No order was applied."],',
  'BATTLEFIELD_ASSET_BEACON_ENEMY_GAP_REQUIRED:["指示物距敌方底座必须超过 10″。请移到红线外。","Place the indicator more than 10″ from every enemy base."],',
  'BATTLEFIELD_ASSET_FORCE_FIELD_RANGE_REQUIRED:["力场超出施放距离。请移近施法单位。","Move the Force Field closer to the caster."],',
  'BATTLEFIELD_ASSET_SHADE_WHOLE_BASE_RANGE_REQUIRED:["投影底座须完全落在范围内。请向内移动。","Fit the entire base inside the placement range."],',
  'RELOCATION_PLACE_DISTANCE_EXCEEDED:["领队落点超出放置距离。请向原位置靠近。","Move the leader closer to its original position."],',
  'RELOCATION_ENEMY_GAP_REQUIRED:["有模型离敌方过近。请把该底座移出红区。","Move the base outside enemy clearance."],',
  'CORROSIVE_BILE_MODEL_RANGE_EXCEEDED:["腐蚀胆汁须从对应模型量距。请向该模型靠近。","Move the bile token closer to its own model."],'
 ].join('\n'))
 before('[ht, ut] =','[survey,setSurvey]=_.useState(false),[menu,setMenu]=_.useState(""),')
 one('pt([]), It(null);\n    }, [Gi.room?.roomId]', 'pt([]), It(null),setSurvey(false),setMenu("");\n    }, [Gi.room?.roomId]')
 // Keep clicks on a model for selection. Probing a target is explicit in the survey panel.
 one('zo.pick(e.id) || (zo.clear(), ds(e));','zo.clear();ds(e);')
 one('Ue(e.id), $i(null), ci(t)','Ue(e.id), $i(null), Di.includes("aggregate")&&Ci("stationary_fire"),ci(t)')
 one('ui(null), pi(null), ha !== e && Ts()', 'ui(null), pi(null),ha!==e&&($i(null),Di.includes("aggregate")&&Ci("stationary_fire"),Ts())')
 one('et || Je || xa || Ue(e);','et || Je || xa || ($i(null),Ue(e));')
 one('onPress: () => ci("threat")','onPress: () => {Ft(true);ci("threat")}')
 one('onThreatWeapon: $i,','onThreatWeapon:e=>{Ft(true);$i(e)},')
 one('!Ai || e.weaponId === Ai','!Ai || !Vl.weapons.some(w=>w.weaponId===Ai) || e.weaponId === Ai')
 one('Yl = Kt ?', 'Yl = Kt && Ee.battleWorkbench?.stateRevision===Gi.room?.stateRevision && (!Ee.battleWorkbench?.stateHash||Ee.battleWorkbench.stateHash===Gi.room?.stateHash) ?')
 one('Kt && !Di.includes("aggregate") && 0 === Yl.length','Kt && "stationary_fire"===Di && !Ai && !Vl && 0 === Yl.length')
 one('威胁参考默认关闭，仅显示投影中的印刷射程','威胁仅供参考，射击需另判视线')
 one('enabled: !(!(Yi && pn.seatKey && Ko)',[
  'w:Ui.widthMilliInches,h:Ui.heightMilliInches,sizes:Object.fromEntries(tn.map(p=>[p.id,p.sizeCharacteristic])),',
  'close:()=>setSurvey(false),line:"los"===ht&&sl?{a:il,b:nl,exact:Xa}:undefined,',
  'enabled:survey&&!(!(Yi && pn.seatKey && Ko)'].join('\n'))
 before('if ("los" === ht && !i)','if(ht==="terrain"){pt([e]);return;}')
 one('const t = ht === e ? null : e;', 'const t = ht === e ? null : e;if(t){setSurvey(false);setMenu("")}')
 one('pt(1 === mt.length ? [mt[0], a] : [a])','pt(ht==="los" && mt.length===2 && i?.id!==al ? [mt[0],a] : 1 === mt.length ? [mt[0], a] : [a])')
 one('children: gt || ("measure" === ht ?', 'children: ht==="terrain"?'+screen+'.inspect(Ui.terrain,il):gt || ("measure" === ht ?')
 one('fillOpacity: t ? .14 : 1','fillOpacity: t ? .28 : 1')
 one('strokeOpacity: t ? .28 : 1','strokeOpacity: t ? .46 : 1')
 // On narrow boards the 24 px grab handle can cover a whole legal deployment.
 // A tap within that hit box must still update the draft and never commit it.
 one('if (!i || (0, J.movementPathInches)(t.pointerAt, [i]) < .05) return;',
    'if(!i)return;if((0,J.movementPathInches)(t.pointerAt,[i])<.05&&pl&&(0,J.movementPathInches)(pl,[i])<.15)return Dt("这是入场边线。请点金色区内的底盘中心，或按住入口圆点向场内拖动。");')
 one('Rl && Sl.length <= 12 && Sl.map','!ht&&!zo.enabled&&Rl && Sl.length <= 12 && Sl.map')
 one('[dt, ct] = (0, _.useState)(!0)','[dt, ct] = (0, _.useState)(!1)')
 one('style: Te.metaText,\n                testID: "battlefield-tool-result",',
    'style:{fontSize:13,fontWeight:"700",color:ht==="los"&&Xa?.visible===false?"#ff8e7a":"#9ce7ff"}, testID:"battlefield-tool-result",')
 one('onPress: () => Ft(e => !e)','onPress:()=>{if(!Kt&&Di.includes("aggregate")&&Ga)Ci("stationary_fire");Ft(e=>!e)}')
 before('const Uo = e => {','_.useEffect(()=>{if(!survey||!Ko)return;const dock=globalThis.document?.querySelector(\'[data-testid="decision-dock"]\');if(dock)dock.scrollTop=0;},[survey,Ko?.id]);')
 // Separate fixed map and control rail. Keep commands mounted, including room controls.
 one('oi && (0, te.jsx)(TerrainLayer, {','(oi||zo.enabled||ht==="los"||ht==="terrain") && (0,te.jsx)(TerrainLayer,{')
 before('style: [Te.shell, Y && {','testID:"pd-desk",dataSet:{menu:menu||"none"},')
 before('style: Te.titleRow,','testID:"pd-title",')
 before('style: [Te.workspace, Ka','testID:"pd-main",')
 before('style: [Te.boardPane, Ka','testID:"pd-board",')
 before('style: Te.viewportControls,','testID:"pd-zoom",')
 before('style: Te.displayControls,','testID:"pd-display",')
 before('style: Te.legendRow,','testID:"pd-legend",')
 before('style: Te.detailTabs,','testID:"pd-tabs",')
 before('style: Te.feedback,','testID:"pd-feedback",')
 before('style: {\n                position: "relative"\n              },\n              children: [(0, te.jsxs)(M.default, {\n                testID: "table-ready",','testID:"pd-map",')
 const threat='(0, te.jsx)(ke, {\n                compact: !0,\n                active: Kt,'
 const start=source.indexOf(threat),end=source.indexOf('})]',start)
 assert(start>0&&end>start&&end-start<360)
 const toggle=source.slice(start,end+2)
 one(', '+toggle,'')
 const tools='testID: "battlefield-table-tools",\n              children: ['
 one(tools,tools+toggle+','+view('Menu','menu,setMenu,survey,ht,setSurvey,mo')+',')
 one('Yi && !ht && (0, te.jsx)(T.default, {\n                style: Te.metaText,\n                children: n ? "按住 R 临时测距" : "Hold R for a ruler"\n              })','survey&&!Ko&&'+view('Notice','text:"点一个在场模型查看视野"'))
 one('Ka ? sr : null, Ka ? lr : null,','Kt&&'+view('Threat','m:Ga,mode:Di,names:nn,regions:Yl,empty:Xl,children:sr')+',menu==="info"&&lr,')
 one('Ka ? null : lr, Ka ? null : sr,','')
 one('Kt && (0, te.jsx)(z.ThreatOverlayLegend','Kt && menu==="info" && (0, te.jsx)(z.ThreatOverlayLegend')
 one('Ka ? null : ar, Ka ? rr : null]', 'menu==="info"&&!Ka?ar:null,menu==="models"&&(0,te.jsx)(S.default,{testID:"pd-models",children:rr})]')
 one('Ka ? null : (0, te.jsx)(S.default, {\n            style: Te.boardPane,\n            children: rr\n          })','null')
 one('}), zo.panel, gi.length > 1','}), "los"===ht&&zo.panel,gi.length > 1')
 one('children: [Yi && (0, te.jsxs)(te.Fragment, {\n              children: [(0, te.jsx)(g.CombatFeedback','children: [survey&&zo.panel,Yi && (0, te.jsxs)(te.Fragment, {\n              children: [(0, te.jsx)(g.CombatFeedback')
 before('zo.markers, Yi && Kn',view('Contact','terrain:Ui.terrain,point:ht==="terrain"?il:null,scale:ao')+',')
 const draft='domain:ga,draft:et,next:Js,drag:lt,anchor:it,project:lo,scale:ao,flags:$o,geometry:Xi.officialModelBaseGeometryDataBundle,ui:Ui,seat:pn.seatKey,names:nn,models:To,placed:fs,outline:be,pylon:Zs,chosen:_i,range:Eo'
 before('ht && il && (0, te.jsxs)(L.G, {','!ht&&!xa&&(et||Zs)&&'+view('Preview',draft)+',ht!=="terrain"&&')
 before('ht!=="terrain"&&ht && il && (0, te.jsxs)(L.G, {',
   'Yi&&bi&&!ht&&!xa&&Zs&&'+view('Skill.Aim',[
    'raw:Zs.raw,models:To,seat:pn.seatKey,point:no,locked:!!skillLock,scale:ao,ui:Ui,aim:eo',
    'outline:N.projectModelBaseOutlineV1,member:skillGuide.member,emitters:io,limit:(a,r)=>'+skill+'.limit(a,r,Z.nativeAimLimitV1)'
   ].join(','))+',')
 before('guideKey: "submit",\n                    label: "preview" === jt ?', 'testID:"pd-submit",')
 before('(0, te.jsx)(ke, {\n                    testID:"pd-submit",',view('Failure','ready:Ho,errors:Lo,range:Eo,far:Ll,moved:Al,max:$l,draft:et,unit:ga,entry:ml,deploy:Ia')+',')
 one('Yi && rl && Et && (0, te.jsx)(T.default, {','Yi && (rl||Ia) && Et && !Vo && (0, te.jsx)(T.default, {')
 return source
}
module.exports.placementGuide=placementGuide
module.exports.orderQueue=orderQueue
