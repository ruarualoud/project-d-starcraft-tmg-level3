import {parentPort, workerData} from 'node:worker_threads';
import {studyFor} from './poland-bound-study.mjs';
import {analyzeAction,indexEvidence} from './poland-table-search.mjs';
import {nearbyPosition} from './poland-nearby-positions.mjs';

const {id,env,match,budget,base,near,start,previous}=workerData;
const study=studyFor(env);
const {auth}=study;

const evidence=match===env.matchBindingHash?indexEvidence(match):{action:()=>['0/1','1/1'],state:()=>['0/1','1/1']};
const d=study.menu(env);
for(let i=0;i<(near?4:1);i++){
  const proposal=near?nearbyPosition(base,start+i+1):base;
  if(!proposal)break;
  const checked=study.engine.preview({envelope:env,seatAuthority:auth[d.side],proposal});
  if(!checked.ok){parentPort.postMessage({rejected:true});continue;}
  const core=checked.preview.core;
  if((previous[core.proposalHash]??0)>=budget)continue;
  parentPort.postMessage({core});
  const result=await analyzeAction(study,env,d,proposal,evidence,budget);
  parentPort.postMessage({hash:core.proposalHash,result,budget});
}
