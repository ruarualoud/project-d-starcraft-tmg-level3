import hashlib
import json
import math
import sys
from collections import Counter
from pathlib import Path

local, review = map(Path,sys.argv[1:3])
source=json.loads((review/'committed-choice-quality.public.json').read_bytes())
jobs={x['room']:x for x in json.loads((local/'live-collectors.public.json').read_bytes())}
report=[]
for summary in source['rooms']:
    job=jobs[summary['room']]
    prefix=hashlib.sha256()
    count=Counter()
    with (local/'campaign-games-active'/job['job']/job['room']/'samples.ndjson').open('rb') as f:
        for revision in range(summary['committed']):
            line=next(f)
            prefix.update(line)
            s=json.loads(line)
            assert s['stateRevision']==revision
            candidates=s['observation']['candidates']
            assert [c['key'] for c in candidates]==s['candidateOrder']
            assert len(set(s['candidateOrder']))==len(candidates)
            if len(candidates)<2:
                continue
            groups={}
            for c,prob in zip(candidates,s['probabilities'],strict=True):
                vector=tuple(c['features'])
                assert vector and all(math.isfinite(x) for x in vector)
                probabilities=groups.setdefault(vector,[])
                if probabilities:assert math.isclose(probabilities[0],prob,rel_tol=0,abs_tol=1e-12)
                probabilities.append(prob)
            count.update(multiChoice=1,options=len(candidates),uniqueVectorsWithinMenu=len(groups),
                menusWithAnyCollision=int(len(groups)<len(candidates)),menusWithAllOptionsIdentical=int(len(groups)==1),
                menusWithDistinguishableOptions=int(len(groups)>1),
                chosenInTiedGroup=int(len(groups[tuple(candidates[s['actionIndex']]['features'])])>1))
    assert summary['samplePrefixSha256']==prefix.hexdigest() and count['multiChoice']==summary['multiChoice']
    report.append({'mode':summary['informationMode'],'revision':summary['committed'],'samplePrefixSha256':prefix.hexdigest(),**count})
result={'rooms':report,'definition':'Identical numeric action inputs to the frozen actor within the same menu; counted independently for each decision','trainingTruth':False}
with (review/'actor-input-distinguishability.public.json').open('x') as f:
    json.dump(result,f,indent=2)
print(json.dumps(report))
