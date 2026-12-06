import subprocess,sys,json,os,time,signal,pathlib
w,d,room,route=map(pathlib.Path,sys.argv[1:])
# The older checkpoint qualification has the offline worker first.
while not (pathlib.Path('/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/resume-checkpoints-q5i0flwc')/'signed-prefixes.public.json').exists():
 try:os.kill(52688,0)
 except ProcessLookupError:break
 time.sleep(15)
s=[['node',str(d/'two-reencode.mjs'),str(w),str(room),str(d)],['node',str(w/'scripts/run-starcraft-ppo-v31.mjs'),'--mode=collect','--games=1','--seed=2102','--maxSteps=2','--expectedSpatialVersion=1.6.1','--compressRoomSnapshots=true','--out='+str(route),'--resume='+str(room)],['node',str(w/'scripts/verify-starcraft-ppo-collection-v1.mjs'),str(route/'collection.public.json')]]
for index,command in enumerate(s):
 with (d/('two-v4-'+str(index)+'.log')).open('w') as f:
  p=subprocess.Popen(['nice','-n','19',*command],cwd=w,stdout=f,stderr=subprocess.STDOUT,start_new_session=True)
  while True:
   try:result=p.wait(timeout=10);break
   except subprocess.TimeoutExpired:
    try:os.killpg(p.pid,signal.SIGSTOP)
    except ProcessLookupError:continue
    time.sleep(45)
    try:os.killpg(p.pid,signal.SIGCONT)
    except ProcessLookupError:pass
  if result:raise SystemExit('archived verification stage '+str(index)+' failed with '+str(result))
r=json.loads((route/'verification.public.json').read_text())['results'][0]
assert r['checks']['actions']==2 and r['checks']['bootstrapReencoded'] and r['checks']['seatVisibility']['positions']==3
assert r['coldProcessReplay'] and r['actorReencodingMatches'] and not r['terminal'] and 'observation_version_not_admitted' in r['fullMatch']['reasons']
assert r['finalStateHash']==json.loads((d/'two-reencoded.public.json').read_text())['originalRoomState']
(d/'two-v4-verified.public.json').write_text(json.dumps({'cold':str(route/'verification.public.json'),'decisions':2,'newActions':0,'bootstrap':True,'bothSeatPositions':3,'countsAsCampaignMatch':False,'formalAdmission':False},indent=2)+'\n')