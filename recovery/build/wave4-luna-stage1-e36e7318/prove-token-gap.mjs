import fs from 'node:fs';import assert from 'node:assert/strict';
import {createStarcraftTmgPlayerSpatialObservationV1 as observe} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/online-agent-session/player-spatial-observation-v1.mjs';
import {projectStarcraftTmgViewerStateShapeV3 as viewer} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/client-domain/viewer-projection-v3.mjs';
const read=x=>JSON.parse(fs.readFileSync(x));const actual=read('token-state.public.json'),pid=actual.tokens[0];
const file=fs.readdirSync('../rooms/authored-6566d3efeddae8554fd77568557bb0e7b629223c/player1').find(x=>x.startsWith('1f1ab7c4')&&x.endsWith('.prompt.json'));const a=read('../rooms/authored-6566d3efeddae8554fd77568557bb0e7b629223c/player1/'+file);
const n=Object.fromEntries(a.nodes.map(x=>[x.nodeId,x.content]));const obs=n['current-spatial-observation'];const projected=obs.tokens.find(t=>t.objectId===pid.tokenId);
assert.equal(obs.authority.stateHash,actual.hash);assert.equal(projected.footprint,null);assert.equal(projected.geometryStatus,'unknown');
const test=token=>({board:{widthInches:54,heightInches:36,tokens:[token]},round:1,phase:'movement'});
const scope=n['player-room-projection'];
const spatial=state=>observe({roomProjection:{room:scope.room,matchBinding:scope.matchBinding,viewer:scope.viewer,state}}).tokens[0];
const sourceShape=viewer(test(pid)).board.tokens[0];const raw=spatial(test(pid));assert.equal(raw.footprint,null);
const comparison=spatial(test({...pid,shape:'round',diameterInches:pid.baseDiameterInches}));
assert.equal(comparison.geometryStatus,'rules_projected');assert.deepEqual(comparison.footprint.center,{xMilliInches:47772,yMilliInches:10148});assert.equal(comparison.footprint.radiusMilliInches,551);
const p={revision:actual.revision,stateHash:actual.hash,profile:'gpt-5.6-luna',effort:'xhigh',prompt:a.promptArtifactHash,tokenId:pid.tokenId,
authority:{center:pid.coordinate,diameterMm:pid.baseDiameterMm,footprint:pid.rulesFootprint},viewerToken:sourceShape,actualPrompt:projected,
rawReproduction:{geometryStatus:raw.geometryStatus,footprint:raw.footprint},equivalentShapeControl:comparison.footprint,
retainedPriorCoordinatesInMemory:JSON.stringify(n['same-match-memory']).includes('47772')&&JSON.stringify(n['same-match-memory']).includes('10148')};
fs.writeFileSync('token-gap.public.json',JSON.stringify(p,null,2)+'\n');console.log(JSON.stringify({raw:raw.geometryStatus,control:comparison.footprint,publicPosition:sourceShape.coordinate,publicDiameter:sourceShape.baseDiameterMm,priorMemory:p.retainedPriorCoordinatesInMemory}));
