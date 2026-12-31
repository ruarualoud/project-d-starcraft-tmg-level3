import {strict as assert} from 'node:assert'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
const app=resolve(process.argv[2],'apps/starcraft-tmg-expo')
const local=createRequire(app+'/package.json')
const ts=local('typescript')
const react=local('react')
function load(file,modules={}){
 const src=readFileSync(resolve(app,file),'utf8')
 const code=ts.transpileModule(src,{compilerOptions:{
   target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React,module:ts.ModuleKind.CommonJS,esModuleInterop:true
 }}).outputText
 const output={}
 new Function('exports','require',code)(output,id=>{assert(Object.hasOwn(modules,id),id);return modules[id]})
 return output
}
const geo=load('components/battlefield/table-geometry.ts',{'../../assets/data/official-product-catalogue-v1.json':{units:[]}})
const {describe,terrainAt,Contact,Field}=load('personal/Visibility.tsx',{
 'react':{...react,useMemo:f=>f()},'react-native':{},'react-native-svg':{},'@/components/battlefield/table-geometry':geo
})
const wall={id:'wall',terrainKind:'wall',xMilliInches:7000,yMilliInches:4000,widthMilliInches:400,depthMilliInches:4000,terrainSize:2}
const a={...geo.pt(2000,4000),id:'r',pieceId:'r'},b=geo.pt(11400,4000)
const pair={sourceId:'r',from:2,to:3,visible:true,cover:{id:'wall',kind:'wall',effective:2},reason:'clear'}
const args={a,b,pair,terrain:[wall],scale:60}
assert.equal(Contact(args).props.id,'pd-passed')
assert.match(describe(pair),/S2 → 墙体 S2 → S3.*低于目标/)
assert.match(describe({...pair,from:3,to:2}),/低于观察者/)
assert.equal(Contact({...args,pair:{...pair,visible:false,reason:'source_near'}}).props.id,'pd-blocked')
assert.match(describe({...pair,visible:false,reason:'source_near'}),/观察者距直接掩护/)
assert.match(describe({...pair,reason:'opening'}),/开口/)
assert.match(describe({...pair,reason:'close'}),/近距离/)
assert.equal(describe({...pair,visible:null}),'')
assert.equal(Contact({...args,pair:undefined}),null)
assert.equal(Contact({...args,pair:undefined,exact:{visible:false,blockingTerrainIds:['wall']}}).props.id,'pd-blocked')
assert.equal(terrainAt([{...wall,rotationDegrees:90}],geo.pt(5690,4000))?.id,'wall')
assert.equal(terrainAt([wall],geo.pt(5690,4000)),undefined)
const tiles=[{...wall,footprintCells:[{minXMilliInches:9000,maxXMilliInches:10000,minYMilliInches:3000,maxYMilliInches:4000}]}]
assert(!terrainAt(tiles,wall))
assert(terrainAt(tiles,geo.pt(9400,3100)))
const field=goal=>Field({o:{w:15000,h:10000,terrain:[wall]},sources:[a],mode:1,report:{pairs:[pair]},goal})
assert.equal(field(0),null)
const edge=goal=>field(goal).props.children[0].props.children[0].props.children.props.points.split(' ')[0].split(',').map(Number)
assert.equal(edge(2)[0],6800)
assert(edge(3)[0]>11400)
console.log('LOS verdicts, terrain highlights, effective sizes, rotated walls, split footprints and field toggle OK')
