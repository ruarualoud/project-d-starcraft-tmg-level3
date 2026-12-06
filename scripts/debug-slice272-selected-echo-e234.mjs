import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {resolveRosterWorkflowBudgetSelectionV1 as resolve} from '../packages/roster-strategist/roster-workflow-budget-selection-v1.mjs';
const [out,mode]=process.argv.slice(2),read=p=>fs.readFile(p,'utf8').then(JSON.parse),c=await read(out+'/case.json'),src=c.base+'/workspace/decision-workflows/'+c.id,store={get:ref=>read(src+'/artifacts/'+ref+'.json')};
const state=await read(src+'/workflow.json'),work=state.work.find(w=>w.id===c.target),draft=await store.get(state.draftRef),reply=await store.get(work.operationState.calls.at(-1).replyRef),decision=reply.output.decision;
if(mode==='red'){await assert.rejects(resolve({decision,draft,state,work,store}),e=>e.code==='ROSTER_WORKFLOW_BRANCH_SELECTION_EDIT_CONFLICT');await fs.writeFile(out+'/red.json',JSON.stringify({status:'reproduced',replyRef:work.operationState.calls.at(-1).replyRef}));console.log('RED real duplicate branch selection reproduced');}
else {const result=await resolve({decision,draft,state,work,store});assert(result.receipt.selectionEcho?.fields.length>0);assert.equal(result.candidateInput.units.length,7);
 const conflict=structuredClone(decision);conflict.mutation.unitsToUpsert[0].compositionKind='small';await assert.rejects(resolve({decision:conflict,draft,state,work,store}),e=>e.code==='ROSTER_WORKFLOW_SELECTED_CANDIDATE_ECHO_CONFLICT');
 const unread={...work,operationState:{reads:[],deliveredReads:[]}};await assert.rejects(resolve({decision,draft,state,work:unread,store}),e=>e.code==='ROSTER_WORKFLOW_BRANCH_CANDIDATE_NOT_DELIVERED');
 const fixed={...draft,mode:'fixed'};await assert.rejects(resolve({decision,draft:fixed,state,work,store}),e=>e.code==='ROSTER_WORKFLOW_FIXED_ARMY_MUTATION_FORBIDDEN');
 await fs.writeFile(out+'/local.json',JSON.stringify({status:'passed',checks:4,receipt:result.receipt}));console.log('GREEN exact echo; semantic conflict, unread source, fixed army rejected');}
