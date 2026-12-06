// Classify a replayed terminal using the native outcome and its recorded adjudication.
export function terminalOutcome({terminal,winner,scores},events=[]){
  if(!terminal)return null;
  const checks=events.filter(e=>e.type==='mission_end_game_checked'&&e.terminal===true);
  if(checks.length>1)return 'unknown';
  const check=checks[0];
  if(winner==='player1'||winner==='player2'){
    if(check&&(check.result!=='win'||check.winnerSideKey!==winner))return 'unknown';
    return winner;
  }
  // The integrated room stores an empty winner for a referee-declared draw.
  if(winner!=null&&winner!==''&&winner!=='draw')return 'unknown';
  if(check){
    return check.result==='draw'&&check.winnerSideKey==null&&scores?.player1===scores?.player2&&Number.isFinite(scores?.player1)?'draw':'unknown';
  }
  return winner==='draw'?'draw':'unknown';
}

export function terminalStateValues(state){
  if(!state.gameOver)return null;
  const events=state.log?.at(-1)?.events??[];
  const outcome=terminalOutcome({terminal:true,winner:state.winner,scores:state.scores},events);
  function bounds(side){
    if(outcome==='unknown')return ['0/1','1/1'];
    const win=outcome===side?'1/1':'0/1';return [win,win];
  }
  return {outcome,player1:bounds('player1'),player2:bounds('player2')};
}
