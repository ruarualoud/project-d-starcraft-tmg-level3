import fs from 'node:fs';import z from 'node:zlib';import path from 'node:path';import assert from 'node:assert/strict';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialPhysicalFootprintV1,evaluateOfficialPhysicalFootprintRelationV1} from '../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1,loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});const read=p=>JSON.parse(z.gunzipSync(fs.readFileSync(p)));
const report={checks:[],modelCalls:0,originalWrites:0};
try{
 const {dataset}=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()})});
 const state=read('build/systematic-repair-20261110/terminal-engineering/reserve-window-v2/opened.json.gz');
 const runtime=createOfficialCurrentProductMatchRuntimeV1({state:read('build/systematic-repair-20261110/terminal-engineering/ability-runtime-seed.json.gz'),dataset});
 const legal=runtime.enumerate(state,{sideKey:state.activeSideKey});const domains=legal.parameterDomains.filter(d=>d.sourceDomain?.effectKind==='reserve_indicator_deploy');assert.equal(domains.length,4);
 const marker=state.board.markers.find(m=>m.markerId===domains[0].sourceDomain.sourceInstanceId);
 const blocker=state.pieces.find(p=>p.id==='player2-omega-worm').models[0];
 const footprint=(m,point)=>createOfficialPhysicalFootprintV1({objectId:m.id,kind:'model_base',shape:m.baseShape,center:point||{xMilliInches:Math.round(m.xInches*1000),yMilliInches:Math.round(m.yInches*1000)},widthMilliInches:Math.round(m.baseWidthInches*1000),depthMilliInches:Math.round(m.baseDepthInches*1000),rotationDegrees:m.baseRotationDegrees||0});
 report.units=domains.map(d=>{const piece=state.pieces.find(p=>p.id===d.pieceId);const relations=piece.models.filter(m=>!m.isDestroyed).map(m=>{assert.equal(m.baseShape,'round');return evaluateOfficialPhysicalFootprintRelationV1({left:footprint(m,{xMilliInches:marker.coordinate.x*1000,yMilliInches:marker.coordinate.y*1000}),right:footprint(blocker)});});assert(relations.length&&relations.every(r=>r.overlappingInteriors));return {pieceId:piece.id,allLeadingModelsBlocked:true,blockingModelId:blocker.id};});
 report.checks.push('all_four_units_all_possible_round_leaders_overlap_native_worm_at_required_point');
 const decline=legal.candidates.find(c=>c.actionType==='decline_current_product_round_end_opportunity');assert(decline);const after=runtime.apply(state,decline).state;
 assert.equal(after.pendingBattlefieldAssetOpportunities.length,0);const cleanup=runtime.enumerate(after,{sideKey:after.firstPlayerSideKey}).candidates.find(c=>c.actionType==='resolve_current_product_cleanup_refresh');assert(cleanup);
 const final=runtime.apply(after,cleanup).state;assert.equal(final.currentProductMatchLifecycle.step,'determine_initiative');
 fs.writeFileSync(out+'/after.json.gz',z.gzipSync(JSON.stringify(final)));assert.equal(read(out+'/after.json.gz').currentProductMatchLifecycle.step,'determine_initiative');
 report.checks.push('explicit_decline_cleanup_cold_successor');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
fs.writeFileSync(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
