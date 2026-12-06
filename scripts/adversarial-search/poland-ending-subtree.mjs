// Return the saved branch objects from the case root to the requested decision.
export function endingSubtreeRoute(node,parent){
  if(node.menu?.journal===parent)return [];
  for(const branch of node.branches??[]){
    const rest=endingSubtreeRoute(branch.child,parent);
    if(rest)return [branch,...rest];
  }
  return null;
}

// Estimate work only on a finite, deterministic tree. An open rules or chance node has unknown cost.
export function finiteEndingGaps(node,visit){
  if(node.open)return Infinity;
  const untried=node.remainingActions?.length??0,branches=node.branches??[];
  let gaps=untried,settled=0;
  for(const branch of branches){
    const childGaps=finiteEndingGaps(branch.child,visit);
    if(childGaps===0)settled++;
    gaps+=childGaps;
  }
  if(node.menu?.covered&&settled>0&&gaps>0&&Number.isFinite(gaps)&&untried+branches.length>1)
    visit?.({parent:node.menu.journal,gaps,settled,legal:untried+branches.length});
  return gaps;
}

export function forcedEndingTail(node){
  while(!node.terminal){
    if(!node.menu?.covered||node.open||node.remainingActions?.length||node.branches?.length!==1)return false;
    node=node.branches[0].child;
  }
  return true;
}
