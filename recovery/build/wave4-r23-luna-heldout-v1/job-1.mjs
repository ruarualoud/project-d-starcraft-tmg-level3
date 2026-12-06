import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import path from 'node:path';
import {run as history} from '../wave4-r23-deployment-reachability-20261204/probe-1.mjs';
import {run as factory} from '../wave4-r23-deployment-reachability-20261204/probe-2.mjs';
import {run as projector} from './project.mjs';
export async function run(c){
 await history(c);await factory(c);
 const offsets=await c.load(path.join(c.D,'selected-offsets.json'));c.arms={};await projector(c);
 for(const tag of ['Gate','Far']){
  const dir=path.join(c.D,tag);await fs.mkdir(path.join(dir,'state'),{recursive:true});
  c.arms[tag]=await c.factory(...offsets[tag],tag);
  for(const ref of ['A','B']){
   const w=await c.load(path.resolve(c.D,'../wave4-r23-deployment-reachability-20261204',ref+'-window-witness.json'));
   const params=structuredClone(w.params);if(ref==='B')Object.assign(params.placements[0],{xMilliInches:20100,yMilliInches:31100});
   await fs.writeFile(path.join(dir,ref+'-witness.json'),JSON.stringify({ref,unit:w.unit,params,attacker:w.attacker}));
  }
  await c.prep(tag);
 }
 console.log('Both fresh inputs projected');
}
