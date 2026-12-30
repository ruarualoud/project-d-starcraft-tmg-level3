// Check the actual engineering catalogue, the pinned translations and all shipped panels.
import {readFileSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {textById,sheetById} from './ui/command-zh.ts'
import {unitArt,profileLabel} from './ui/UnitArt.ts'
const [root,out]=process.argv.slice(2).map(p=>resolve(p))
assert(root.startsWith(resolve(import.meta.dirname,'../../build/personal-server-'))&&existsSync(join(root,'.personal-staging')))
assert(out.startsWith(resolve(import.meta.dirname,'../../build/personal-web-')))
const load=p=>import(join(root,'scripts',p+'.mjs'))
const {loadWave4V31FrozenReleaseV1}=await load('support/wave4-v31-frozen-release-v1')
const {projectOfficialProductCatalogueV1}=await import(join(root,'packages/source-data/official-product-catalogue-projection-v1.mjs'))
const {forBattle,MEETING,meetingCandidate}=await load('personal/deployments')
const {missionCards}=await load('personal/missions')
const inputs=await loadWave4V31FrozenReleaseV1(root)
const {dataset,snapshot,context}=inputs,releaseSourceHash=context.manifest.manifestHash
assert.equal(releaseSourceHash,'0adde6a6f9123bc148cba76ad07808f5607fe0794b74a5a6d12286a6ef493aa2')
const scope=new Set(context.resources.armyBuilder.catalogueSelection.selectedRecordKeys)
const {cards:all,units}=projectOfficialProductCatalogueV1({dataset,snapshot,sourceBinding:{releaseSourceHash}})
const active=units.filter(u=>scope.has('army_units:'+u.id))
const pictures=active.map(u=>unitArt(u.id)).filter(Boolean)
assert.equal(pictures.length,45)
for(const art of pictures)for(const path of [art.portrait,art.card]){
 assert(/^\/assets\/client\/battlefield\/wave3\/units\/[a-z_0-9]+(-card)?\.webp$/.test(path))
 assert((await sharp(join(root,path)).metadata()).width>0,path)
}
const profiles=active.flatMap(u=>[u.smallProfile,u.largeProfile]).filter(p=>p?.models&&p.cost)
assert(profiles.some(p=>p.size==='large'))
for(const p of profiles){
 assert(Number.isSafeInteger(p.supply)&&p.supply>=0)
 assert.equal(profileLabel(p,true),p.models+' 模型 · '+p.cost+' 矿 · '+p.supply+' 人口')
}
console.log(pictures.length,'existing portrait/card pairs,',profiles.length,'priced squad profiles')
const cards=all.filter(c=>scope.has('tactical_cards:'+c.id))
const files=JSON.parse(readFileSync(join(out,'release.json'))).files
const proof=JSON.parse(readFileSync(join(out,'../deck-v1/proof.json')))
const sheets=JSON.parse(readFileSync(new URL('./card-sheets.json',import.meta.url)))
const sha=b=>createHash('sha256').update(b).digest('hex')
const expected=new Set()
for(const item of Object.values(sheets))assert.equal(sha(readFileSync(resolve(import.meta.dirname,item.file))),item.sha)
const numbers=x=>(x.match(/\d+/g)||[]).sort()
assert.equal(cards.length,59)
assert.equal(Object.keys(textById).length,cards.length)
let count=0
const source=readFileSync(new URL('./ui/CardFace.tsx',import.meta.url),'utf8')
for(const c of cards){
 const row=textById[c.id]
 assert.equal(row.length,c.boosts.length+1)
 assert(row.every(s=>/[\u4e00-\u9fff]/.test(s)))
 c.boosts.forEach((b,i)=>{
  count++
  assert.deepEqual(numbers(b.description),numbers(row[i+1]),c.id)
  if(/Once per (Game|Round)/.test(b.description))assert(row[i+1].includes('一次'))
  if(/immediately before/i.test(b.description))assert(row[i+1].includes('紧接'))
 })
 if(!sheetById[c.id]){
  assert(source.includes(c.id+":'M"),c.id)
  continue
 }
 expected.add(c.id)
 const {sheet,page}=proof[c.id]
 assert(sheets[sheet].pages[page].includes(c.id))
}
assert.equal(count,113)
assert.equal(expected.size,49)
for(const scale of ['Standard','Skirmish']){
 const deployments=forBattle(inputs,scale)
 if(scale==='Standard')deployments[MEETING]=meetingCandidate(inputs).card
 for(const d of Object.values(deployments))expected.add(d.name.toLowerCase().replaceAll(' ','_'))
 for(const m of Object.values(missionCards(context,scale)))expected.add(m.family+(scale==='Standard'?'_std':'_sk'))
}
assert.equal(expected.size,76)
assert.deepEqual(new Set(Object.keys(proof)),expected)
const layers=[]
for(const [i,id] of [...expected].entries()){
 const key='assets/deck-v1/'+id+'.webp'
 const image=readFileSync(join(out,'served',key))
 assert.equal(sha(image),files[key].new)
 assert.equal(sha(image),proof[id].sha)
 const stats=await sharp(image).stats()
 assert(stats.entropy>1.5,id)
 const input=await sharp(image).resize(114,158,{fit:'contain',background:'#18202a'}).png().toBuffer()
 layers.push({input,top:Math.floor(i/10)*162,left:(i%10)*118})
}
await sharp({create:{width:1180,height:1296,channels:3,background:'#18202a'}}).composite(layers).png().toFile(join(root,'build/deck-proof.png'))
console.log('59 Chinese card names / 113 effects, limits and numbers, 49 supplied command panels, 10 information cards, 27 scenario panels OK')
