import {isDeepStrictEqual} from 'node:util';

export function matchesRecordedDefence(roll,receipt){
  const spec=receipt?.chanceReveal?.spec;
  if(roll?.schema!=='equipped-conditional-defence/v1'||spec?.kind!=='fixed_roll_sequence'||spec.faces!==6
    ||receipt.action.actionType!=='resolve_ranged_attack_defence_pool'||!isDeepStrictEqual(roll.spec,spec)
    ||roll.receipt!==receipt.journalHash||roll.parent!==receipt.previousJournalHash||roll.action!==receipt.proposalHash
    ||roll.revision!==receipt.preStateRevision||roll.source!==receipt.preStateHash||roll.binding!==receipt.matchBindingHash
    ||roll.actual?.events!==receipt.eventsHash||!isDeepStrictEqual(roll.actual.faces,receipt.chanceReveal.reveals.map(d=>d.outcome))
    ||!Array.isArray(roll.rows)||roll.covered!==roll.rows.length||roll.total!==6**spec.count||!Number.isSafeInteger(roll.total)
    ||roll.covered<1||roll.covered>roll.total||roll.remaining!==roll.total-roll.covered)return false;
  const seen=new Set(),counts={};
  let actual;
  for(const row of roll.rows){
    if(!Array.isArray(row?.faces)||row.faces.length!==spec.count||row.faces.some(d=>!Number.isInteger(d)||d<1||d>6)
      ||!Number.isInteger(row.saves)||row.saves<0||row.saves>spec.count)return false;
    const key=row.faces.join(',');
    if(seen.has(key))return false;
    seen.add(key);
    counts[row.saves]=(counts[row.saves]??0)+1;
    if(key===roll.actual.faces.join(','))actual=row;
  }
  return isDeepStrictEqual(actual,roll.actual)&&isDeepStrictEqual(counts,roll.countBySaves);
}
