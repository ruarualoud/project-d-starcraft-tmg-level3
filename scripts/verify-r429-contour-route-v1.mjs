import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createStarcraftTmgModelObstacleRoutePlannerV1 as create} from '../packages/online-agent-session/model-obstacle-route-planner-v1.mjs';
import {createOfficialPhysicalFootprintV1 as footprint, evaluateOfficialSweptPhysicalFootprintCollisionV1 as sweep} from '../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
const [inputFile, output] = process.argv.slice(2);
const input = JSON.parse(await fs.readFile(inputFile, 'utf8'));
const started = performance.now();
const route = create(input).routeTo(input.request);
const result = {status: 'running', elapsedMs: performance.now() - started, route, modelCalls: 0};
try {
  assert.equal(route.status, 'candidate_found', 'region envelope hides an actual contour passage');
  let previous = input.start, length = 0;
  const at = center => footprint({...input.movingFootprint, center});
  for (const point of route.path) {
    for (const blocker of input.modelBlockers) assert.equal(sweep({movingStart:at(previous),movingEnd:at(point),blocker:blocker.footprint}).collides,false);
    length += Math.hypot(point.xMilliInches-previous.xMilliInches,point.yMilliInches-previous.yMilliInches);
    previous = point;
  }
  assert(length <= 9000 + 1, 'actual rolled charge cap, not the router exploration margin');
  result.distance = length;
  result.status = 'passed';
} catch (error) { result.status='failed';result.error=error.message;process.exitCode=1; }
await fs.writeFile(output, JSON.stringify(result,null,2));
console.log(JSON.stringify(result));
