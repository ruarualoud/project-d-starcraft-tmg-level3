from pathlib import Path
import difflib
r=Path(__file__).resolve().parent
repo=r/'runtime'
out=r/'engineering'
folder='packages/online-agent-session/'
a=folder+'decision-change-review-v1.mjs'
b=folder+'live-flash-decision-port-v1.mjs'
fix={}
original=(repo/a).read_text()
s=original.replace('function projectDecisionChangeReviewV1({input,baseline=null,actions})','function projectDecisionChangeReviewV1({input,baseline=null,actions,reactionHitRoll=null})')
mark=" need(facts.length<=128,'DECISION_REVIEW_FACT_CAPACITY_EXCEEDED');"
assert mark in s
fix[a]=s.replace(mark,""" // This is an observed roll in the acting seat's public log. Conversion,
 // prevention, damage and the value of spending a reaction remain open.
 if (reactionHitRoll) {
   add('observed_opponent_hit_roll', reactionHitRoll.logId, null, reactionHitRoll);
 }
"""+mark)
s=(repo/b).read_text()
mark='function followUpMenuEvidence(input, selectedId) {'
s=s.replace(mark,"""// Use the same privacy-filtered, typed roll that appears in the player's prompt.
export function projectLiveDecisionChangeReviewV1(input, baseline, choice) {
  let reactionHitRoll = null;
  if (choice.includeRecentPublicActions && choice.includePublicHitResults
      && currentReactionWindowForForecast(input)) {
    const recent = recentPublicActions(input.roomProjection.state, true);
    const lastAction = recent.findLast(row => row.actionType !== 'pass_reaction_family_window');
    if (lastAction?.logId && lastAction.sideKey && lastAction.sideKey !== input.scope.seatKey
        && lastAction.rolledHitPools?.length) {
      reactionHitRoll = lastAction;
    }
  }
  return projectDecisionChangeReviewV1({
    input, baseline, actions: actionIndex(input.spatialActionSpace), reactionHitRoll,
  });
}

"""+mark)
old='const projected=projectDecisionChangeReviewV1({input,baseline,actions:actionIndex(input.spatialActionSpace)});'
assert s.count(old)==1
fix[b]=s.replace(old,'const projected=projectLiveDecisionChangeReviewV1(input,baseline,choice);')
patch=[]
for name,body in fix.items():
 dst=out/name;dst.parent.mkdir(parents=True,exist_ok=True)
 dst.write_text(body)
 patch+=list(difflib.unified_diff((repo/name).read_text().splitlines(keepends=True),body.splitlines(keepends=True),'a/'+name,'b/'+name))
(out/'reaction-review.patch').write_text(''.join(patch))
