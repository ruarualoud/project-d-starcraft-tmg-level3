import assert from 'node:assert/strict';
import {terminalCoverage} from './poland-terminal-coverage.mjs';
import {fixedScenarioRules} from './poland-scenario-lead.mjs';

const saved=new WeakMap();
const key=goal=>[goal.reason,goal.when,goal.outcome].join('/');
function union(outcomes){
  const reached=new Set();
  for(const outcome of outcomes)for(const goal of outcome.reached)reached.add(goal);
  return [...reached].sort();
}
// Both seats may cooperate here. Closing a class requires every legal choice and positive-weight outcome.
export function terminalClassIndex(graph){
  if(saved.has(graph))return saved.get(graph);
  const coverage=terminalCoverage(fixedScenarioRules(graph.binding).terminal,[],graph.endings);
  const classes=new Map(),terminalGoals=new Map();
  for(const row of coverage.rows){
    const goal={reason:row.reason,when:row.when,outcome:row.outcome},id=key(goal);
    classes.set(id,goal);
    for(const journal of row.journals)terminalGoals.set(journal,id);
  }
  const positions=new Map(),choices=new Map(),parents=new Map();
  let settledParents=0,settledChoices=0;
  for(const p of [...graph.coverage].sort((a,b)=>b.revision-a.revision)){
    if(p.menu==='terminal'){
      const id=terminalGoals.get(p.journal);
      positions.set(p.journal,{closed:!!id,reached:id?[id]:[]});continue;
    }
    const menu=p.menu==='verified_singleton'?[p.onlyAction]:p.menu==='verified_finite'?p.legalActions:null;
    if(menu){
      assert(menu.length&&p.menuEvidence);
      assert.deepEqual([...menu].sort(),p.actions.map(a=>a.action).sort());
    }
    const actions=new Map();
    for(const a of p.actions){
      const children=[],faces=new Set();let mass=0;
      for(const e of a.outcomes){
        assert(!parents.has(e.child));parents.set(e.child,p.journal);
        if(!e.weight)continue;
        assert(Number.isSafeInteger(e.weight)&&e.weight>0&&!faces.has(e.outcome));faces.add(e.outcome);
        const child=positions.get(e.child);assert(child);
        mass+=e.weight;children.push(child);
      }
      assert(Number.isSafeInteger(a.total)&&a.total>0&&a.total-mass===a.missing&&a.missing>=0);
      const closed=mass===a.total&&children.length===a.outcomes.length&&!faces.has('unknown')&&children.every(c=>c.closed);
      actions.set(a.action,{closed,reached:union(children)});if(closed)settledChoices++;
    }
    const options=[...actions.values()],closed=!!menu&&options.every(c=>c.closed);
    positions.set(p.journal,{closed,reached:union(options)});choices.set(p.journal,actions);
    if(closed)settledParents++;
  }
  const index={classes,positions,choices,parents,settledParents,settledChoices};
  saved.set(graph,index);return index;
}
export function classView(index,state){
  if(!state)return null;
  return {closed:state.closed,reached:state.reached.map(k=>index.classes.get(k)),classCount:index.classes.size};
}
export function excludedAt(index,journal,goal){
  const state=index.positions.get(journal);
  return !!state?.closed&&index.classes.has(key(goal))&&!state.reached.includes(key(goal));
}
