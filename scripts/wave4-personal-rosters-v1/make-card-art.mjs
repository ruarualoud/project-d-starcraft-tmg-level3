// Render individual panels of the project's existing print-and-play PDFs.
// Layout units below are 42 dpi proof coordinates. No fetching or guessed art.
import {readFileSync,mkdirSync,writeFileSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import staticClone from './static-clone.cjs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const sheets=JSON.parse(readFileSync(new URL('./card-sheets.json',import.meta.url)))
const web=resolve(process.argv[2]),output=process.argv[3]&&resolve(process.argv[3])
assert(web.startsWith(resolve(import.meta.dirname,'../../build/personal-web-'))&&existsSync(join(web,'.personal-staging')))
const dir=join(web,'build','deck-v1')
mkdirSync(dir,{recursive:true})
const sha=b=>createHash('sha256').update(b).digest('hex')
const proof={},seen=new Set()
function page(sheet,n,scale=3){
 const src=sheets[sheet],file=resolve(import.meta.dirname,src.file)
 assert.equal(sha(readFileSync(file)),src.sha)
 const bytes=execFileSync('pdftoppm',['-f',String(n),'-l',String(n),'-singlefile','-r',String(scale*42),'-png',file],{maxBuffer:40000000,stdio:['ignore','pipe','ignore']})
 return {bytes,scale,sheet,n}
}
async function panel(key,src,x,y,w,h,turn=0){
 const {scale,sheet,n}=src
 assert(!seen.has(key));seen.add(key)
 const [left,top,width,height]=[x,y,w,h].map(t=>Math.round(t*scale))
 const data=await sharp(src.bytes).extract({left,top,width,height}).rotate(turn).webp({quality:84}).toBuffer()
 writeFileSync(join(dir,key+'.webp'),data)
 proof[key]={sheet,page:n,rect:[x,y,w,h],dpi:scale*42,turn,sha:sha(data)}
}
if(!output){
 for(const [sheet,src] of Object.entries(sheets))for(const [n,ids] of Object.entries(src.pages)){
  const pageData=page(sheet,n)
  for(const [i,id] of ids.entries()){
   if(!id)continue
   // Art half only. Old printed card backs can contain outdated rules.
   await panel(id,pageData,i>1?174:28,i%2?47:255,145,104,90)
  }
  if(sheet==='p2'||sheet==='t3'){
   await panel(sheet==='p2'?'meeting_engagment':'one_bridge_too_close',pageData,28,361,145,104)
   if(sheet==='t3')await panel('power_lines',pageData,28,257,145,104,180)
  }
 }
 const pairs=[['t1',11,['supply_drop','hold_position']],['t1',12,['frontlines','gather_the_resources']],['t1',13,['divide_and_conquer']],['p2',5,['artefact_hunt']],['t3',9,['fire_in_the_sky']]]
 for(const [sheet,n,items] of pairs){
  const data=page(sheet,n,5)
  for(const [i,id] of items.entries())for(const small of [false,true]){
   const top=sheet==='t1'?(n===13?44:58+i*199):58
   await panel(id+(small?'_sk':'_std'),data,small?174:58,top,115,198)
  }
  if(n===13){
   for(const [i,k] of ['gauntlet','typhoon','abandoned_camp','agria_valley'].entries())
    await panel(k,data,i%2?174:28,i>=2?254:358,145,104,i>=2?180:0)
  }
 }
 const last=page('t1',14,4)
 for(const [i,k] of ['acropolis','proving_grounds','dirt_side','frontier','breach','char_plains'].entries())
  await panel(k,last,i===1||i===3?174:28,[152,152,48,48,360,256][i],145,104,[2,3,5].includes(i)?180:0)
 writeFileSync(join(dir,'proof.json'),JSON.stringify(proof,null,2)+'\n')
 console.log('PDF proofs',Object.keys(proof).length)
}else{
 assert(output.startsWith(join(web,'build/expo-public-')))
 const file=join(output,'release.json'),release=JSON.parse(readFileSync(file))
 const rows=JSON.parse(readFileSync(join(dir,'proof.json')))
 assert.equal(Object.keys(rows).length,76)
 const prefix='assets/deck-v1/'
 mkdirSync(join(output,'served',prefix),{recursive:true})
 let bytes=0
 const put=staticClone.writer(output)
 for(const [id,row] of Object.entries(rows)){
  assert(/^[a-z0-9_]+$/.test(id))
  const data=readFileSync(join(dir,id+'.webp')),name=prefix+id+'.webp'
  assert.equal(sha(data),row.sha)
  put(join(output,'served',name),data,join(dir,id+'.webp'))
  release.files[name]={new:row.sha}
  bytes+=data.length
 }
 writeFileSync(file,JSON.stringify(release,null,2)+'\n')
 console.log('Installed',Object.keys(rows).length,bytes)
 put.report()
}
