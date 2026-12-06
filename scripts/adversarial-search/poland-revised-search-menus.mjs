import fs from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {restorePhotonRevisionRoom} from './poland-equipped-room.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {endingMenu} from './poland-ending-menu.mjs';
import {writeJson} from './poland-budget-root.mjs';
import {photonFolder,photonRevisionAnchor,photonRevisionScene} from './poland-photon-source-evidence.mjs';
import {verifyRevisedValues,revisedSearchTree,evaluateRevisedTree,checkedValueMenu,menuFile,reportFile} from './poland-revised-search-values.mjs';

function menuQueue(tree){
  const priority=[];
  for(const o of tree.openings.values())priority.push(o.journal,...o.firstOpponent);
  const nodes=[...tree.nodes.values()].filter(n=>n.actions.size);
  // At each new terminal, prove the last choices first so their values can travel up the path.
  const byChild=new Map();
  for(const n of nodes)for(const a of n.actions.values())for(const o of a.outcomes.values())byChild.set(o.child,n.id);
  for(const l of tree.lines.filter(l=>l.terminal)){
    let at=l.head;for(let i=0;i<8&&byChild.has(at);i++){at=byChild.get(at);priority.push(at);}
  }
  priority.push(tree.root);
  const random=nodes.filter(n=>[...n.actions.values()].some(a=>a.kernel>1)).sort((a,b)=>a.hand-b.hand||a.id.localeCompare(b.id));
  for(const n of random){
    const before=byChild.get(n.id);if(before)priority.push(before);
    priority.push(n.id);
    for(const a of n.actions.values())if(a.kernel>1)for(const o of a.outcomes.values())priority.push(o.child);
  }
  priority.push(...nodes.sort((a,b)=>a.hand-b.hand||a.id.localeCompare(b.id)).map(n=>n.id));
  return [...new Set(priority)].map(id=>tree.nodes.get(id)).filter(n=>n.actions.size&&!fs.existsSync(menuFile(n.id)));
}

export function certifyRevisedMenu(room,node,binding){
  const env=photonRevisionAnchor(room,photonRevisionScene(node.scene));
  assert.equal(env.journalHeadHash,node.id);assert.equal(env.stateHash,node.state);assert.equal(env.matchBindingHash,binding);
  const study=studyFor(env,{},room),decision=study.menu(env);
  if(node.side!==null)assert.equal(decision.side,node.side);
  for(const a of node.actions.values())assert.equal(decision.space.legalSpaceHash,a.space);
  const {menu,spaces,signature,proposals}=endingMenu(study,env,decision);
  fs.mkdirSync(new URL('value-menus/',photonFolder),{recursive:true});
  writeJson(menuFile(node.id),{menu,spaces,signature},{flush:true});
  const checked=checkedValueMenu({...node,side:decision.side},binding);
  return {env,study,decision,proposals:menu.covered?proposals:null,checked};
}

export function publishRevisedValues(limit){
  assert(Number.isSafeInteger(limit)&&limit>=0);
  const tree=revisedSearchTree(),pending=menuQueue(tree);
  fs.mkdirSync(new URL('value-menus/',photonFolder),{recursive:true});
  const jobs=pending.slice(0,limit);
  if(jobs.length){
    const room=restorePhotonRevisionRoom(false);
    for(const n of jobs){
      const {checked:m}=certifyRevisedMenu(room,n,tree.binding);
      console.log(n.scene,'before hand',n.hand+1,n.side,'concrete',m.concrete,'domains',m.domains.length);
    }
  }
  const doc=evaluateRevisedTree(tree);doc.independentValues=verifyRevisedValues(tree,doc);
  const digest=hash(doc);writeJson(reportFile,{...doc,digest},{flush:true});
  console.log('revised owner/chance positions',tree.nodes.size,'deployments',tree.openings.size,'new menus',jobs.length,'remaining menus',pending.length-jobs.length,digest.slice(0,12));
}
export function publishRevisedValuesIfIdle(limit){
  const lock=new DatabaseSync(fileURLToPath(new URL('value-writer.sqlite',photonFolder)));
  try{
    let acquired=false;
    try{lock.exec('BEGIN IMMEDIATE');acquired=true;}catch(error){if((error.errcode&255)!==5)throw error;}
    if(acquired)publishRevisedValues(limit);
    return acquired;
  }finally{lock.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)publishRevisedValuesIfIdle(Number(process.argv[2]??8));
