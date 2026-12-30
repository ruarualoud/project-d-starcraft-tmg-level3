// The account grant is independent of the public name, the game seat and the client.
import {createHmac} from 'node:crypto'
import {readFileSync,lstatSync,existsSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createStarcraftTmgPrivatePayloadCodec} from '../../packages/room-store/room-store-v1.mjs'
import {digest,requireValue} from './vault.mjs'

const domain='personal-deepseek-v1'
export function grantStore(directory){
  const file=join(directory,'admin-deepseek.sealed')
  const codec=()=>{
    const seed=readFileSync(join(directory,'web-seat.private.key'))
    try{
      return createStarcraftTmgPrivatePayloadCodec({
        key:createHmac('sha256',seed).update(domain).digest(),keyId:domain,trustLevel:'development_persistent'})
    }finally{seed.fill(0)}
  }
  function read(uid){
    if(!uid||!existsSync(file))return
    try{
      const stat=lstatSync(file)
      if(!stat.isFile()||(stat.mode&0o077)||stat.size>8192)return
      const v=JSON.parse(readFileSync(file,'utf8'))
      if(v.account!==digest(uid))return
      const value=codec().decode(v.sealed,domain+'/'+v.account)
      if(value.account===v.account&&value.provider==='deepseek')return value.apiKey
    }catch{return}
  }
  return {read,provision(uid,apiKey){
    requireValue(/^[0-9a-f-]{36}$/.test(uid)&&/^[!-~]{8,512}$/.test(apiKey)&&!apiKey.startsWith('PD-'))
    const account=digest(uid)
    const sealed=codec().encode({account,provider:'deepseek',apiKey},domain+'/'+account)
    writeFileSync(file,JSON.stringify({account,sealed}),{flag:'wx',mode:0o600})
    requireValue(read(uid)===apiKey,'GRANT_VERIFY_FAILED')
  }}
}
