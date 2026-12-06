import fs from 'node:fs/promises';import path from 'node:path';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameEvaluationMatrixV1} from '../packages/strategy-skills/postgame-evaluation-matrix-v1.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {readStarcraftTmgDeepSeekCredentialFromKeychainV1} from '../packages/secure-provider-runtime/keychain-credential-ingress-v1.mjs';
import {acquirePostgameRunLeaseV1} from '../packages/strategy-skills/postgame-skillopt-original-runtime-v1.mjs';
const directory=path.resolve(process.argv[2]);const input=JSON.parse(await fs.readFile(directory+'/matrix-input.json','utf8'));
const release=await acquirePostgameRunLeaseV1(directory,'LEARNING');const store=open({filename:directory+'/evaluation.sqlite'});
try{const factory=createSlice249ProductBranchFactoryV1({outputRoot:directory+'/branches',fixtureRoot:await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()}),credentialIngress:()=>readStarcraftTmgDeepSeekCredentialFromKeychainV1(),experimentQuotaStopFile:path.resolve('build/r1-battle-matrix-e242-AcuVPu/ds-quota-stop.json'),onBoundary:async({input,current})=>fs.writeFile(directory+'/progress.json',JSON.stringify({at:new Date().toISOString(),status:'running',executionKey:input.executionKey,round:current.state.round,phase:current.state.phase,nativeActions:current.stateRevision,scores:current.state.scores},null,2))});
const matrix=createPostgameEvaluationMatrixV1({store,executor:createPostgameProductBranchExecutorV1({store,openBranch:factory})});let r=await matrix.create(input);
while(r.status!=='complete'){r=await matrix.step(input.id);await fs.writeFile(directory+'/matrix-status.json',JSON.stringify(await matrix.publicView(input.id),null,2));}
const result=await store.load(r.evaluationId);await fs.writeFile(directory+'/result.json',JSON.stringify({at:new Date().toISOString(),status:'completed',result},null,2));console.log(JSON.stringify({status:'completed',decision:result.decision,gain:result.aggregation.gain}));}
catch(e){await fs.writeFile(directory+'/stop.json',JSON.stringify({at:new Date().toISOString(),status:'stopped',reason:e.code||e.message,stack:e.stack},null,2));console.error(e.code||e.message);process.exitCode=1;}
finally{store.close();await release();}
