import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import screen from './web-screen.cjs'
const root=resolve(process.argv[2]),app=join(root,'apps/starcraft-tmg-expo')
const lib=createRequire(join(app,'package.json')),ts=lib('typescript')
const react=lib('react'),dir=join(app,'personal')
const box=({children})=>react.createElement('div',null,children)
const modules={react,'react-native':{View:box,Text:'span',Modal:box,Pressable:box},
  'react-native-svg':{G:'g',Circle:'circle',Ellipse:'ellipse',Polygon:'polygon',Line:'line',Rect:'rect',Text:'text'}}
for(const file of ['unit-book.json','skill-book.json','UpgradeZh.ts','AbilityZh.ts','command-zh.ts','UnitRules.ts','SkillPreview.tsx']){
 const src=readFileSync(join(dir,file),'utf8')
 if(file.endsWith('.json')){modules['./'+file]=JSON.parse(src);continue}
 const code=ts.transpileModule(src,{compilerOptions:{jsx:ts.JsxEmit.React,module:ts.ModuleKind.CommonJS,
   target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText
 const exports={}
 new Function('exports','require',code)(exports,id=>{assert(Object.hasOwn(modules,id),id);return modules[id]})
 modules['./'+file.split('.')[0]]=exports
}
const S=modules['./SkillPreview'],book=modules['./skill-book.json'],units=modules['./unit-book.json']
const entries=Object.entries(book)
const summaries={},needsZh=new Set(),inventory=[],sample=new Set()
for(const [definitionId,[key,i,name]] of entries){
 const row=S.info({sourceDomain:{definitionId}})
 assert(row?.title&&row?.body,definitionId)
 const u=units[key]?.upgrades?.[i]
 const kind=!u?'command':u.weapon?'weapon':u.activation.includes('Passive')?'passive':
   u.activation.includes('Reaction')?'reaction':u.activation.includes('Active')?'active':'other'
 summaries[kind]=(summaries[kind]||0)+1
 inventory.push({definitionId,kind,name,...row})
 if(!/[\u4e00-\u9fff]/.test(row.body))needsZh.add(name)
 assert(!/[{}]/.test(row.body),definitionId)
 if(!u)assert.match(row.body,/[\u4e00-\u9fff]/,definitionId)
}
assert.equal(entries.length,541)
assert.equal(summaries.command,113)
console.log('catalogue',summaries,'non-Chinese bodies',needsZh.size,[...needsZh].slice(0,12))
if(process.argv.includes('--inspect')){
 for(const name of needsZh){
  const texts=new Set(Object.values(units).flatMap(u=>u.upgrades.filter(a=>a.name===name).map(a=>a.description)))
  console.log(name,[...texts].join(' / ').replaceAll('\n',' '))
 }
}
assert.equal(needsZh.size,0,[...needsZh].join(', '))
const warp='card:warp_prism/warp-conduit-any@1',tower='unit:pylon/warp-conduit-movement-phase@1'
assert.match(S.info({definitionId:tower}).body,/入场边/)
assert.match(S.info({definitionId:warp}).body,/10″/)
const raw={definitionId:warp,abilityName:'Warp Conduit',effectKind:'reserve_deploy_indicator',
  constraints:{geometry:{minimumEnemyGapInches:10}}}
assert.equal(S.info({abilityName:'Warp Conduit'}),undefined)
const table={finiteActions:[{actionKey:'card',action:{sourceAction:raw}},{actionKey:'other',action:{actionType:'pass'}}],
 parameterDomains:[{domainId:'d',sourceDomain:raw}]}
const choose={type:'preview_finite',actionKey:'card'}
assert(S.immediate(table,choose,null))
assert(!S.immediate(table,{...choose,actionKey:'other'},null))
assert(S.immediate(table,{type:'preview_parameterized',domainId:'d'},null))
assert(!S.immediate(table,{type:'preview_parameterized',domainId:'d'},'d'))
const pt=(x,y)=>({xMilliInches:x,yMilliInches:y})
const enemy={id:'e',kind:'model',sideKey:'red',...pt(15000,20000),baseWidthMilliInches:2000,baseDepthMilliInches:2000,baseShape:'round'}
const base={seat:'blue',ui:{widthMilliInches:44000,heightMilliInches:44000},scale:40,aim:{},emitters:[],
 models:[enemy,{...enemy,id:'a',sideKey:'blue'},{...enemy,id:'b',destroyed:true}],outline:()=>null}
const {renderToStaticMarkup:html}=lib('react-dom/server')
const render=(component,props)=>html(react.createElement(component,props))
for(const id of [warp,'card:dropship/ready-for-dust-off-any@1','card:overlord/ventral-sacs-any@1']){
 const nested={sourceDomain:{constraints:{delegateDomain:{...raw,definitionId:id}}}}
 assert.equal(S.gap(nested),10000)
 const at=(x,locked)=>render(S.Aim,{...base,raw:nested,point:x?pt(x,20000):null,locked})
 assert.equal(at().match(/r="11000"/g)?.length,1)
 assert.match(at(26000,false),/须 &gt; 10″/)
 assert.match(at(26001,false),/10.001″ · 试放/)
 assert.match(at(27000,true),/11″ · 已锁定/)
 assert.match(render(S.Summary,{raw:nested}),/10″/)
}
for(const baseShape of ['oval','rectangle','measured_contour']){
 const shape=S.shape({...enemy,baseShape,baseDepthMilliInches:4000,baseRotationDegrees:90},
   ()=>[pt(13000,19000),pt(17000,19000),pt(17000,21000),pt(13000,21000)])
 assert.equal(S.nearest(pt(27000,20000),shape).d,10000)
 assert.equal(S.nearest(pt(14000,20000),shape).d,0)
}
assert.equal(render(S.Aim,{...base,raw:{abilityName:'Proxy Pylon'}}),'')
const active={...base,raw:{actionType:'place'},point:pt(600,5000),member:{id:'e',index:1,radius:700}}
assert.match(render(S.Aim,active),/超出桌边/)
assert.match(render(S.Aim,{...active,point:pt(1000,5000)}),/模型 2/)
assert.match(render(S.Aim,{...active,member:null,aim:{range:8000},emitters:[enemy],limit:()=>9000}),/超出参考距离/)
assert.match(render(S.Aim,{...active,member:null,aim:{effect:4000}}),/范围效果/)
assert.equal(render(S.Aim,{...active,raw:null}),'')
const prison={effectKind:'marker_speed_debuff',constraints:{placementRangeMilliInches:8000,rangeMilliInches:2000,
  areaEffect:{rangeMilliInches:2000}}}
assert.deepEqual(S.projectAim(prison,{range:2000},{}),{range:8000,effect:2000})
const phase=S.projectAim({effectKind:'direct_place',constraints:{maxDistanceMilliInches:3000}},{range:0},{})
const bile=screen.placementGuide({constraints:{rangePerModelMilliInches:14000}},
 {range:14000,marker:500},{id:'ravager-2',radius:900})
assert.equal(bile.member,null)
assert.equal(bile.emitter,'ravager-2')
assert.equal(bile.aim.marker,500)
const created=screen.placementGuide({constraints:{createdUnitRecordKey:'army_units:auto_turret',friendlyAnchorRangeMilliInches:6000}},
 {},null,[{recordKey:'army_units:auto_turret',baseShape:'round',baseWidthMilliInches:1500}])
assert.equal(created.member.radius,750)
assert.equal(created.aim.range,6000)
assert(!created.allFriendly)
assert(screen.placementGuide({constraints:{anyExistingFriendlyUnitMayAnchor:true}},{},null).allFriendly)
assert.equal(S.limit(phase,700,()=>1),3000)
assert(!S.origin(phase,{pieceId:'s'},{leading:'a'},{...enemy,pieceId:'s'}))
assert(S.origin(phase,{pieceId:'s'},{leading:'e'},{...enemy,pieceId:'s'}))
for(const k of ['fireWall','forceWall']){
 const w={constraints:{[k]:{baseWidthMm:100,baseDepthMm:40,rangeMilliInches:4000,whollyWithinMilliInches:8000}}}
 const aim=S.projectAim(w,{},{}); assert.equal(aim.range,k==='fireWall'?4000:8000)
 assert.match(render(S.Aim,{...active,raw:w,aim,member:{rotation:90},point:pt(13000,14000)}),/rotate\(90\)/)
}
assert.match(render(S.Quick,{item:{raw},names:{}}),/确认发动/)
assert.equal(render(S.Quick,{item:null}),'')
assert.match(S.info({definitionId:'unit:zeratul/void-prison-movement-phase@1'}).body,/8″.*2″/)
for(const [name,description,number] of [['Detection','Within 8"',8],['Detection','Within 6"',6],
  ['Detonation','HITS 1 (2)',2],['Detonation','HITS 1 (1)',1]]){
 const translated=modules['./AbilityZh'].translated(name,description)
 assert(translated.includes(name==='Detection'?number+'″':'（'+number+'）'))
}
if(process.argv[3]&&process.argv[3]!=='--inspect'){
 const rows=JSON.parse(readFileSync(process.argv[3]))
 const active=rows.filter(r=>r.definitionId&&r.abilityName)
 assert(active.some(r=>r.definitionId===warp))
 for(const r of active){
  assert(S.info(r),r.definitionId)
  sample.add(r.definitionId)
  if(r.definitionId===warp){
   const action={...r,constraints:{geometry:r.geometry}}
   assert.match(S.aimHint(action),/10″/)
   assert.match(render(S.Aim,{...base,raw:action,point:pt(22000,20000)}),/须 &gt; 10″/)
  }
 }
 console.log('continued game',Array.from(new Set(active.map(r=>r.abilityName))))
}
if(process.argv[4]){
 const out=resolve(process.argv[4])
 const manifest=JSON.parse(readFileSync(join(out,'release.json')))
 const js=key=>readFileSync(join(out,'served/_expo/static/js/web',manifest[key]),'utf8')
 const all=['entry','pages','extras','companion'].map(js).join('\n').replace(/\\u([\da-f]{4})/gi,(_,h)=>String.fromCharCode(parseInt(h,16)))
 for(const key of ['.Skill.Aim','.Skill.Quick','.Skill.Summary','.Skill.projectAim','onSkillMember:',
  'pd-skill-hover','pd-skill-locked','pd-quick-preview','pd-skill-summary','pd-skill-preview',
  'pd-placement','pd-ghost','ability-footprint','ability-placement-draft','BATTLEFIELD_ASSET_BEACON_ENEMY_GAP_REQUIRED',
  'CORROSIVE_BILE_MODEL_RANGE_EXCEEDED','rangePerModelMilliInches','红区禁放','虚空囚牢','虚空闪现','折跃通道']){
  assert(all.includes(key),key)
 }
 for(const [id] of entries)assert(all.includes(JSON.stringify(id))||all.includes("'"+id+"'"),id)
 // Run the exported component with its actual printed data modules. Only substitute the platform widgets.
 const factories=new Map()
 let preview
 for(const chunk of js('entry').split('__d(')){
  const end=chunk.match(/\},(\d+),(\[[\d,]*\])\);\s*$/)
  if(!end)continue
  const id=Number(end[1])
  factories.set(id,{code:chunk.slice(0,end.index+1),deps:JSON.parse(end[2])})
  if(chunk.includes('pd-skill-preview'))preview=id
 }
 assert(preview,'Preview component missing from entry')
 const deps=factories.get(preview).deps
 assert.equal(deps.length,12)
 const fixed=[lib('react/compiler-runtime'),react,box,'span',box,box,modules['react-native-svg']]
 const loaded=new Map(fixed.map((m,i)=>[deps[i],m]))
 loaded.set(deps.at(-1),lib('react/jsx-runtime'))
 const allowed=new Set([preview,...deps.slice(7,11),...factories.get(deps[10]).deps])
 function read(id){
  if(loaded.has(id))return loaded.get(id)
  assert(allowed.has(id),'Unexpected preview dependency '+id)
  const {code,deps}=factories.get(id)
  const m={exports:{}}
  new Function('return ('+code+')')()(null,read,null,null,m,m.exports,deps)
  loaded.set(id,m.exports)
  return m.exports
 }
 const actual=read(preview)
 for(const [definitionId] of entries){
  assert.deepEqual(actual.info({definitionId}),S.info({definitionId}),definitionId)
  assert.match(render(actual.Summary,{raw:{definitionId}}),/[\u4e00-\u9fff]/,definitionId)
 }
 assert.match(render(actual.Summary,{raw}),/折跃通道/)
 assert.match(render(actual.Aim,{...base,raw,point:pt(26000,20000)}),/须 &gt; 10″/)
 assert.match(render(actual.Aim,{...base,raw,point:pt(26001,20000),locked:true}),/已锁定/)
 console.log('verified compiled skill and battlefield components',manifest.entry)
 if(process.argv.includes('--report')){
  assert.equal(readFileSync(join(root,'.personal-staging'),'utf8'),'local')
  const names={passive:'被动',active:'主动',reaction:'反应',weapon:'武器',other:'其他',command:'战术与阵营'}
  const rows=['# 战桌技能预览核对表','','以下 541 条都已从发布文件读取，并逐条渲染效果说明。名称相同的技能按来源分开核对。单位资料、武器和组军限制也收录在内，它们不一定有独立行动。','',
   '“实测”指本地 2000 分泽拉图测试局。看到行动只说明该局菜单有这一项。距离、视线、目标与实际结算仍由裁判确认。','']
  const heading=['| 类型 | 来源与技能 | 英文名 | 效果 | 实测 |','|---|---|---|---|---|']
  const safe=value=>value.replaceAll('|','\\|').replaceAll('\n','<br>')
  for(const kind of Object.keys(names)){
   rows.push('## '+names[kind]+'（'+summaries[kind]+'）','',...heading)
   for(const line of inventory.filter(row=>row.kind===kind)){
    const check=line.definitionId===warp&&sample.has(warp)?'放置、横置与重放':sample.has(line.definitionId)?'行动列表可见':'仅核对显示'
    rows.push('| '+[names[kind],line.title,line.name,line.body,check].map(safe).join(' | ')+' |')
   }
   rows.push('')
  }
  writeFileSync(join(root,'build','技能预览核对表.md'),rows.join('\n'))
 }
}
console.log('source identity, immediate vs form, ghost bases, three beacons, hover, lock, edge distances and bounds OK')
