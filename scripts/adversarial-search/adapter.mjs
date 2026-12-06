import fs from 'node:fs';
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {canonicalStarcraftTmgJson as canonical} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createNativeContext,read,hash} from './native-context.mjs';

function product(parts){return parts.reduce((rows,[key,values])=>rows.flatMap(row=>values.map(value=>({...row,[key]:value}))),[{}]);}
export function enumerateParameters(schema){
  if(!schema||schema.type!=='object'||!Array.isArray(schema.required))return {values:[],complete:false};
  const parts=[];
  for(const key of schema.required){const rule=schema.properties?.[key]??schema[key];
    if(rule&&Object.hasOwn(rule,'const'))parts.push([key,[rule.const]]);
    else if(rule?.enum)parts.push([key,rule.enum]);
    else if(rule?.type==='array'&&rule.uniqueItems===true&&Array.isArray(rule.items?.enum)&&rule.items.enum.length<=5){
      const allowed=rule.items.enum,minimum=rule.minItems??0,maximum=rule.maxItems??allowed.length,values=[];
      const visit=(row,left)=>{if(row.length>=minimum)values.push(row);if(row.length<maximum)for(const item of left)visit([...row,item],left.filter(v=>v!==item));};
      visit([],allowed);parts.push([key,values]);
    }
    else return {values:[],complete:false};
  }
  if(parts.reduce((n,[,v])=>n*v.length,1)>256)return {values:[],complete:false};
  // Native domains in the admitted response window use required-only exact records.
  const metadata=new Set(['type','required','properties','additionalProperties']);
  const extra=Object.keys(schema).some(k=>!metadata.has(k)&&!schema.required.includes(k)&&schema[k]!==null&&schema[k]!==undefined);
  if(extra||schema.optional?.length||Object.keys(schema.properties||{}).some(k=>!schema.required.includes(k)))return {values:product(parts),complete:false};
  return {values:product(parts),complete:true};
}

export function createHost(options={}){
  const c=createNativeContext(),opening=read('opening.json');
  const base=opening.state,baseHash=hash(base);
  const entryCache=new Map();
  const freeze=value=>{
    if(!value||typeof value!=='object'||Object.isFrozen(value))return value;
    for(const child of Object.values(value))freeze(child);return Object.freeze(value);
  };
  // Lossless JSON delta, not an abstraction: compare EVERY top-level field, retain
  // every changed/added field and deletion, including audit logs and unused rolls.
  // The complete immutable base is frozen by hash and independently loaded by each Host.
  function encode(raw){
    const changes=Object.fromEntries(Object.entries(raw).filter(([k,v])=>!Object.hasOwn(base,k)||!isDeepStrictEqual(v,base[k])));
    return {schema:'starcraft-full-state-delta/v1',baseHash,changes,
      removed:Object.keys(base).filter(k=>!Object.hasOwn(raw,k))};
  }
  function decode(state){
    assert.equal(state.schema,'starcraft-full-state-delta/v1');assert.equal(state.baseHash,baseHash);
    const raw={...structuredClone(base),...structuredClone(state.changes)};
    for(const key of state.removed)delete raw[key];return raw;
  }
  const initialDamage=opening.state.pieces.find(p=>p.id==='defender').damageMarker;
  const goal='first-batch-damage-at-least-two';
  const sourceHash=hash(['adapter-v1',...['adapter.mjs','native-context.mjs'].map(f=>fs.readFileSync(new URL(f,import.meta.url),'utf8'))]);
  const version=hash({sourceHash,nativeSourceClosure:c.sourceClosure.digest,manifest:c.bundle.manifest.manifestHash,runtime:c.runtime.descriptor.runtimeHash,
    geometry:opening.state.officialModelBaseGeometryDataBundle.bundleHash,map:hash(opening.state.board),opening:hash(opening.state),goal});
  function value(encoded){const state=decode(encoded);
    const target=state.pieces.find(p=>p.id==='defender');
    if(target.damageMarker-initialDamage>=2||target.isDestroyed)return 1;
    // The search objective ends at this one Native batch's settlement, not the match winner.
    if((state.log||[]).slice(opening.state.log.length).some(row=>(row.events||[]).some(e=>
      ['ranged_attack','ranged_attack_resolved','ranged_attack_batch_resolved','ranged_attack_sequence_finished'].includes(e.type))))return 0;
    if(state.gameOver||state.terminal)return 0;
    return null;
  }
  function entries(encoded){
    // Exact same-state query reuse only. The key is the full canonical JSON delta,
    // including the immutable base hash, pending windows, audit data and clock.
    const key=canonical(encoded);
    if(entryCache.has(key))return entryCache.get(key);
    const state=decode(encoded);
    const owner=c.owner(state),space=c.enumerate(state,owner),entries=[];
    let complete=space.legalSpaceComplete===true&&!(space.unsupportedDiagnostics||[]).length;
    for(const candidate of space.candidates.filter(c=>c.isEnabled)){
      const action=c.finite(candidate);entries.push({id:action.actionType+':'+hash(action),action,proposal:{kind:'finite'},label:action.actionType});
    }
    for(const domain of space.parameterDomains){
      const params=enumerateParameters(domain.parameterSchema);complete&&=params.complete;
      for(const parameters of params.values){
        // Any rejected supplied tuple remains a recorded engine rejection; it is never an action.
        const action=c.runtime.instantiate(state,domain,parameters,{matchBinding:c.matchBinding}).action;
        entries.push({id:action.actionType+':'+hash(action),action,domain,parameters,
          label:[action.actionType,domain.definitionId??domain.sourceDomain?.definitionId,JSON.stringify(parameters)].filter(Boolean).join(' ')});
      }
    }
    assert.equal(new Set(entries.map(e=>e.id)).size,entries.length);
    const result=freeze({entries,complete,owner,space});
    entryCache.set(key,result);return result;
  }
  function selected(state,id){const found=entries(state).entries.find(e=>e.id===id);assert.ok(found,'Native legal action not found: '+id);return found;}
  function menu(state){const m=entries(state);let actions=m.entries.map(e=>e.id),complete=m.complete;
    if(options.hideResponse){const omitted=m.entries.find(e=>e.label.includes('shield-overcharge'));if(omitted){actions=actions.filter(id=>id!==omitted.id);complete=false;}}
    return {actions,complete};}
  function chance(state,id){const action=selected(state,id).action,spec=action.chance;
    if(!spec||spec.count===0)return {total:1,outcomes:[{id:'deterministic',weight:1}]};
    assert.equal(spec.kind,'fixed_roll_sequence');assert.equal(spec.faces,6);
    const total=6**spec.count;assert.ok(Number.isSafeInteger(total)&&total>0);
    if(spec.count>3)return {total,outcomes:[]};
    let vectors=[[]];for(let i=0;i<spec.count;i++)vectors=vectors.flatMap(v=>[1,2,3,4,5,6].map(d=>[...v,d]));
    let outcomes=vectors.map(v=>({id:'dice:'+v.join(','),weight:1}));
    if(options.hideChance&&outcomes.length>1)outcomes=outcomes.slice(1);
    return {total,outcomes};
  }
  function apply(state,id,outcome){const entry=selected(state,id);
    const spec=chance(state,id);assert.ok(spec.outcomes.some(o=>o.id===outcome),'Illegal conditional outcome');
    const rolls=outcome==='deterministic'?[]:outcome.slice(5).split(',').map(Number);
    const result=c.step(decode(state),entry.action,rolls),encoded=encode(result.state);
    assert.deepEqual(decode(JSON.parse(JSON.stringify(encoded))),result.state,'Full Native state delta lost data');
    return {state:encoded,event:result.event};
  }
  // Reverse candidates are instantiated from real Native forward states. No rule is inverted in this adapter.
  const reverse=read('reverse-links.json');
  function matches(state,obligation){return obligation===goal?value(state)===1:reverse.predicates[obligation]?.includes(hash(state))===true;}
  return {version,perspective:'player1',opponent:'player2',goal,openings:()=>[{id:opening.id,state:encode(base)}],
    terminal:value,owner:state=>c.owner(decode(state)),menu,chance,apply,matches,regress:after=>reverse.links.filter(l=>l.after===after).map(({before,action})=>({before,action})),
    native:c,entries,inspectAction:selected,encode,decode,
    binding:{manifestHash:c.bundle.manifest.manifestHash,runtimeHash:c.runtime.descriptor.runtimeHash,
      nativeSourceClosure:c.sourceClosure.digest,sourceHash,fullStateBaseHash:baseHash}};
}
