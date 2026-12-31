import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {runInNewContext} from 'node:vm'
const root=resolve(process.argv[2]),web=resolve(process.argv[3])
const read=f=>readFileSync(f,'utf8')
const m=JSON.parse(read(join(web,'release.json')))
const src=read(join(web,'served/_expo/static/js/web',m.pages))
const at=src.indexOf('function onlyReactionPass(')
const start=src.lastIndexOf('const statusZh=',at)
const end=src.indexOf('function o(',at)
assert(start>0&&at>start&&end>at&&end-at<3000)
assert(src.includes('useReactionPass(_,Ee.legalSpace,Gi.room,pn.seatKey'))
assert(src.includes('currentEffects?.get(M.id)'))
const timers=new Set()
const context={document:{visibilityState:'visible'},navigator:{onLine:true},
 setTimeout:f=>{timers.add(f);return f},clearTimeout:f=>timers.delete(f)}
const {useReactionPass,onlyReactionPass,zh}=runInNewContext(
 src.slice(start,end)+';({onlyReactionPass,useReactionPass,zh:statusZh})',context)
const hidden={statusName:'hidden',statusKind:'status',sourceDefinitionId:'unit:zeratul/one-with-the-shadows-any-phase@1'}
const marker={schema:'starcraft_tmg_official_characteristic_status_marker_v1',targetPieceId:'z',label:'hidden',markerType:'status'}
const {projectStarcraftTmgBattleWorkbenchV1:inspect}=await import(join(root,'packages/client-domain/battle-workbench-v1.mjs'))
function statuses(statuses,effects){
 const piece={id:'z',sideKey:'player1',statuses,models:[{id:'m',statuses:[{statusName:'burrowed'}]}]}
 const unit=inspect({roomProjection:{state:{pieces:[piece],board:{effectMarkers:effects}}}}).units[0]
 assert.deepEqual(unit.models[0].statuses,['burrowed'])
 return unit.statuses.map(zh.label)
}
const markers=[marker,{...marker,targetPieceId:'other',label:'INFESTATION'},
 {...marker,label:'stationary',isRemoved:true},{...marker,label:'test',schema:'other'}]
assert.deepEqual(statuses(['Shielded',hidden],markers),['护盾','隐藏'])
assert.deepEqual(statuses(['Shielded',{}],markers),['护盾','隐藏'])
assert.deepEqual(statuses(['Shielded',{}],[]),['护盾'])
const rows=['hidden','Shielded','pinned','shield_regen','custom','regenerate','stunned','engaged',
 'stationary','tough','siege_mode','burrowed','INFESTATION','Stimpack','Poisonous Essence',
 'Mark for Death','Sentenced to Death','BUFF Speed (2)','BUFF RoA (4)','DEBUFF Range (4)',
 'DEBUFF Armour (1)','DEBUFF Hit (1)','DEBUFF Speed (2)','Advanced Training','Detection']
for(const name of rows)assert(!/[a-z]/i.test(zh.label(name)),name)
const units=Object.values(JSON.parse(read(join(web,'../../apps/starcraft-tmg-expo/personal/unit-book.json'))))
for(const {name} of units)assert.match(zh.unitName(name),/[\u3400-\u9fff]/,name)
for(const field of ['start_of_round','movement','assault','combat','cleanup','player1','player2',
 'current_native_runtime','rules_artifact_is_exact_but_viewer_has_no_legal_space_capability',
 'exact','partial','unknown','Mission not projected','Deployment not projected'])
 assert.match(zh.label(field),/[\u3400-\u9fff]/,field)
assert.equal(zh.label('Hold Position'),'坚守阵地')
assert.equal(zh.label('ONE BRIDGE TOO CLOSE'),'近桥交锋')
assert.equal(zh.group(['player1-unit-4','player1-unit-5','player2-unit-7'],[
 {sideKey:'player1',id:'player1-unit-4',name:'Zeratul'},
 {sideKey:'player1',id:'player1-unit-5',name:'Zeratul'}]),'玩家一　#4 泽拉图、#5 泽拉图\n玩家二　#7 单位')
assert.equal(zh.group([],[]),'—')
assert(src.includes('statusZh.group(pe.reserve,F.units)'))
assert(src.includes('statusZh.label(ye.phase)')||src.includes('statusZh.label(Ie)'))
const effects=zh.effects(new Map([['z',[{name:'hidden',kind:'status',duration:'cleanup_and_refresh',detail:'status'}]]]))
assert.equal(effects.get('z')[0].detail,'')
assert.equal(effects.get('z')[0].name,'隐藏')
assert.equal(zh.label('DEBUFF Armour (1)'),'护甲减益（1）')
const room={roomId:'product-wave4-pvp-qa',stateRevision:20,stateHash:'test'}
const side='player1',pass={actionType:'pass_reaction_family_window',sideKey:side,domainId:'pass',windowHash:'w',
 constraints:{voluntaryPass:true},parameterSchema:{required:[]}}
const menu={...room,sideKey:side,legalSpaceHash:'menu',parameterDomains:[pass],finiteActions:[]}
const allowed=q=>onlyReactionPass(q,room.roomId,room.stateRevision,side)
assert.equal(allowed(menu),'pass')
// Verify the actual staged bot decision boundary without sending any model request.
const bot=read(join(root,'scripts/support/pd-rooms.mjs'))
const port=bot.indexOf('decisionPort:{async decide(request){')
const fallback=bot.indexOf('    let prior',port)
assert(port>0&&fallback>port&&bot.startsWith('function onlyReactionPass('))
const decide=runInNewContext(bot.slice(0,bot.indexOf('\n}',0)+2)+'\nlet detail;\n({'+bot.slice(port,fallback)+
 'return null}}}).decisionPort.decide',{roomId:room.roomId,initial:{stateRevision:room.stateRevision,envelope:{stateHash:room.stateHash}}})
const botLegal={...menu,sideKey:'player2',parameterDomains:[{...pass,sideKey:'player2'}]}
const result=await decide({legalSpace:botLegal})
assert.equal(result.proposal.domainId,pass.domainId)
assert.equal(result.providerTrace.providerCalls,0)
assert.equal(result.providerTrace.paidProviderUsed,false)
assert.equal(await decide({legalSpace:menu}),null)
assert.equal(await decide({legalSpace:{...botLegal,stateHash:'stale'}}),null)
assert.equal(await decide({legalSpace:{...botLegal,parameterDomains:[...botLegal.parameterDomains,
 {actionType:'resolve_reaction_family_ability',sideKey:'player2'}]}}),null)
for(const change of [{sideKey:'player2'},{roomId:'wrong'},{stateRevision:19},{terminal:{}},{finiteActions:[{}]},
 {unsupportedCount:1},{parameterDomains:[]},{parameterDomains:[pass,{actionType:'resolve_reaction_family_ability'}]},
 ...['pass','finish_activation','resolve_reaction_family_ability'].map(actionType=>({parameterDomains:[{...pass,actionType}]})),
 ...[{sideKey:'player2'},{disabled:true},{windowHash:''},{constraints:{}},{parameterSchema:{required:['target']}}]
  .map(change=>({parameterDomains:[{...pass,...change}]}))]){
 assert(!allowed({...menu,...change}))
}
const sent=[],ref={current:''},latest={current:null}
function render(q=menu,ready=true){
 const refs=[ref,latest],cleanup=[]
 useReactionPass({useRef:()=>refs.shift(),useEffect:f=>cleanup.push(f())},q,room,side,ready,id=>sent.push(id))
 return ()=>cleanup.forEach(fn=>fn?.())
}
const flush=()=>{for(const f of timers)f();timers.clear()}
render(menu,false);render({...menu,stateHash:'other'});flush()
render()();flush()
context.document.visibilityState='hidden';render();flush()
context.document.visibilityState='visible';context.navigator.onLine=false;render();flush()
context.navigator.onLine=true
assert(!sent.length)
render();flush();render();flush()
assert.deepEqual(sent,['pass'])
console.log(rows.length,'Chinese labels,',units.length,'units, phases, status projections, guards, cancellation and duplicate controls passed')
