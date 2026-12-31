import {AsyncLocalStorage} from 'node:async_hooks'
import {grantStore} from './grant.mjs'
import {createProductRoomCredentialsV1} from '../../packages/secure-provider-runtime/product-room-credentials-v1.mjs'

// Scope a project-funded call to its authenticated HTTP request. Never install
// the project credential into the seat's normal cache or persisted key store.
export function seatCompanion({directory,ai,keys,grant=grantStore(directory)}){
  const scope=new AsyncLocalStorage()
  const eligible=(seat,uid)=>{
    if(ai||!uid)return
    const s=keys.status(seat)
    if(s.providerType==='deepseek'&&!s.configured&&!s.changing&&!s.savedProviderError&&!s.savedCredentialError)return grant.read(uid)
  }
  const denied=()=>({ok:false,reason:'ACCOUNT_KEY_DENIED'})
  return {
    status(seat,headers,status){
      if(!eligible(seat,headers['x-pd-library-owner']))return status
      return {...status,accountGrant:true,configured:true,persisted:false,requiresReentryAfterServerRestart:false}
    },
    run(headers,path,fn){
      if(ai)return fn()
      const ctx={owner:headers['x-pd-library-owner'],authorized:headers['x-pd-companion-billing']==='deepseek-project'&&/\/(turns|continue)$/.test(path)}
      return scope.run(ctx,fn)
    },
    async use(seat,kind,factory,send){
      const request=scope.getStore()
      if(ai)return keys.use(seat,kind,factory,send)
      if(!request?.authorized){
        if(eligible(seat,request?.owner))return denied()
        return keys.use(seat,kind,factory,send)
      }
      const choice=keys.selection(seat)
      const secret=eligible(seat,request.owner)
      if(!secret||choice?.type!=='deepseek'||kind!=='companion')return denied()
      const ephemeral=createProductRoomCredentialsV1()
      try{
        await ephemeral.replace(seat,secret)
        return await ephemeral.use(seat,kind,ingress=>factory(ingress,choice),send)
      }finally{await ephemeral.close()}
    }
  }
}
