import json,os,signal,subprocess,sys,time
from pathlib import Path
root,work,restored,profile=map(Path,sys.argv[1:5]); process=int(sys.argv[5])
def save(file, value):
 with (work/file).open('x') as f:json.dump(value,f,indent=2);f.write('\n')
save('restored-cold-queued.public.json',{'pid':os.getpid(),'waitForOfflineProfiler':process,'collection':str(restored),'maxSecondsPer53':8,'trainingTruth':False})
while True:
 p=subprocess.run(['ps','-p',str(process),'-o','command='],capture_output=True,text=True)
 if p.returncode or str(profile/'driver.py') not in p.stdout:break
 time.sleep(45)
try:
 with (work/'restored-cold.log').open('x') as log:
  p=subprocess.Popen(['nice','-n','19','node',str(root/'scripts/verify-starcraft-ppo-collection-v1.mjs'),str(restored)],cwd=root,stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
  while True:
   try:
    rc=p.wait(timeout=8);assert rc==0,rc;break
   except subprocess.TimeoutExpired:
    try:os.killpg(p.pid,signal.SIGSTOP)
    except ProcessLookupError:continue
    time.sleep(45)
    try:os.killpg(p.pid,signal.SIGCONT)
    except ProcessLookupError:pass
 a=json.loads((restored.parent/'verification.public.json').read_bytes());b=json.loads((restored.parent.parent/'verification.public.json').read_bytes())
 assert a['results']==b['results'] and a['policyId']==b['policyId'] and a['sourceCollectionHash']!=b['sourceCollectionHash']
 assert a['results'][0]['checks']['actions']==2 and a['results'][0]['checks']['seatVisibility']['positions']==3 and not a['results'][0]['terminal']
 save('restored-cold.public.json',{'cold':str(restored.parent/'verification.public.json'),'exactOriginalResults':True,'storedSourceCollectionHash':b['sourceCollectionHash'],'newDirectoryCollectionHash':a['sourceCollectionHash'],'actions':2,'positionsPerSeat':3,'countsAsCampaignMatch':False,'trainingTruth':False})
except Exception as error:
 save('restored-cold-failure.public.json',{'message':str(error)});raise
