import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {createTicket20DeterministicSkillGuidedDecisionPortV1} from './support/ticket20-human-agent-demo-fixture-v1.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const out=path.resolve(process.argv[2]),mode=process.argv[3],cfg=JSON.parse(await fs.readFile(out+'/input.json','utf8'));let store,branch;
const saved=JSON.parse(await fs.readFile(out+'/saved-receipts.json','utf8'));
const report={mode,status:'running',calls:0,nativeActions:0,realModelCalls:0,checks:[]};const save=()=>fs.writeFile(out+'/'+mode+'.json',JSON.stringify(report,null,2));
try{await save();store=open({filename:out+'/'+mode+'.sqlite'});
 const factory=createSlice249ProductBranchFactoryV1({outputRoot:out+'/'+mode+'-branches',fixtureRoot:await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()}),
 decisionPortFactory:async ctx=>({async decide(req){report.calls++;const rev=req.roomProjection.room.stateRevision;await fs.writeFile(out+'/'+mode+'-menu-'+rev+'.json',JSON.stringify(req.spatialActionSpace));
 if(rev<saved.length){const receipt=saved[rev];assert.equal(req.roomProjection.room.stateHash,receipt.preStateHash,'Saved receipt prefix must match Native state');const proposal=receipt.proposal;const selected=proposal.kind==='finite'?req.spatialActionSpace.finiteActions.find(d=>d.candidateId===proposal.actionKey):req.spatialActionSpace.parameterDomains.find(d=>d.domainId===proposal.domainId);assert(selected,'Saved action must exist in current Native menu');
 // Reply-template adapter only: the selected domain/proposal is already Native-owned.
 const response=await createTicket20DeterministicSkillGuidedDecisionPortV1([]).decide({...req,spatialActionSpace:{...req.spatialActionSpace,parameterDomains:[],finiteActions:[{candidateId:proposal.actionKey||proposal.domainId,proposal,action:selected.action||selected}]}});assert(response.ok);return {...response,selectedReason:'工程注入已保存的原生动作语义，复现配置漏传；不作策略判断。'};}
 const next=await createTicket20DeterministicSkillGuidedDecisionPortV1([]).decide(req);assert(next.ok,next.reason);return next;}}),
 onBoundary:async ({fixture,current,result})=>{report.nativeActions=current.stateRevision;report.boundary={status:result.status,findings:result.failureAccounting.findings,pause:result.pauseReceipts.at(-1),seats:result.seats};
 const view=await fixture.player1Runtime.read({scope:fixture.player1Scope});report.physical=view.projection.physicalOperation;await save();}});
 const input={executionKey:'digital-custody-native-prefix-'+mode,source:cfg.source,subjectSeat:'player1',strategyBundle:cfg.bundles.baseline,opponentBundle:cfg.bundles.opponent,controls:cfg.controls,horizon:{kind:'action_window',maxActions:4}};
 const executor=createPostgameProductBranchExecutorV1({store,openBranch:factory});
 try{report.result=await executor.run(input);report.status='passed';assert(mode==='green','Expected red physical stop did not occur');assert.equal(report.result.actualActions,4);assert.equal(report.result.replayMatchesCurrent,true);assert.equal(report.result.sourceUnchanged,true);report.checks.push('Official orchestrator: ranged Native -> next action without human physical sync');const before=report.calls;const cold=await createPostgameProductBranchExecutorV1({store,openBranch:()=>{throw Error('COLD_MUST_NOT_OPEN')}}).run(input);assert.deepEqual(cold,report.result);assert.equal(report.calls,before);report.checks.push('Cold completed execution reuses Native result without provider or replay');}
 catch(e){if(mode==='red'&&e.message==='POSTGAME_BRANCH_NO_PROGRESS:paused'&&report.physical.syncStatus!=='in_sync'){report.status='reproduced';report.error=e.message;report.checks.push('Current product waits for human physical sync despite requested digital_only');}else throw e;}
}catch(e){report.status='failed';report.error=e.stack;}finally{store?.close();await save();console.log(JSON.stringify({status:report.status,error:report.error,nativeActions:report.nativeActions,checks:report.checks}));process.exitCode=['passed','reproduced'].includes(report.status)?0:1;}
