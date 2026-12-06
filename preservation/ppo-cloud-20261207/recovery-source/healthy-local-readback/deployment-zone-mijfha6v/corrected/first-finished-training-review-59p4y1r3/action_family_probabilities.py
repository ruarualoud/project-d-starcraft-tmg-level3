import collections,hashlib,json,sys,statistics
from pathlib import Path
s,d=map(Path,sys.argv[1:]);jobs={j['room']:j for j in json.loads((s/'live-collectors.public.json').read_bytes())}
base=json.loads((d/'committed-choice-quality.public.json').read_bytes())
summaries=[]
for row in base['rooms']:
 j=jobs[row['room']];p=s/'campaign-games-active'/j['job']/j['room'];all_multi=multi_named=strong=0
 by_winner=collections.Counter();highest=None;conditional=[]
 with (p/'samples.ndjson').open('rb') as stream:
  prefix=hashlib.sha256()
  for i in range(row['committed']):
   line=next(stream);prefix.update(line);sample=json.loads(line)
   assert sample['stateRevision']==i
   if len(sample['candidateOrder'])==1:continue
   all_multi+=1
   lookup={k['domainId']:k['actionType'] for k in sample['candidateCoverage']}
   per_action=collections.Counter();counts=collections.Counter();other=0.
   for prop,prob in zip(sample['candidateProposals'],sample['probabilities'],strict=True):
    if prop['kind']=='finite':
     other+=prob
    else:
     assert prop['kind']=='parameterized'
     family=lookup[prop['domainId']]
     per_action[family]+=prob;counts[family]+=1
   assert abs(sum(per_action.values())+other-1)<1e-9
   if len(per_action)<2:continue
   multi_named+=1;winner,prob=per_action.most_common(1)[0];conditional.append(prob)
   if prob>=.8:
    strong+=1;by_winner[winner]+=1
   if not highest or prob>highest['probability']:
    highest={'revision':i,'actionType':winner,'probability':prob,'optionsInFamily':counts[winner],'totalOptions':len(sample['candidateOrder']),'namedFamilies':len(per_action),'otherFiniteMass':other}
 assert prefix.hexdigest()==row['samplePrefixSha256'] and all_multi==row['multiChoice']
 summaries.append({'mode':j['mode'],'revision':row['committed'],'signedSamplePrefixSha256':prefix.hexdigest(),'multiChoice':all_multi,'menusWithAtLeastTwoNamedParameterizedActionTypes':multi_named,'oneTypeAtLeast80Percent':strong,'typeCountsAt80Percent':by_winner,'medianLeadingTypeProbability':statistics.median(conditional) if conditional else None,'mostConcentrated':highest})
report={'method':'Add stored PPO probabilities by native actionType within one menu. Only compare menus containing at least two distinct named parameterized action types. All finite actions stay in the probability denominator; their types are never inferred.','rooms':summaries,'trainingTruth':False}
with (d/'action-family-probabilities.public.json').open('x') as out:json.dump(report,out,indent=2)
print(json.dumps(summaries))
