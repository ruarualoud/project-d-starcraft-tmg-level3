import fs from 'node:fs/promises';import path from 'node:path';import {gzipSync} from 'node:zlib';import assert from 'node:assert/strict';import {checkpoint} from '../wave4-r23-raptor-intervention-20261204/history.mjs';
export async function run(c){const {D,bound,env,hash}=c;const binding=env.matchBinding;
const back=(s,r,orig)=>{s=structuredClone(s);s.gameClock=structuredClone(orig.gameClock);assert.equal(s.log.length,orig.log.length);for(let i=0;i<s.log.length;i++){let e=s.log[i];delete e.wallClock;delete e.createdAt;delete e.occurredAt;e.logicalSequence=orig.log[i].logicalSequence;}return s};
const factory=async(dx,dy,tag)=>{const file=path.join(D,'state',tag+'-state.gz');let state=c.base20.state;const trace=[];
for(const r of c.history){const rev=r.postStateRevision;const side=r.applyingSeatKey;const orig=rev===23?env.state:checkpoint(rev).state;
const menu=bound.enumerate(state,{sideKey:side,matchBinding:binding});let ds=menu.parameterDomains.filter(d=>d.pieceId===r.action.pieceId&&d.actionType===r.action.actionType);
const params=structuredClone(r.proposal.parameters);if(rev===21){params.entryAlongEdgeMilliInches+=dx;for(const p of [...params.path,...params.placements]){p.xMilliInches+=dx;p.yMilliInches+=dy;}}
let action,dom;for(let d of ds){try{const a=bound.instantiate(state,d,params,{matchBinding:binding}).action;if(rev===22&&!JSON.stringify(a).includes('hostile-incubation'))continue;action=a;dom=d;break;}catch(e){console.log('instantiation',tag,rev,e.message.slice(0,140));}}
assert(action,'no matching action '+tag+' '+rev+' '+ds.length);const t=bound.apply(state,action,{postRevision:rev,canonicalPath:null,parameterDomain:dom,matchBinding:binding,chanceReveals:null});assert(t.ok);state=back(t.state,rev,orig);
trace.push({rev,type:action.actionType,unit:action.pieceId});console.log('native branch step',tag,rev);}
await fs.writeFile(file,gzipSync(JSON.stringify(state)),{mode:0o600});return {state,trace,dx,dy};};
c.factory=factory;console.log('native branch factory ready');return 'wait';}
