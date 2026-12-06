import pathlib,json,gzip,sqlite3
from datetime import datetime
def read(file):return json.loads(pathlib.Path(file).read_text())
now=read('single-live/result.public.json'); previous=read('../wave4-r23-single-selection-live-20261204/single-live/result.public.json')
meta=read('offline-ready/checked.json')
prompt=json.load(gzip.open('single-live/prompt.private.gz'))
old_prompt=json.load(gzip.open('../wave4-r23-single-selection-live-20261204/single-live/prompt.private.gz'))
def node(doc,id):return next(n['content'] for n in doc['nodes'] if n['nodeId']==id)
for k in ('same-match-memory','turn-plan-state','current-legal-space','strategy-skill-snapshot','current-spatial-observation','decision-change-review'):
 assert node(prompt,k)==node(old_prompt,k),k
assert now['board']==previous['board'] and now['historyHash']==previous['historyHash'] and now['room']==previous['room']==meta['room']
assert now['room']['revision']==29 and now['room']['hold'] and now['roomActions']==0
assert len(now['attempts'])==1 and now['attempted']
a=now['attempts'][0]
assert a['prompt_assembly_hash']==prompt['promptArtifactHash']
db=sqlite3.connect('file:single-live/provider-attempts.sqlite?mode=ro',uri=True)
count,retries=db.execute('select count(*),count(retry_of_attempt_id) from sc_provider_attempts').fetchone()
h,limit=db.execute('select provider_profile_hash,max_output_units from sc_provider_attempts').fetchone();db.close()
assert count==1 and retries==0 and h==meta['profileHash'] and limit==4096
def times(r):
 t=r['attempts'][0];dt=lambda x:datetime.fromisoformat(t[x].replace('Z','+00:00'))
 return {'modelMs':round(1000*(dt('settled_at')-dt('dispatched_at')).total_seconds()) if t['settled_at'] and t['dispatched_at'] else None,'firstVerdictMs':(r['boundary'] or {}).get('elapsedMs'),'wholeDecisionMs':r['decideMs']}
raw=now['submissions'][0]['arguments'] if now['submissions'] else {}
p=raw.get('deploymentDecision',{})
props=node(prompt,'deployment-choice-review');rows=props['placements']
row=next((r for r in rows if r['placement']==p.get('choice')),None); other=next((r for r in rows if row and row!=r),None)
ai=node(prompt,'current-action-index')
third=next(({key:c.get(key) for key in ('actionType','pieceId','candidateId')} for c in ai['finiteActions']+ai['parameterDomains'] if c['candidateId']==p.get('choice')),None)
signed=bool((now['boundary']or{}).get('accepted'))
out={'version':meta['localPlannerVersion'],'patchHash':meta['patchHash'],'room':now['room'],'roomActions':0,'boardRevision':23,'boardStateHash':now['board'],
     'model':meta['model'],'providerProfileHash':h,'physicalRequests':count,'retries':retries,'providerStatus':a['status'],'providerUsageKnown':bool(a['usage_known']),
     'inputTokens':a['reported_input_units'],'outputTokens':a['reported_output_units'],'rawDecision':p,'rawGoal':raw.get('plan',{}).get('currentGoal'),
     'selectedPlacement':row,'competingPlacement':other,'outsideSelection':third,'refereeObservation':props['observation'],'firstVerdict':now['boundary'],'coldReplayKey':now['exactReplay'],
     'previousTiming':times(previous),'currentTiming':times(now),'offlineControls':len(read('regression.public.json')['trials'])}
if signed:
 assert now['boundary']['attemptKey']==now['exactReplay']
 planner=now['finalPlanner']; review=planner['deploymentChoiceReview']
 if row:
  assert planner['recommendedCandidateId']==row['candidateId']
  assert 'selectedContact' not in p and 'alternativeContact' not in p
  assert p['priority'] in row['availablePriorities'] and p['counterweight'] in other['availablePriorities']
  assert review['observation']==props['observation']
  assert not planner['lifecycleAssessment'].get('successorEvidenceRef') and not planner['lifecycleAssessment']['plannedFollowUpActions']
  assert planner['assessment']['unresolvedRisks']==[props['observation']['scope']]
  assert planner['decisionChangeReview']['review']['menu']==node(prompt,'decision-change-review')['menu']
  out['refereeOwned']={'supplyAndModels':json.loads(planner['publicPlanSummary'])['calculations'],'riskScope':planner['assessment']['unresolvedRisks'],'successorRef':planner['lifecycleAssessment'].get('successorEvidenceRef'),'menu':planner['decisionChangeReview']['review']['menu']}
 out['signedAssessment']=planner['assessment']
else:
 assert now['exactReplay'] is None
pathlib.Path('comparison.public.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:out[k] for k in ['rawDecision','rawGoal','firstVerdict','coldReplayKey','previousTiming','currentTiming','providerStatus']},ensure_ascii=False)[:3300])
