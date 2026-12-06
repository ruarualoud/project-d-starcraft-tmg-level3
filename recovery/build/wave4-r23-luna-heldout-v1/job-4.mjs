import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {run as stage} from './phase.mjs';import {qualify} from './final-geometry.mjs';
import {run as projection} from './project-final.mjs';
export async function run(c){
 const offsets=await c.load(path.join(c.D,'selected-offsets.json')),sentry=await c.load(path.join(c.D,'selected-sentry.json'));
 const old=await c.load(path.resolve(c.D,'../wave4-r23-deployment-reachability-20261204/A-window-witness.json'));
 await projection(c);
 for(const tag of ['Gate','Far']){
  const dir=path.join(c.D,tag);await fs.mkdir(path.join(dir,'state'),{recursive:true});
  if(!c.arms[tag])c.arms[tag]=await c.factory(...offsets[tag],tag);
  await fs.writeFile(path.join(dir,'A-witness.json'),JSON.stringify({ref:'A',unit:old.unit,params:old.params,attacker:old.attacker}));await fs.writeFile(path.join(dir,'B-witness.json'),JSON.stringify(sentry));
  if(!await fs.stat(path.join(c.D,'state',tag+'-complete-input.gz')).then(()=>true,()=>false))await c.prep(tag);
  await stage({...c,D:dir,arms:{Gate:c.arms[tag]}});
  await qualify(c,tag);
 }
 return 'done';
}
