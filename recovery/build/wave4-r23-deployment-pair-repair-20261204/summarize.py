import json
import pathlib
import sqlite3
from datetime import datetime
from hashlib import sha256
def read(name):
    return json.loads(pathlib.Path(name).read_text())
old=read('../wave4-r23-gate-formal-openai-20261204/single-live/result.public.json')
new=read('single-live/result.public.json')
final=read('single-selection.public.json')
outside=read('outside-single-selection.public.json')
before=read('free-text-control.public.json')
assert new['room']==old['room'] and new['room']['revision']==29 and new['room']['hold']
assert new['roomActions']==0 and new['exactReplay'] is None and not new['boundary']['accepted']
assert final['modelRequests']==0 and final['roomActions']==0 and outside['signed'] and outside['coldReplay']
assert before['signed'] and sum(x['label']=='original false summary with otherwise correct pair' and x['code']=='PLANNER_DEPLOYMENT_DUPLICATE_RATIONALE' for x in final['trials'])==2
assert len(final['trials'])==30 and sum(t['code'] is None for t in final['trials'])==4
def metric(doc):
    a=doc['attempts'][0]
    def dt(x):return datetime.fromisoformat(x.replace('Z','+00:00'))
    return dict(firstVerdictMs=doc['boundary']['elapsedMs'],wholeDecisionMs=doc['decideMs'],
        providerDispatchedToSettledMs=round(1000*(dt(a['settled_at'])-dt(a['dispatched_at'])).total_seconds()),
        usage={'input':a['reported_input_units'],'output':a['reported_output_units']})
receipt_count={}
for name in ['single-live','offline-ready']:
    db=sqlite3.connect('file:'+name+'/provider-attempts.sqlite?mode=ro',uri=True)
    receipt_count[name]=db.execute('SELECT COUNT(*) FROM sc_provider_attempts').fetchone()[0]
    db.close()
assert receipt_count=={'single-live':1,'offline-ready':0}
a=new['submissions'][0]['arguments']
report={'boardRevision':23,'boardStateHash':new['board'],'rawReply':'single-live/result.public.json',
'previousTiming':metric(old),'trialTiming':metric(new),'trialContract':'deployment_first_plan_comparison_v2',
'model':'gpt-5.4-mini','selected':'B Zealot','branch':a['deploymentDecision']['mode'],
'falseClaim':a['deploymentDecision']['calculations'][-1],'accepted':False,
'oldRoom':new['room'],'roomActions':0,'requestCount':receipt_count,'finalContract':'deployment_first_plan_selection_v3',
'finalOfflineCases':len(final['trials']),'pairedPositive':4,'negative':26,'additionalOutsideCase':outside,
'finalModelRequests':0,'rootCause':'Two independent answers selected the candidate and the comparison format. The generic evidence branch remained available for a measured unit; duplicate summaries could reintroduce false exclusivity.',
'finalChecks':['One selection chooses both the unit and its evidence schema. Other actions exclude both bound unit IDs.',
'Both conditional contact readings and each priority are bound to the two witnessed deployments.',
'Public deployment rationale is rendered from those priorities; conflicting duplicate reasons are rejected.',
'Current review authority, state and context hash are verified on cold replay.'],
'baseAndPatch':read('patch.public.json'),'harnessLoopUsed':True,'targetGames':['starcraft-tmg'],'promptPackRoutes':['selfplay_agent_prompt','harness_optimizer_prompt'],
'harnessToolsCalled':['submit_planning','native decision store replay'],'uiTraceEvidence':'No phase transition. Room revision unchanged.',
'agentDecisionEvidence':'One original model reply with selectedCandidate and branch; final controls are offline fixtures.',
'memoryTraceEvidence':'Prior state, plan, seat history and strategy retained.','trainingTraceCandidates':[],
'rollbackOrDemotionRules':'Keep the frozen qualification and legacy replay policy for rooms without this board proof. Final model behavior remains unverified.',
'userVisibleChecks':['both decisions can sign','unmeasured facts cannot fill the paired evidence fields','third legal reserve remains available']}
pathlib.Path('comparison.public.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
print('checks',len(final['trials']),'+ 1 outside')
