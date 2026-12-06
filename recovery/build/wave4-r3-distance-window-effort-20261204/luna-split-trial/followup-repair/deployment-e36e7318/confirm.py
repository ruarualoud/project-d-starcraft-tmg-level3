import hashlib, json, sqlite3, subprocess, shutil
from pathlib import Path
here=Path(__file__).resolve().parent
run=Path('/Volumes/Lenovo/ProjectD-Codex/wave4-common-verified-runs/cost-reviewed-stage1-20261204-01')
work=Path('/Volumes/Lenovo/ProjectD-Codex/wave4-common-verified-runs/r3-movement-choice-repair-20261204/source')
read=lambda p:json.loads(p.read_bytes())
pin=read(run/'openai-build.public.json')
commit=pin['commit']
branch='refs/heads/codex/wave4-v31-r3-movement-choice'
git=lambda *args:subprocess.check_output(['git',*args],cwd=work)
remote=git('ls-remote','--heads','origin',branch).decode().split()
assert remote==[commit,branch]
proof=read(run/('verified-load-'+commit+'.public.json'))
room=run/'rooms'/pin['roomId']
assert proof['roomId']==pin['roomId'] and proof['commit']==commit==read(Path(pin['manifest']))['commit']
expected=read(Path(pin['manifest']))['files'];assert proof['files']==expected
for path,sha in expected.items():assert hashlib.sha256(git('show',commit+':'+path)).hexdigest()==sha
before=read(here/'before'/'opening-r0.public.json')
assert all(proof[k]==before[k] for k in ['roomId','revision','stateHash','round','phase','scores'])
assert proof['replay']['revision']==proof['revision']==0 and proof['replay']['stateHash']==proof['stateHash'] and proof['replay']['bothSeats']
a,b=(read(x/'launch.public.json') for x in [here/'before',run])
assert all(a[k]==b[k] for k in ['roomId','matchMode','seats','release','launchKey'])
assert read(run/'pause.public.json')==read(here/'before'/'pause.public.json')
db=lambda p:sqlite3.connect(p.resolve().as_uri()+'?mode=ro',uri=True)
with db(room/'room.sqlite') as con:assert con.execute('select room_id,state_revision from sc_rooms').fetchall()==[(pin['roomId'],0)]
counts={};seats={}
for s in ['player1','player2']:
 data=read(run/('openai-attached-'+s+'.public.json'))
 assert data['roomId']==pin['roomId'] and data['seat']==s and data['files']==expected and data['commit']==commit and not data['lab'] and data['matchOpened'] and data['preflight']
 assert data['roles']==['general','faction','matchup']
 with db(room/s/'provider-attempts.sqlite') as con:counts[s]=con.execute('select count(*) from sc_provider_attempts').fetchone()[0]
 seats[s]={'model':data['profile']['model'],'actualLoadedCommit':data['commit'],'skillRoles':data['roles'],'planHash':a['seats'][s]['planHash'],'armyHash':a['seats'][s]['armyHash']}
assert counts==read(here/'before-attempt-counts.json')=={'player1':0,'player2':0}
result={**proof,'remoteBranch':branch,'verifiedRemoteHead':remote[0],'actualSeats':seats,'providerAttemptCounts':counts,'originalRoomIdentityAndFreezeVerified':True}
dest=here/'confirmed.public.json'
dest.write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
shutil.copyfile(dest,run/('confirmed-'+commit+'.public.json'))
print(json.dumps({'commit':commit,'roomId':pin['roomId'],'revision':proof['revision'],'model':seats['player1']['model'],'seats':len(seats),'files':len(expected),'replay':proof['replay']['bothSeats'],'counts':counts}))
