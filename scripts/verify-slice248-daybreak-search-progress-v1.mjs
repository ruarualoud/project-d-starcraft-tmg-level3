// Concrete r375 loop regression. Inject only repeated Native rejection/Provider
// boundary in an isolated decision copy; no real call, original room or ledger write.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';import {gunzipSync} from 'node:zlib';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {searchStarcraftTmgLegalFormationOptionsV1 as search,STARCRAFT_TMG_LEGAL_FORMATION_SEARCH_VERSION as version} from '../packages/online-agent-session/legal-formation-search-v1.mjs';
import {createStarcraftTmgLiveFlashDecisionPortV1 as makePort,projectStarcraftTmgSubmittedPlanningV1 as project,classifyStarcraftTmgPlacementSearchProgressV1 as progress} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
const [dir,out]=process.argv.slice(2);let db,roomDb;const report={status:'running',checks:[],modelCalls:0,originalWrites:0,injectedFailures:true};
try{
 const priv=JSON.parse(await fs.readFile(dir+'/runner-private.json','utf8'));
 db=new DatabaseSync(dir+'/seats/player2/provider/live-decisions.sqlite',{readOnly:true});
 const raw=db.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json;
 const wrap=JSON.parse(raw),buf=Buffer.from(wrap.payload,'base64'),header=buf.subarray(0,10),ix=[];
 for(let i=0;(i=buf.indexOf(header,i))!==-1;i+=10)ix.push(i);
 let record=JSON.parse(gunzipSync(buf.subarray(0,ix[1])).toString()+gunzipSync(buf.subarray(ix.at(-2),ix.at(-1))).toString()+gunzipSync(buf.subarray(ix.at(-1))).toString());
 const original=Object.values(record.decisions).at(-1),choice=structuredClone(original),a=choice.authority;
 roomDb=new DatabaseSync(dir+'/room.sqlite',{readOnly:true});const row=roomDb.prepare('SELECT room_id,aggregate_cipher FROM sc_rooms').get();
 const state=createStarcraftTmgPrivatePayloadCodec({key:priv.storeEncryptionKeyBase64,keyId:'ticket23-slice248-room-store-'+dir.split('/').at(-1),trustLevel:'development_persistent'}).decode(row.aggregate_cipher,'room:'+row.room_id+':aggregate').envelope.state;
 const previous=structuredClone(choice.placementSearchFailures.at(-1)),request={queryKind:previous.queryKind,arguments:structuredClone(previous.arguments)};
 const domain=choice.actionIndex.find(e=>e.id===request.arguments.domainId).action;
 const capture=new Set();
 const result=search({state,domain,request:request.arguments,instantiate:(_s,_d,parameters)=>{capture.add(hash(parameters));throw Error('SELECTED_SPATIAL_PATH_MODEL_COLLISION');}});
 assert(result.optionCount===0&&capture.size>0);
 assert.equal(result.searchCoverage.attemptedGeometrySetHash,hash({solverVersion:version,domainId:domain.domainId,parameterHashes:[...capture].sort()}));
 const changed=structuredClone(request);changed.arguments.preferredAnchor.xMilliInches+=777;
 changed.arguments.formationObjectives[0].weight=4;
 const result2=search({state,domain,request:changed.arguments,instantiate:()=>{throw Error('SELECTED_SPATIAL_PATH_MODEL_COLLISION');}});
 assert.equal(result2.searchCoverage.attemptedGeometrySetHash,result.searchCoverage.attemptedGeometrySetHash);
 const receipt={...structuredClone(previous.receipt),repairContext:{...structuredClone(previous.receipt.repairContext),searchCoverage:result.searchCoverage}};
 previous.receipt=structuredClone(receipt);previous.solverVersion=version;choice.placementSearchFailures.push(previous);
 assert(progress(choice,changed,receipt).repeatedGeometry);
 const novel=structuredClone(receipt);novel.repairContext.searchCoverage.attemptedGeometrySetHash=hash({differentNativeGeometry:true});assert(!progress(choice,changed,novel).repeatedGeometry);
 const otherState=structuredClone(receipt);otherState.authority.stateHash=hash({differentState:true});assert(!progress(choice,changed,otherState).repeatedGeometry);
 report.checks.push('Actual r375 generator emits identical candidate geometry for different anchors/weights; Native-parameter digest matches captured inputs. Different geometry/state is not suppressed.');
 report.uniqueGeometryCount=capture.size;report.attemptedCount=result.attemptedCandidateCount;
 const input={scope:record.scope,planState:{plan:choice.currentPlan},roomProjection:{room:{roomId:a.roomId,stateRevision:a.stateRevision,stateHash:a.stateHash},matchBinding:{bindingHash:a.matchBindingHash},viewer:{seatKey:a.seatKey},state:{phase:'assault',round:5,pieces:[],terrain:[],markers:[]}},
 legalSpace:{roomId:a.roomId,matchBindingHash:a.matchBindingHash,stateRevision:a.stateRevision,stateHash:a.stateHash,legalSpaceHash:a.legalSpaceHash,actions:[]},
 spatialActionSpace:{authority:{stateRevision:a.stateRevision,stateHash:a.stateHash,legalSpaceHash:a.legalSpaceHash},actionSpaceHash:a.spatialActionSpaceHash,finiteActions:[],parameterDomains:choice.actionIndex.map(e=>e.action)},
 spatialObservation:{observationHash:a.spatialObservationHash,units:[],offTableUnits:[],terrain:[]}};
 const plannerKey=[...choice.attemptKeys].reverse().find(k=>choice.attempts[k].status==='completed'&&choice.attempts[k].stage==='planning');
 const planning=project(choice.attempts[plannerKey].safeOutput,input);assert(planning.formationSearchRequest);
 planning.formationSearchRequest.preferredAnchor=changed.arguments.preferredAnchor;planning.formationSearchRequest.formationObjectives=changed.arguments.formationObjectives;
 // Explicit fault-injection boundary: paid semantic Planner output just accepted,
 // before Host query; original history remains in original store untouched.
 choice.status='generating';choice.stage='action';choice.plannerResult=planning;choice.completedDecision=null;choice.completedAt=null;
 choice.attemptKeys=choice.attemptKeys.slice(0,choice.attemptKeys.indexOf(plannerKey)+1);choice.processedAttemptKeys=[...choice.attemptKeys];
 choice.attempts=Object.fromEntries(choice.attemptKeys.map(k=>[k,original.attempts[k]]));
 record.decisions={[choice.choiceKey]:choice};const usage=structuredClone(record.usage);let queries=0;
 const options={profileCandidates:[record.selectedProfile],providerInteractionMode:record.providerInteractionMode,
 providerSupervisor:{readState:async()=>({ok:true}),sendTurn:async()=>{throw Error('STALL_MUST_NOT_CALL_PROVIDER');}},
 promptArtifactStore:{put:()=>{throw Error('STALL_MUST_NOT_REQUEST_PROMPT');},release(){}},profileAvailabilityPort:{check:async()=>({ok:true})},strategySkillPort:{resolve:async()=>({ok:true})},
 spatialQueryPort:{query:async({request:req})=>{queries++;assert.equal(req.arguments.preferredAnchor.xMilliInches,changed.arguments.preferredAnchor.xMilliInches);return receipt;}},
 store:{load:async()=>record,commit:async(key,expected,next)=>{assert.equal(expected,record.revision);record=next;return{ok:true,revision:record.revision};}}};
 const decision=await makePort(options).decide(input);report.decision={ok:decision.ok,reason:decision.reason};
 assert.equal(queries,1);assert.equal(decision.ok,false);assert.equal(record.decisions[choice.choiceKey].status,'provider_output_invalid');
 assert(record.decisions[choice.choiceKey].warnings.includes('HOST_PLACEMENT_SEARCH_NO_NEW_GEOMETRY_REQUIRES_ENGINEERING'));
 assert.equal(record.decisions[choice.choiceKey].placementSearchFailures.length,choice.placementSearchFailures.length+1);
 assert.deepEqual(record.usage,usage);
 record=JSON.parse(JSON.stringify(record));await makePort({...options,spatialQueryPort:{query:async()=>{throw Error('COLD_STALL_MUST_NOT_QUERY');}}}).decide(input);
 assert.equal(queries,1);assert.equal(db.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json,raw);
 assert.equal(roomDb.prepare('SELECT aggregate_cipher FROM sc_rooms').get().aggregate_cipher,row.aggregate_cipher);
 report.checks.push('Outer decide saves new failed receipt and stops before another Provider call; cold recovery does not rerun search, alter source or fees. Unknown is not a Rules failure proof.');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.split('\n').slice(0,5)};process.exitCode=1;}
finally{db?.close();roomDb?.close();await fs.writeFile(out,JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
