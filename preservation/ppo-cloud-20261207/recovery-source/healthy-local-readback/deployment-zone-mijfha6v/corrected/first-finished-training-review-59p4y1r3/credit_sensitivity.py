import json,sys,hashlib,math,statistics
from pathlib import Path
s,d=map(Path,sys.argv[1:]);p=json.loads((d/'first-terminal-preliminary-signal.public.json').read_bytes());job=next(x for x in json.loads((s/'live-collectors.public.json').read_bytes()) if x['room']==p['room']);room=s/'campaign-games-active'/job['job']/job['room'];rows=[];digest=hashlib.sha256()
with (room/'samples.ndjson').open('rb') as src:
 for n,line in enumerate(src):
  digest.update(line);r=json.loads(line);assert r['stateRevision']==n;rows.append((r['toPlay'],len(r['candidateOrder'])))
assert len(rows)==p['decisions'] and digest.hexdigest()==p['samplePrefixSha256']
def measure(name,beta,only_choices):
 coefficient=p['terminalReward'];groups={k:[] for k in ('opening','middle','ending')}
 for i in reversed(range(len(rows))):
  seat,choices=rows[i]
  if i<len(rows)-1:
   next_seat,next_choices=rows[i+1]
   coefficient*=((1 if only_choices and next_choices==1 else beta)*(1 if seat==next_seat else -1))
  if choices>1:
   group=['opening','middle','ending'][min(2,3*i//len(rows))];groups[group].append(abs(coefficient))
 aggregate=[v for subset in groups.values() for v in subset]
 return {'model':name,'discountFactor':beta,'nextMultiChoiceBoundaryOnly':only_choices,'choicesAtOrAboveOnePercent':sum(v>=.01 for v in aggregate),
  'groups':{k:{'choices':len(v),'atOrAboveOnePercent':sum(x>=.01 for x in v),'maximumAbsolute':max(v),'medianAbsolute':statistics.median(v)} for k,v in groups.items()}}
reports=[measure('frozen_gamma099_lambda095',.99*.95,False),measure('same_factors_choice_boundaries_only',.99*.95,True),measure('gamma099_lambda1_all_native_steps',.99,False)]
observed=sum(g['multiChoiceWithContributionAtLeastOnePercentOfAWin'] for g in p['terminalCredit']['groups'])
assert reports[0]['choicesAtOrAboveOnePercent']==observed and sum(g['choices'] for g in reports[0]['groups'].values())==p['multiChoice']
record={'room':p['room'],'signedSteps':p['decisions'],'digest':p['samplePrefixSha256'],'terminalReward':p['terminalReward'],'factualResult':p['terminal'],'observedMultiChoice':p['multiChoice'],'models':reports,'measurement':'Absolute direct contribution of the recorded terminal reward with saved values fixed. Opening, middle, ending split by original signed step index. Choice-boundary variant applies a factor for crossing each subsequent multi-choice decision. No optimizer or checkpoint change.','trainingTruth':False}
with (d/'first-game-credit-sensitivity.public.json').open('x') as out:json.dump(record,out,indent=2)
print([(r['model'],r['choicesAtOrAboveOnePercent'],r['groups']['opening']['atOrAboveOnePercent']) for r in reports])