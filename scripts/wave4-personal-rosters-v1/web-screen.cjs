const assert=require('node:assert/strict')
module.exports=function(source){
 function one(k,v){
  assert.equal(source.split(k).length,2,k)
  source=source.replace(k,()=>v)
 }
 function before(k,t){one(k,t+k)}
 const screen='globalThis.__pdScreen'
 const view=(component,props)=>'(0,te.jsx)('+screen+'.'+component+',{'+props+'})'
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
 before('guideKey: "submit",\n                    label: "preview" === jt ?', 'testID:"pd-submit",')
 before('(0, te.jsx)(ke, {\n                    testID:"pd-submit",',view('Failure','ready:Ho,errors:Lo,range:Eo,far:Ll,moved:Al,max:$l,draft:et,unit:ga,entry:ml,deploy:Ia')+',')
 one('Yi && rl && Et && (0, te.jsx)(T.default, {','Yi && (rl||Ia) && Et && !Vo && (0, te.jsx)(T.default, {')
 return source
}
