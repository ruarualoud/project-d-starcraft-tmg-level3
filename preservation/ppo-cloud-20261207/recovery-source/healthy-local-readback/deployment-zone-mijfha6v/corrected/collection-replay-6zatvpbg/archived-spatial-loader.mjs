import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
export async function load(url, context, nextLoad) {
  if (url!=="file:///Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs") return nextLoad(url,context);
  const source=await fs.readFile("/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/official-selected-roster-spatial-action-runtime-v1.mjs.before");
  assert.equal(createHash('sha256').update(source).digest('hex'),"03933dbfd8456b4b8e048bf1655c4bc37d9e3baecbd1a1a28710136c84393de2");
  return {format:'module',source,shortCircuit:true};
}
