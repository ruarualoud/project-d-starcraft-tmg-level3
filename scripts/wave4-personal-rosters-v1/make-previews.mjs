import {getOfficialPremadeMapRoomSeedV1} from '../../packages/product-composition/official-premade-map-room-source-v1.mjs'
import {resolve,join} from 'node:path'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import staticClone from './static-clone.cjs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const root=resolve(process.argv[2]),out=resolve(process.argv[3])
assert(root.startsWith(resolve(import.meta.dirname,'../../build/personal-server-')))
assert(out.startsWith(resolve(import.meta.dirname,'../../build/personal-web-')))
const sha=b=>createHash('sha256').update(b).digest('hex')
const file=join(out,'release.json'),release=JSON.parse(readFileSync(file))
const dir='assets/field-v1/'
mkdirSync(join(out,'served',dir),{recursive:true})
let total=0
const put=staticClone.writer(out)
for(const [mode,n] of [['skirmish-d3-',3],['standard-d6-',6]])for(let i=1;i<=n;i++){
 const id=mode+i,map=getOfficialPremadeMapRoomSeedV1(id)
 const bytes=readFileSync(join(root,'assets/client/battlefield/maps',id+'.png'))
 assert.equal(sha(bytes),map.artSha256)
 assert.equal(map.printedPage,(n===3?121:115)+i)
 const data=await sharp(bytes).resize({width:560,withoutEnlargement:true}).webp({quality:80}).toBuffer()
 const name=dir+id+'.webp'
 put(join(out,'served',name),data)
 release.files[name]={new:sha(data)}
 total+=data.length
}
put.report()
writeFileSync(file,JSON.stringify(release,null,2)+'\n')
console.log('9 source-verified previews',total)
