// Static content only. Never share a writable inode with an input or another release.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const digest=b=>require('node:crypto').createHash('sha256').update(b).digest('hex')
function writer(output){
  const byHash=new Map()
  const root=path.dirname(output)
  for(const name of fs.readdirSync(root).filter(n=>/^expo-public-[\da-zA-Z]{6}$/.test(n))){
    const base=path.join(root,name),manifest=path.join(base,'release.json')
    if(path.resolve(base)===path.resolve(output)||!fs.existsSync(manifest)||fs.lstatSync(base).isSymbolicLink())continue
    const data=JSON.parse(fs.readFileSync(manifest))
    for(const [rel,row] of Object.entries(data.files||{})){
      if(!/^[\w./@()-]+$/.test(rel)||rel.includes('..')||path.isAbsolute(rel)||!row.new)continue
      byHash.set(row.new,path.join(base,'served',rel))
    }
  }
  let count=0,size=0
  function write(file,bytes,raw){
    const hash=digest(bytes)
    for(const src of new Set([byHash.get(hash),raw])){
      if(!src||!fs.existsSync(src)||!fs.lstatSync(src).isFile()||fs.realpathSync(src)!==path.resolve(src))continue
      const before=fs.statSync(src)
      if(before.size!==Buffer.byteLength(bytes)||before.dev!==fs.statSync(path.dirname(file)).dev||
        digest(fs.readFileSync(src))!==hash)continue
      assert(!fs.existsSync(file))
      if(process.platform==='darwin')require('node:child_process').execFileSync('/bin/cp',['-c','-n',path.resolve(src),path.resolve(file)])
      else fs.copyFileSync(src,file,fs.constants.COPYFILE_EXCL|fs.constants.COPYFILE_FICLONE)
      assert.notEqual(fs.statSync(file).ino,before.ino)
      assert.equal(digest(fs.readFileSync(file)),hash)
      count++;size+=before.size
      return
    }
    fs.writeFileSync(file,bytes,{flag:'wx'})
    byHash.set(hash,file)
  }
  write.report=()=>console.log('Static assets reused by digest',count,size)
  return write
}
function install(folder){
  const target=path.join(folder,'assemble.cjs')
  const text=fs.readFileSync(target,'utf8')
  const key="fs.writeFileSync(out,bytes,{flag:'wx'});"
  assert.equal(text.split(key).length,2)
  const result=text.replace(key,'staticWrite(out,bytes,path.join(raw,name));')
    .replace('function assemble(raw,output,previous) {',"$&\n  const staticWrite=require('./static-clone.cjs').writer(output);")
    .replace("fs.writeFileSync(path.join(output,'release.json')","staticWrite.report();\n  $&")
  assert(result.includes('const staticWrite=')&&result.includes('staticWrite.report();'))
  fs.copyFileSync(__filename,path.join(folder,'static-clone.cjs'))
  return result
}
if(require.main===module){
  const folder=path.resolve(process.argv[2])
  assert(/^personal-web-\w{6}$/.test(path.basename(path.resolve(folder,'../..'))))
  fs.writeFileSync(path.join(folder,'assemble-static.cjs'),install(folder))
}
module.exports={writer,install}
