// One read-only geometric probe of the exact frozen C04 map. No Native action,
// room/Provider, source mutation, replay, or claim about per-round legality.
import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {createOfficialPhysicalFootprintV1 as footprint} from '../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
import {terrainBlocksStarcraftTmgFormationPlacementV1 as blocks} from '../packages/online-agent-session/legal-formation-search-v1.mjs';
import {createStarcraftTmgModelObstacleRoutePlannerV1 as createRouter} from '../packages/online-agent-session/model-obstacle-route-planner-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const saved=JSON.parse(gunzipSync(await fs.readFile(path.join(root,'build/slice272-product-generation-v645-8aBuEV/workspace/laboratory-sources/efbaf6c1b41dda111e5f9d01be82e932b6c1d6ea3c73b58e0c6e07b19fd4a060.json.gz'))));
const state=saved.authority.state,model=state.pieces.find(p=>p.id==='goliath-1').models[0];
const modelBlockers=state.board.terrain.filter(t=>!t.isRemoved&&!t.isDestroyed&&blocks(t)).map(t=>{
  const b=t.footprint;return {kind:'terrain',terrainGroupId:t.terrainGroupId||t.id,
    footprint:footprint({objectId:t.id,kind:'terrain',shape:'rectangle',
      center:{xMilliInches:Math.round((b.minXMilliInches+b.maxXMilliInches)/2),yMilliInches:Math.round((b.minYMilliInches+b.maxYMilliInches)/2)},
      widthMilliInches:b.maxXMilliInches-b.minXMilliInches,depthMilliInches:b.maxYMilliInches-b.minYMilliInches,rotationDegrees:0})};});
const start={xMilliInches:13000,yMilliInches:30575},endpoint={xMilliInches:12000,yMilliInches:24000,elevation:'ground'};
const router=createRouter({start,movingFootprint:footprint({objectId:model.id,kind:'model_base',shape:model.baseShape,center:start,
  widthMilliInches:Math.round(model.baseWidthInches*1000),depthMilliInches:Math.round(model.baseDepthInches*1000),rotationDegrees:0}),
  modelBlockers,battlefieldWidthMilliInches:54000,battlefieldHeightMilliInches:36000});
const results=[7000,21000].map(maxDistanceMilliInches=>({maxDistanceMilliInches,result:router.routeTo({endpoint,maxDistanceMilliInches})}));
const out=await fs.mkdtemp(path.join(root,'build/slice272-c04-retained-route-'));
const report={source:'original_frozen_map_geometry',start,endpoint,results,geometryOnly:true,
  nativeActions:0,providerCalls:0,productionWrites:0,arrivalRoundProven:false,controlProven:false};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
