import gzip, json, sqlite3
from datetime import datetime
from pathlib import Path

def read(path):
    return json.loads(Path(path).read_bytes())

result=read('single-live/result.public.json')
old=read('../wave4-r23-deployment-pair-repair-20261204/single-live/result.public.json')
pre=read('offline-ready/checked.json')
prompt=json.load(gzip.open('single-live/prompt.private.gz'))
def node(name):
    return next(n['content'] for n in prompt['nodes'] if n['nodeId']==name)
def timings(doc):
    a=doc['attempts'][0]
    def stamp(k): return datetime.fromisoformat(a[k].replace('Z','+00:00'))
    return dict(modelMs=round(1000*(stamp('settled_at')-stamp('dispatched_at')).total_seconds()) if a['settled_at'] and a['dispatched_at'] else None,
                firstVerdictMs=(doc['boundary'] or {}).get('elapsedMs'), decisionMs=doc['decideMs'])
assert result['attempted'] and len(result['attempts'])==1
attempt=result['attempts'][0]
assert attempt['prompt_assembly_hash']==prompt['promptArtifactHash']
db=sqlite3.connect('file:single-live/provider-attempts.sqlite?mode=ro',uri=True)
assert db.execute('SELECT count(*),count(retry_of_attempt_id) FROM sc_provider_attempts').fetchone()==(1,0)
profile,policy,limit=db.execute('SELECT provider_profile_hash, egress_policy_hash,max_output_units FROM sc_provider_attempts').fetchone()
db.close()
assert profile==pre['profileHash'] and limit==4096
assert result['board']==old['board'] and result['historyHash']==old['historyHash']
assert result['roomActions']==0 and result['room']==old['room']==pre['room']
assert result['room']['revision']==29 and result['room']['hold']
assert pre['localPlannerVersion']=='deployment_first_plan_selection_v3'
assert len(result['submissions'])<=1
raw=result['submissions'][0]['arguments'] if result['submissions'] else {}
decision=raw.get('deploymentDecision',{})
v=node('deployment-choice-review')
placements=v['placements']; sel=next((r for r in placements if r['placement']==decision.get('choice')),None)
other=next((r for r in placements if sel and r!=sel),None)
index=node('current-action-index'); menu=index['finiteActions']+index['parameterDomains']
outside=next((c for c in menu if decision.get('choice')==c['candidateId']),None)
replay=result['exactReplay']
boundary=result['boundary'] or {}
assert bool(replay)==bool(boundary.get('accepted'))
if replay: assert replay==boundary['attemptKey']
if sel and boundary.get('accepted'):
    assert decision['selectedContact']==sel['contact'] and decision['alternativeContact']==other['contact']
    assert decision['priority'] in sel['availablePriorities'] and decision['counterweight'] in other['availablePriorities']
    assert result['finalPlanner']['recommendedCandidateId']==sel['candidateId']
report={'contract':pre['localPlannerVersion'],'patch':pre['patchHash'],'model':pre['model'],'profileHash':profile,'egressPolicyHash':policy,'requestLimit':limit,'attemptCount':1,
        'retryCount':0,'status':attempt['status'],'usageKnown':bool(attempt['usage_known']),'inputTokens':attempt['reported_input_units'],'outputTokens':attempt['reported_output_units'],
        'r23StateHash':result['board'],'room':result['room'],'roomActions':0,'decision':decision,'pairedSelection':sel,'otherPlacement':other,
        'otherCandidate':None if not outside else {k:outside.get(k) for k in ('candidateId','pieceId','actionType')},'scope':v['observation']['scope'],
        'rawCurrentGoal':raw.get('plan',{}).get('currentGoal'),'rawPublicRisk':raw.get('publicPlanSummary',{}).get('risk'),
        'boundary':boundary,'coldReplay':replay,'previous':timings(old),'current':timings(result)}
Path('comparison.public.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
print(json.dumps({k:report[k] for k in ['status','decision','pairedSelection','otherCandidate','rawCurrentGoal','rawPublicRisk','boundary','previous','current']},ensure_ascii=False)[:4200])
