import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {deflateSync,inflateSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const format='poland-search/root-fields-v1';
export const packFull=value=>deflateSync(JSON.stringify(value),{level:1});
const decode=blob=>JSON.parse(inflateSync(blob));

// Registry roots remain self-contained. A node may reference large fields
// whose serialized values match a specific, verified root byte for byte.
export function searchEnvelopeCodec(registry){
  const bases=new Map();
  function remember(id,blob){
    const root=decode(blob);
    assert.equal(hash([root.matchBindingHash,root.stateHash,root.journalHeadHash]),id);
    assert.equal(hash(root.state),root.stateHash);
    const fields=new Map();
    for(const [key,value] of Object.entries(root.state)){
      const bytes=JSON.stringify(value);
      if(bytes.length>=8192)fields.set(key,bytes);
    }
    const base={id,room:root.roomId,binding:root.matchBindingHash,fields};
    if(bases.size>=3)bases.delete(bases.keys().next().value);
    bases.set(id,base);return base;
  }
  function findBase(env,id){
    if(id&&bases.has(id))return bases.get(id);
    if(!id)for(const base of bases.values())if(base.room===env.roomId&&base.binding===env.matchBindingHash)return base;
    const db=new DatabaseSync(registry,{readOnly:true});
    try{
      db.exec('PRAGMA busy_timeout=12000');
      if(id){
        const row=db.prepare('SELECT envelope FROM root WHERE id=?').get(id);
        assert(row,'Missing referenced search root '+id);return remember(id,row.envelope);
      }
      const candidates=db.prepare('SELECT DISTINCT root FROM job WHERE room=?').all(env.roomId);
      for(const row of candidates){
        const base=bases.get(row.root)??remember(row.root,db.prepare('SELECT envelope FROM root WHERE id=?').get(row.root).envelope);
        if(base.room===env.roomId&&base.binding===env.matchBindingHash)return base;
      }
      return null;
    }finally{db.close();}
  }
  function pack(env){
    if(!env?.state||!env.roomId?.startsWith('poland-r1-equipped'))return packFull(env);
    const base=findBase(env);
    if(!base)return packFull(env);
    const fields=[],state={...env.state};
    for(const [key,original] of base.fields){
      if(Object.hasOwn(state,key)&&JSON.stringify(state[key])===original){
        fields.push(key);state[key]=null;
      }
    }
    return fields.length?packFull({format,root:base.id,fields,envelope:{...env,state}}):packFull(env);
  }
  function unpack(blob){
    const stored=decode(blob);
    if(stored?.format!==format)return stored;
    const {root,fields,envelope}=stored;
    assert(/^[a-f0-9]{64}$/.test(root)&&Array.isArray(fields)&&fields.length>0);
    const base=findBase(envelope,root);
    assert.equal(base.room,envelope.roomId);assert.equal(base.binding,envelope.matchBindingHash);
    for(const key of fields){
      assert(base.fields.has(key)&&Object.hasOwn(envelope.state,key)&&envelope.state[key]===null);
      envelope.state[key]=JSON.parse(base.fields.get(key));
    }
    assert.equal(hash(envelope.state),envelope.stateHash,'Restored search state hash mismatch');
    return envelope;
  }
  return {pack,unpack};
}
