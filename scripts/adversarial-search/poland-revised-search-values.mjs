import {proposalPointInches} from './poland-nearby-positions.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {evaluateWarmachineExactOwnerChanceDagV1 as evaluate} from '../../../portable-search-kit/reference/src/search/exact-owner-chance-dag-value-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {endingEntries,endingOptions} from './poland-ending-menu.mjs';
import {terminalOutcome} from './poland-terminal-outcome.mjs';
import {photonRevisionRoom} from './poland-equipped-room.mjs';
import {weightedBound} from './poland-original-bound-proof.mjs';
import {rollKernel} from './poland-regress.mjs';
import {isRequestedOpening,isOpeningReply} from './poland-release-profile.mjs';
import {photonFolder,photonRevisionReceipt,photonRevisionAnchor,photonRevisionScene,photonContinuationStatus,verifiedPhotonLine} from './poland-photon-source-evidence.mjs';

export const reportFile=new URL('opening-values.public.json',photonFolder);
export const menuFile=journal=>new URL('value-menus/'+journal+'.json',photonFolder);
const read=file=>JSON.parse(fs.readFileSync(file));
const sides=['player1','player2'];
const unknown='@open';
const probability=(n,d=1)=>({numerator:String(n),denominator:String(d)});
const fraction=v=>v.numerator+'/'+v.denominator;
const openInterval=()=>['0/1','1/1'];

export function revisedSearchTree(){
  const proof=verifiedPhotonLine(),root=photonRevisionReceipt(2),nodes=new Map(),openings=new Map(),lines=[];
  let terminalReferee;
  function node(r,label){
    let n=nodes.get(r.journalHash);
    if(!n){n={id:r.journalHash,state:r.postStateHash,hand:r.postStateRevision,label,scene:'q'+(label??'')+r.postStateRevision,
      actions:new Map(),side:null,terminal:null};nodes.set(n.id,n);}
    assert.equal(n.state,r.postStateHash);assert.equal(n.hand,r.postStateRevision);
    return n;
  }
  const dir=new URL('paired-continuations/',photonFolder);
  const labels=[null,'pass','overcharge','ownentry',...fs.readdirSync(dir).filter(isRequestedOpening).sort(),...fs.readdirSync(dir).filter(isOpeningReply).sort()];
  for(const label of labels){
    const status=label?photonContinuationStatus(label):proof;
    if(!status)continue;
    let n=node(root,null),opening,firstOpponent=null;
    for(let hand=3;hand<=status.hand;hand++){
      const r=photonRevisionReceipt(hand,label);
      assert.equal(r.matchBindingHash,root.matchBindingHash);assert.equal(r.previousJournalHash,n.id);assert.equal(r.preStateHash,n.state);
      assert(!r.manualAdjudication);assert.equal(hash(r.proposal),r.proposalHash);
      if(n.side)assert.equal(n.side,r.applyingSeatKey);n.side=r.applyingSeatKey;
      const child=node(r,label),k=rollKernel(r);
      let a=n.actions.get(r.proposalHash);
      if(!a){a={key:r.proposalHash,kind:r.action.actionType,unit:r.action.pieceId??null,kernel:k.total,outcomes:new Map(),
        receipt:r.journalHash,space:r.legalSpaceHash,domain:r.proposal.domainId??null,scene:child.scene};
        const p=r.proposal.parameters;
        a.detail={ability:r.action.abilityName??null,target:p?.targetUnitId??r.action.targetPieceId??null,
          point:proposalPointInches(p),payment:p?.paymentCardInstanceIds??null};
        if(r.action.actionType==='deploy'&&p?.path?.length){
          const end=p.path.at(-1);a.placement={unit:r.action.pieceId,point:[end.xMilliInches/1000,end.yMilliInches/1000],
            input:p,geometry:hash([r.action.actionType,r.action.pieceId,p])};
        }
        n.actions.set(a.key,a);
      }
      assert.equal(a.space,r.legalSpaceHash);assert.equal(a.kernel,k.total);
      for(const o of k.outcomes){
        const seen=a.outcomes.get(o.id);
        if(seen){
          assert.equal(seen.weight,o.weight);
          if(seen.child!==child.id){
            seen.histories??=new Set([seen.child]);seen.histories.add(child.id);
          }
        }else a.outcomes.set(o.id,{child:child.id,weight:o.weight});
      }
      if(hand===3){
        assert.equal(r.action.actionType,'deploy');assert.equal(n.side,'player1');
        const p=r.proposal.parameters,point=p.path.at(-1);opening=a.key;
        if(!openings.has(opening))openings.set(opening,{action:opening,journal:child.id,scene:child.scene,unit:a.unit,
          leader:p.leadingModelId,point:[point.xMilliInches/1000,point.yMilliInches/1000],entry:p.entrySegmentId,
          formation:p.placements??[],firstOpponent:[]});
      }else if(!firstOpponent&&n.side==='player2'){
        firstOpponent=n.id;const list=openings.get(opening).firstOpponent;
        if(!list.includes(n.id))list.push(n.id);
      }
      n=child;
    }
    if(status.terminal){
      assert.equal(n.id,status.journal);
      terminalReferee??=photonRevisionRoom(false).room;
      const end=photonRevisionAnchor(terminalReferee,photonRevisionScene('q'+(label??'')+n.hand));
      assert.equal(end.stateHash,n.state);assert.equal(end.journalHeadHash,n.id);
      assert(end.state.gameOver);assert.deepEqual(end.state.scores,status.scores);
      const receipt=photonRevisionReceipt(n.hand,label);
      const outcome=terminalOutcome({terminal:true,winner:end.state.winner,scores:end.state.scores},receipt.events);
      assert.equal(outcome,status.winner??'unknown');n.terminal=outcome;
    }
    lines.push({label,opening,hand:n.hand,head:n.id,terminal:status.terminal===true});
  }
  return {binding:root.matchBindingHash,root:root.journalHash,nodes,openings,lines};
}

export function checkedValueMenu(node,binding){
  const file=menuFile(node.id);if(!fs.existsSync(file))return null;
  const {menu,signature,spaces}=read(file);
  assert.equal(menu.binding,binding);assert.equal(menu.journal,node.id);assert.equal(menu.state,node.state);assert.equal(menu.side,node.side);
  assert.equal(hash(menu),signature);assert.equal(hash(spaces.active),menu.legalSpace);assert.equal(hash(spaces.other),menu.otherLegalSpace);
  for(const [name,s] of Object.entries(spaces)){
    assert.equal(s.matchBindingHash,binding);assert.equal(s.stateHash,node.state);assert.equal(s.stateRevision,node.hand);
    assert.equal(s.sideKey,name==='active'?node.side:sides.find(side=>side!==node.side));
  }
  assert.equal(hash(endingEntries(spaces.active)),hash({finite:menu.finite,domains:menu.domains}));
  if(menu.covered){
    assert.equal(spaces.active.rulesRuntimeBinding.legalSpaceComplete,true);
    assert.equal(spaces.other.finiteActions.length+spaces.other.parameterDomains.length,0);
  }
  for(const a of node.actions.values())assert.equal(a.space,menu.legalSpace);
  const options=menu.covered?endingOptions(menu):null;
  return {covered:menu.covered,legalSpace:menu.legalSpace,opposite:menu.otherLegalSpace,finite:menu.finite.length,
    domains:menu.domains.map(d=>({id:d.id,kind:d.kind,piece:d.piece,ability:d.ability??null,coordinate:d.schema?.coordinate?.type==='world_point_milli_inches'})),concrete:options?.length??null,
    keys:options?.map(o=>hash(o.proposal))??null,file:'value-menus/'+node.id+'.json'};
}

function compareProbability(left,right){
  const [a,b]=left.split('/').map(BigInt),[c,d]=right.split('/').map(BigInt);return a*d-b*c;
}

export function evaluateRevisedTree(tree){
  const graph={rootBranches:[...tree.nodes.keys()].map(id=>({actionKey:id,successors:[{stateHash:id,probability:probability(1)}]})),nodes:[],edges:[]};
  const leaves=new Map([[unknown,'unknown']]),positions={};
  function edge(from,action,to,n=1,d=1){graph.edges.push({fromStateHash:from,toStateHash:to,actionKey:action,probability:probability(n,d)});}
  for(const n of tree.nodes.values()){
    const pos={hand:n.hand,state:n.state,scene:n.scene,side:n.side,terminal:n.terminal,actions:[],menu:null};
    positions[n.id]=pos;
    if(n.terminal||!n.actions.size){assert(!n.terminal||!n.actions.size);leaves.set(n.id,n.terminal??'unknown');continue;}
    const menu=checkedValueMenu(n,tree.binding),known=menu?.keys;
    if(known){assert.equal(new Set(known).size,known.length);for(const k of n.actions.keys())assert(known.includes(k));}
    if(menu){const {keys,...publicMenu}=menu;pos.menu=publicMenu;}
    const closed=!!known&&known.length===n.actions.size;
    pos.openActions=!closed;
    if(!closed)edge(n.id,'@unlisted',unknown);
    graph.nodes.push({stateHash:n.id,decisionKind:'owned_choice',decisionOwnerSideKey:n.side});
    for(const a of n.actions.values()){
      let mass=0;const pendingHistories=[];
      for(const o of a.outcomes.values()){
        if(o.histories){pendingHistories.push({weight:o.weight,receipts:[...o.histories]});continue;}
        edge(n.id,a.key,o.child,o.weight,a.kernel);mass+=o.weight;
      }
      assert(mass<=a.kernel);if(mass<a.kernel)edge(n.id,a.key,unknown,a.kernel-mass,a.kernel);
      const domain=a.domain&&menu?.domains.find(d=>d.id===a.domain);
      const detail={...a.detail,ability:a.detail.ability??domain?.ability??null};
      pos.actions.push({key:a.key,kind:a.kind,unit:a.unit,receipt:a.receipt,scene:a.scene,detail,...(a.placement?{placement:a.placement}:{}),knownWeight:mass,totalWeight:a.kernel,...(pendingHistories.length?{pendingHistories}:{})});
    }
  }
  const digests={};
  for(const side of sides){
    const metrics=new Map();
    for(const [id,result] of leaves){
      const win=Number(result===side);metrics.set(id,result==='unknown'?{lower:0,upper:1}:{lower:win,upper:win});
      if(id!==unknown)positions[id][side]=result==='unknown'?openInterval():[win+'/1',win+'/1'];
    }
    const ev=evaluate(graph,{perspectiveSideKey:side,terminalMetricByStateHash:metrics,objectives:[
      {objectiveKey:'lower',dimensionKeys:['lower']},{objectiveKey:'upper',dimensionKeys:['upper']}]});
    assert(ev.exactComplete,ev.issues.join(', '));digests[side]=ev.valueReportHash;
    for(const [i,dim] of ['lower','upper'].entries())for(const row of ev.objectives[i].policyRows){
      const pos=positions[row.stateHash];(pos[side]??=[])[i]=fraction(row.value[dim]);
      const actions=new Map(row.actionRows.map(a=>[a.actionKey,fraction(a.value[dim])]));
      for(const a of pos.actions){assert(actions.has(a.key));(a[side]??=[])[i]=actions.get(a.key);}
    }
  }
  for(const pos of Object.values(positions))for(const move of pos.actions){
    move.provedBestFor=sides.filter(side=>{
      const maximize=side===pos.side,others=pos.actions.filter(a=>a!==move).map(a=>a[side]);
      if(pos.openActions)others.push(openInterval());
      return others.every(other=>maximize?compareProbability(move[side][0],other[1])>=0n:compareProbability(move[side][1],other[0])<=0n);
    });
  }
  return {binding:tree.binding,root:tree.root,positions,openings:[...tree.openings.values()],lines:tree.lines,digests,
    trainingTruth:false};
}

// Recompute the published intervals from the signed successors without the DAG solver.
export function verifyRevisedValues(tree,doc){
  assert.equal(doc.root,tree.root);assert.equal(doc.binding,tree.binding);
  assert.equal(Object.keys(doc.positions).length,tree.nodes.size);
  const solved=new Map();let actions=0,terminalCount=0;
  for(const n of [...tree.nodes.values()].sort((a,b)=>b.hand-a.hand)){
    const p=doc.positions[n.id];assert(p);assert.equal(p.state,n.state);assert.equal(p.hand,n.hand);
    assert.equal(p.side,n.side);assert.equal(p.terminal,n.terminal);
    const shown=new Map(p.actions.map(a=>[a.key,a]));
    assert.equal(shown.size,p.actions.length);assert.equal(shown.size,n.actions.size);
    const values={};
    if(n.terminal||!n.actions.size){
      if(n.terminal)terminalCount++;
      for(const side of sides){
        const win=n.terminal===side?'1/1':'0/1';
        values[side]=n.terminal&&n.terminal!=='unknown'?[win,win]:openInterval();
      }
    }else{
      const menu=checkedValueMenu(n,tree.binding);
      const complete=!!menu?.keys&&menu.keys.length===n.actions.size&&menu.keys.every(k=>n.actions.has(k));
      assert.equal(p.openActions,!complete);
      const alternatives=[],moveRows=[];
      for(const action of n.actions.values()){
        const row=shown.get(action.key);assert(row);const outcomes=[];
        for(const edge of action.outcomes.values()){
          if(!edge.weight||edge.histories)continue;
          const child=tree.nodes.get(edge.child);assert.equal(child.hand,n.hand+1);
          outcomes.push({weight:edge.weight,values:solved.get(edge.child)});
        }
        const mass=outcomes.reduce((sum,e)=>sum+e.weight,0);
        assert.equal(row.knownWeight,mass);assert.equal(row.totalWeight,action.kernel);
        const bounds={};
        for(const side of sides){
          bounds[side]=['lower','upper'].map((direction,i)=>weightedBound(action.kernel,action.kernel-mass,
            outcomes.map(e=>({weight:e.weight,bound:e.values[side][i]})),direction));
          assert.deepEqual(bounds[side],row[side]);
        }
        alternatives.push(bounds);moveRows.push(row);actions++;
      }
      if(!complete)alternatives.push({player1:openInterval(),player2:openInterval()});
      for(const [i,r] of moveRows.entries()){
        const best=sides.filter(side=>alternatives.every((other,j)=>i===j||(n.side===side?
          compareProbability(alternatives[i][side][0],other[side][1])>=0n:
          compareProbability(alternatives[i][side][1],other[side][0])<=0n)));
        assert.deepEqual(r.provedBestFor,best);
      }
      for(const side of sides){
        values[side]=[0,1].map(i=>alternatives.map(m=>m[side][i]).reduce((best,next)=>
          (n.side===side?compareProbability(next,best)>0n:compareProbability(next,best)<0n)?next:best));
      }
    }
    for(const side of sides)assert.deepEqual(p[side],values[side]);
    solved.set(n.id,values);
  }
  return {positions:solved.size,actions,terminals:terminalCount,root:doc.root,bestLabelsChecked:true};
}

let cached;
export function revisedPositionReport(journal,binding){
  const s=fs.statSync(reportFile,{throwIfNoEntry:false});if(!s)return null;
  const stamp=[s.ino,s.size,s.mtimeMs].join('/');
  if(cached?.stamp!==stamp){
    const {digest,...doc}=read(reportFile);assert.equal(hash(doc),digest);
    const root=photonRevisionReceipt(2);assert.equal(root.journalHash,doc.root);assert.equal(root.matchBindingHash,doc.binding);
    cached={stamp,doc,digest};
  }
  const {doc,digest}=cached,position=doc.positions[journal];if(!position||binding!==doc.binding)return null;
  const openings=journal===doc.root?doc.openings.map(o=>({...o,move:position.actions.find(a=>a.key===o.action),
    next:doc.positions[o.journal],opponents:o.firstOpponent.map(id=>doc.positions[id])})):null;
  return {digest,journal,position,openings,verified:doc.independentValues?.root===doc.root&&doc.independentValues.bestLabelsChecked===true};
}

export function revisedValueSummary(){
  if(!fs.existsSync(reportFile))return null;
  const r=photonRevisionReceipt(2),v=revisedPositionReport(r.journalHash,r.matchBindingHash);
  const nodes=Object.values(cached.doc.positions);
  return {binding:cached.doc.binding,digest:v.digest,positions:nodes.length,certifiedMenus:nodes.filter(n=>n.menu?.covered).length,
    exactMenus:nodes.filter(n=>n.menu?.concrete!=null).length,closedMenus:nodes.filter(n=>n.openActions===false).length,
    placements:v.openings.length,firstOpponent:v.openings.filter(o=>o.opponents.some(p=>p.menu?.covered)).length,
    exactDeployments:v.openings.filter(o=>sides.every(side=>o.move[side][0]===o.move[side][1])).length,
    player1:v.position.player1,player2:v.position.player2};
}
