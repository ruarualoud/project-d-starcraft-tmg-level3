// Sensitivity of the actual GAE target to the last reward, holding the saved critic values fixed.
export function terminalCredit(steps, gamma=0.99, lambda=0.95) {
  if(!steps.length || !steps.at(-1).terminated) throw new Error('natural terminal required');
  const reward=steps.at(-1).reward, groups=new Map();
  let coefficient=1, lastStrategic=null;
  for(let i=steps.length-1;i>=0;i--){
    const step=steps[i];
    if(i<steps.length-1) coefficient*=gamma*lambda*(step.toPlay===steps[i+1].toPlay?1:-1);
    if(step.candidateOrder.length<=1)continue;
    const range=['opening','middle','ending'][Math.min(2,Math.floor(i*3/steps.length))];
    const key=range+'/'+step.toPlay, contribution=coefficient*reward;
    const g=groups.get(key)??{range,seat:step.toPlay,multiChoice:0,totalAbsoluteCoefficient:0,totalAbsoluteContribution:0,
      maxAbsoluteContribution:0,multiChoiceWithContributionAtLeastOnePercentOfAWin:0};
    g.multiChoice++;g.totalAbsoluteCoefficient+=Math.abs(coefficient);
    g.totalAbsoluteContribution+=Math.abs(contribution);
    g.maxAbsoluteContribution=Math.max(g.maxAbsoluteContribution,Math.abs(contribution));
    if(Math.abs(contribution)>=0.01)g.multiChoiceWithContributionAtLeastOnePercentOfAWin++;
    groups.set(key,g);
    lastStrategic??={index:i,decisionsBeforeTerminal:steps.length-1-i,seat:step.toPlay,coefficient,actualRewardContribution:contribution};
  }
  return {terminalReward:reward,finalActor:steps.at(-1).toPlay,discount:gamma,lambda,lastMultiChoice:lastStrategic,
    groups:[...groups.values()].reverse().map(({totalAbsoluteCoefficient,totalAbsoluteContribution,...g})=>({...g,
      meanAbsoluteCoefficient:totalAbsoluteCoefficient/g.multiChoice,meanAbsoluteContribution:totalAbsoluteContribution/g.multiChoice})),
    definition:'Direct contribution of the recorded terminal reward to unnormalized GAE, with recorded values held fixed'};
}
