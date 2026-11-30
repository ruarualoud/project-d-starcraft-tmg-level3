import {mkdir,readFile,writeFile,rename,lstat} from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createProductRoomCredentialsV1} from './product-room-credentials-v1.mjs';

const fail=code=>{throw Object.assign(Error(code),{code});};
const seats=['player1','player2'];

// Non-secret provider choice. Keys remain in separate room/seat/provider stores.
export function createProductCompanionChoiceStoreV1(directory) {
  const filename=seat=>{if(!seats.includes(seat))fail('PRODUCT_PLAYER_SEAT_REQUIRED');return path.join(directory,seat+'.json');};
  async function guard(file){try{const s=await lstat(file);if(s.isSymbolicLink()||!s.isFile()||s.size>4096)fail('PRODUCT_PROVIDER_SELECTION_UNREADABLE');}catch(e){if(e.code!=='ENOENT')throw e;}}
  return {
    async read(seat){const file=filename(seat);await guard(file);try{return JSON.parse(await readFile(file,'utf8')).providerType;}catch(e){if(e.code==='ENOENT')return null;throw e;}},
    async write(seat,providerType){
      await mkdir(directory,{recursive:true,mode:0o700});
      const stat=await lstat(directory);if(!stat.isDirectory()||stat.isSymbolicLink())fail('PRODUCT_PROVIDER_SELECTION_UNREADABLE');
      const file=filename(seat);await guard(file);
      const pending=file+'.pending-'+randomUUID();
      await writeFile(pending,JSON.stringify({schema:'product_companion_provider_choice_v1',providerType})+'\n',{flag:'wx',mode:0o600});
      await rename(pending,file);
    },
  };
}

export function createProductCompanionProviderSettingsV1({providers,defaultProviderType,choiceStore}) {
  const descriptors=new Map(providers.map(p=>[p.type,p]));
  if(descriptors.size!==providers.length||!descriptors.has(defaultProviderType))throw Error('PRODUCT_PROVIDER_CONFIGURATION_INVALID');
  const credentials=new Map(providers.map(p=>[p.type,createProductRoomCredentialsV1({credentialStore:p.credentialStore})]));
  const selected=new Map(seats.map(seat=>[seat,defaultProviderType]));
  const errors=new Map(),queues=new Map();
  const validateSeat=seat=>{if(!seats.includes(seat))fail('PRODUCT_PLAYER_SEAT_REQUIRED');};
  const descriptor=type=>{const value=descriptors.get(type);if(!value)fail('PRODUCT_COMPANION_PROVIDER_NOT_APPROVED');return value;};
  const current=seat=>{validateSeat(seat);if(errors.has(seat))fail('PRODUCT_PROVIDER_SELECTION_UNREADABLE');return descriptor(selected.get(seat));};
  function enqueue(seat,fn){validateSeat(seat);const next=(queues.get(seat)||Promise.resolve()).then(fn);queues.set(seat,next.catch(()=>{}));return next;}
  function status(seat){
    validateSeat(seat);const choice=errors.has(seat)?null:descriptor(selected.get(seat));
    return {...(choice?credentials.get(choice.type).status(seat):{configured:false,persisted:false}),
      providerType:choice?.type||null,providerId:choice?.profile.provider||null,model:choice?.profile.model||null,
      savedProviderError:errors.get(seat)||null,
      availableProviders:providers.map(p=>({type:p.type,label:p.label,providerId:p.profile.provider,model:p.profile.model,
        configured:credentials.get(p.type).status(seat).configured,persisted:credentials.get(p.type).status(seat).persisted}))};
  }
  async function selectUnlocked(seat,type){descriptor(type);await choiceStore.write(seat,type);selected.set(seat,type);errors.delete(seat);}
  return {
    status,
    selection:current,
    async restore(){
      await Promise.all([...credentials.values()].map(store=>store.restore()));
      for(const seat of seats){try{const type=await choiceStore.read(seat);if(type!==null){descriptor(type);selected.set(seat,type);}}catch{errors.set(seat,'PRODUCT_PROVIDER_SELECTION_UNREADABLE');}}
    },
    select(seat,type){return enqueue(seat,async()=>{await selectUnlocked(seat,type);return status(seat);});},
    replace(seat,key,{remember=false,providerType}={}){
      return enqueue(seat,async()=>{
        const choice=providerType!==undefined?descriptor(providerType):current(seat);
        if(key!==null&&choice.profile.provider==='openai-api-direct'&&(typeof key!=='string'||!/^sk-[A-Za-z0-9_-]{16,}$/.test(key.trim())))fail('PRODUCT_OPENAI_API_KEY_REQUIRED');
        await credentials.get(choice.type).replace(seat,key,{remember});
        if(providerType!==undefined)await selectUnlocked(seat,providerType);
        return status(seat);
      });
    },
    use(seat,kind,factory,operation){
      if(kind!=='companion')fail('PRODUCT_COMPANION_CREDENTIAL_PURPOSE_REQUIRED');
      const choice=current(seat);
      return credentials.get(choice.type).use(seat,kind,ingress=>factory(ingress,choice),operation);
    },
    async close(){await Promise.all([...queues.values()]);await Promise.all([...credentials.values()].map(store=>store.close()));},
  };
}
