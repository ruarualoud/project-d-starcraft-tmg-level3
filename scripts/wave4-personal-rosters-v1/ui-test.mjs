import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const app=resolve(import.meta.dirname,'../../build/expo-parity-1230-nZiSYY/committed/apps/starcraft-tmg-expo')
const dep=createRequire(app+'/package.json')
const React=dep('react'), ts=dep('typescript')
const {act,create}=dep('react-test-renderer')
globalThis.IS_REACT_ACT_ENVIRONMENT=true
const storage=new Map()
globalThis.sessionStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}
const setup={aiMissions:{hold:'Hold Position',fire:'Fire in the Sky'},id:'trial',deploymentRecordKey:'a',aiDeployments:{a:{name:'Base A'},b:{name:'Alternate B',lowWalls:{'skirmish-d3-1':['wall-1-south']}}},seedId:'skirmish-d3-1',minerals:500,officialDatasetHash:'hash',sourceHash:'src'}
for(const d of Object.values(setup.aiDeployments))Object.assign(d,{battlefield:{widthInches:36,heightInches:36},red:[['bottom',0,36]],blue:[['top',0,36]],missionMarkers:[{number:5,x:18,y:18,affinityColour:'neutral'}]})
setup.aiMissionCards={fire:{family:'fire_in_the_sky',name:'Fire in the Sky',rounds:5,extraSupply:2,startingSupply:3,lead:8,missionParams:'Source params'}}
const army={id:'one',name:'My army',mineralsLimit:500,officialDatasetHash:'hash',revision:7,roster:[],tacticalCardIds:[]}
const data={armyLists:[army],library:{ready:true,user:{id:'me'},data:{defaults:[]}}}
const cache=new Map([['react',React],['react/jsx-runtime',dep('react/jsx-runtime')],
  ['react-native',{StyleSheet:{create:x=>x},Image:'Image',View:'View',Text:'Text',Pressable:'Pressable',TextInput:'TextInput',ActivityIndicator:'Spinner'}],
  ['@/lib/data-context',{useData:()=>data}],['@/lib/storage',{}]])
function load(name){
  if(cache.has(name))return cache.get(name)
  assert(['./CardFace','./command-zh','./TableCards','./Maps','./Preparation','./controls','./library'].includes(name))
  const file=name+(name==='./library'||name==='./command-zh'?'.ts':'.tsx')
  const source=readFileSync(resolve(import.meta.dirname,'ui',file),'utf8')
  const exports={}
  new Function('require','exports',ts.transpileModule(source,{fileName:file,compilerOptions:{
    esModuleInterop:true,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX
  }}).outputText)(load,exports)
  cache.set(name,exports)
  return exports
}
const {Preparation}=load('./Preparation')
const pending=[],suggestions=[]
globalThis.fetch=async (url,options)=>{
  if(url.endsWith('match-setup'))return {json:async()=>({catalogue:{cards:[{isFactionCard:true,id:'alpha',name:'Alpha'}]}})}
  const b=JSON.parse(options.body)
  const op=url.split('/').pop()
  const result=value=>({ok:true,json:async()=>({ok:true,...value})})
  if(op==='benefits')return result({deepseek:data.library.user.id==='eligible'})
  if(op==='recommend'){suggestions.push(b);return result({presets:[{id:'specific',label:'Test map',specific:true}]})}
  return new Promise(resolve=>pending.push({op,b,answer:value=>resolve(result(value))}))
}
let root
const texts=()=>root.root.findAllByType('Text').map(n=>n.children.join('')).join('\n')
const button=label=>root.root.findAllByType('Pressable').find(n=>n.findAllByType('Text').map(t=>t.children.join('')).join('').includes(label))
const click=async label=>{const el=button(label);assert(el,label);assert(!el.props.disabled,label);await act(async()=>el.props.onPress())}
for(const [mode,name] of [['agent','Agent 现场写表'],['specified','我来指定'],['preset','推荐预设']]){
  let entered=false
  await act(async()=>{root=create(React.createElement(Preparation,{setup,enter:async()=>{entered=true}}))})
  const before=suggestions.length
  assert(!button('开始赛前准备'))
  await click('碎墙岔口')
  await click('坚守阵地')
  assert.equal(before,suggestions.length)
  await click('Base A')
  await click('天火')
  assert.equal(suggestions.at(-1).missionRecordKey,'fire')
  assert(texts().includes('本图对抗 · Test map'))
  assert(button('开始赛前准备').props.disabled)
  await click('Alternate B')
  assert.equal(suggestions.at(-1).deploymentRecordKey,'b')
  assert(texts().includes('破坏等级初始为 1'))
  await click('查看卡面原文')
  assert(texts().includes('Source params'))
  assert(root.root.findByProps({testID:'objective-5'}))
  await click('只看地形')
  assert(!root.root.findAllByProps({testID:'objective-5'}).length)
  await click('显示部署与目标')
  await click(name)
  if(mode==='specified'){
    const items=root.root.findAllByType('Pressable').filter(p=>p.findAllByType('Text')[0]?.children[0]===army.name)
    await act(async()=>items[1].props.onPress())
  }
  const provider=mode==='agent'?'luna':'deepseek'
  const key=root.root.findAllByType('TextInput').find(n=>n.props.secureTextEntry)
  if(provider==='luna'){
    await act(async()=>key.props.onChangeText('old-key-not-portable'))
    await click('授权本场')
    await click('Luna · GPT-5.6')
    assert.equal(key.props.value,'')
    assert(button('开始赛前准备').props.disabled)
  }
  await act(async()=>key.props.onChangeText('fixture-key'))
  assert(button('开始赛前准备').props.disabled)
  await click('授权本场')
  assert(button('开始赛前准备').props.disabled)
  await click('同意本局使用低墙')
  await click('开始赛前准备')
  const job={provider,id:'job',attempt:0,source:mode,version:0,usage:{total:0,phases:[],pending:0,ceiling:300000}}
  const respond=async(op,state,total)=>{
    const req=pending.shift()
    assert.equal(req.op,op)
    assert.equal(req.b.provider,provider);assert.equal(req.b.apiKey,'fixture-key')
    if(op==='start'){assert.equal(req.b.mode,mode);assert.equal(req.b.deploymentRecordKey,'b');assert.equal(req.b.acceptLowWalls,true)}
    job.state=state;job.usage.total=total;job.version++
    await act(async()=>req.answer({job:structuredClone(job),match:state==='launched'?{}:undefined}))
  }
  if(mode==='agent'){
    await respond('start','army',0)
    assert(texts().includes('Agent 正在写表'))
    await respond('next','plan',80)
    assert(texts().includes('80 Tokens'))
  }else await respond('start','plan',0)
  assert(texts().includes('正在生成对抗 Plan'))
  await respond('next','ready',170)
  assert(texts().includes('170 Tokens'))
  assert(texts().includes('军表和计划已就绪'))
  await respond('launch','launched',170)
  assert(entered)
  assert.equal(storage.size,0)
  assert.equal(pending.length,0)
  await act(async()=>root.unmount())
  console.log(mode,'credential gate, visible progress, tokens and handoff OK')
}
data.library.user.id='eligible'
await act(async()=>{root=create(React.createElement(Preparation,{setup}))})
for(const b of ['碎墙岔口','坚守阵地','Base A'])await click(b)
assert(texts().includes('已关联账号 DeepSeek'))
assert(!root.root.findAllByType('TextInput').some(n=>n.props.secureTextEntry))
assert(button('开始赛前准备').props.disabled)
await click('授权本场')
await click('开始赛前准备')
const linked=pending.shift()
assert(linked.b.accountKey&&linked.b.consent&&!linked.b.apiKey&&!linked.b.remember)
await act(async()=>root.unmount())
console.log('Bound account explicit consent, no user key or remember OK')
