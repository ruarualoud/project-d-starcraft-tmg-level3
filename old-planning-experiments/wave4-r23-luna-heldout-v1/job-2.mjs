import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {run as assault} from '../wave4-r23-deployment-reachability-20261204/probe-8.mjs';
export async function run(c){
 for(const tag of ['Gate','Far']){
  const dir=path.join(c.D,tag);
  assert(c.arms[tag]?.state);
  await assault({...c,D:dir,arms:{Gate:c.arms[tag]}});
 }
 console.log('Four real native assault windows reached');
}
