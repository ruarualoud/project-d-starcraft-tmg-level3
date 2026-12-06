"""Bounded, headless producer for one lane. Archiving runs concurrently in a sibling process."""
import json
import os
from pathlib import Path
import signal
import shutil
import subprocess
import sys
import time
import zipfile

from checkpoint import atomic,encode,file_sha

def final_archive(workspace,spool,room):
    result=json.loads((room/'result.public.json').read_bytes())
    if not result['terminated'] or result.get('truncated') or not result.get('originalRulesReplay'):
        raise RuntimeError('native terminal/replay verification failed')
    head=json.loads((spool/'head.json').read_bytes())
    if result['decisions']!=head['revision'] or result['finalStateHash']!=json.loads((room/'progress.public.json').read_bytes())['stateHash']:
        raise RuntimeError('terminal lineage differs')
    tmp=spool/'final.partial'
    with zipfile.ZipFile(tmp,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=3) as z:
        for n in ('collection.public.json','behavior-checkpoint.json','scenario-source.public.json'):
            z.write(workspace/n,'collection/'+n)
        for n in ('result.public.json','rollout.json','progress.public.json','replay.public.json'):
            z.write(room/n,'room/'+n)
        for f in room.glob('*trajectory*'):
            if f.is_file():z.write(f,'room/'+f.name)
    dest=spool/'queue'/'final.zip';os.replace(tmp,dest)
    progress=json.loads((room/'progress.public.json').read_bytes())
    meta=dict(kind='terminal',revision=head['revision'],room=room.name,file='final.zip',sha256=file_sha(dest),size=dest.stat().st_size,
              stateHash=progress['stateHash'],receiptHash=progress['receiptHash'],previousFileSha256=head['archiveSha'])
    atomic(dest.with_suffix('.json'),encode(meta))
    return meta

def main(root,run,lane,limit):
    if lane not in ('A','B') or limit<60:raise ValueError('invalid lane or time limit')
    os.umask(0o077)
    run.mkdir(parents=True,exist_ok=True)
    spool=run/'spool';spool.mkdir(exist_ok=True)
    for n in ('queue','acks'):(spool/n).mkdir(exist_ok=True)
    if not (run/'archive-ready.json').is_file():raise RuntimeError('archive worker and alerts must be ready')
    lock=run/'one-game.lock';lock.open('x').close()
    game=root/'starcraft-tmg-level3'
    workspace=game/'build/ppo-v31'/('cloud-pair01-'+lane)
    if workspace.exists():raise RuntimeError('game output already exists')
    cfg=json.loads((root/'jobs/config.json').read_bytes())
    pair=json.loads((root/'jobs'/(lane+'.json')).read_bytes())
    assert cfg['pairHashes'][lane]==pair['pairHash'] and all(r['mineralBudget']==2000 for r in pair['rosters'])
    env={k:v for k,v in os.environ.items() if not k.lower() in ('hf_token','hugging_face_hub_token','huggingfacehub_api_token','openai_api_key','anthropic_api_key')}
    env.update(PAIR_CHECKPOINT_TOOL=str(Path(__file__).with_name('checkpoint.py').resolve()),PAIR_SPOOL=str(spool))
    args=['node',str(game/'scripts/cloud-collect-one.mjs'),'--mode=collect','--games=1','--maxSteps=4096',
          '--compressRoomSnapshots=true','--seed='+str(cfg['seeds'][lane]),'--candidateVersion='+cfg['candidateVersion'],
          '--encoderVersion='+cfg['encoderVersion'],'--expectedSpatialVersion='+cfg['spatial'],'--rosterPair='+str(root/'jobs'/(lane+'.json')),'--out='+str(workspace)]
    start=time.time();deadline=start+limit
    def status(kind,code='',revision=0):
        atomic(run/'producer.json',encode(dict(lane=lane,kind=kind,code=code,revision=revision,utc=time.time(),deadline=deadline)))
    status('started')
    process=None;rev=0;code='PROCESS_EXIT'
    try:
        with (run/'collector.log').open('xb') as log:
            process=subprocess.Popen(args,start_new_session=True,env=env,stdout=log,stderr=log)
            last_change=start
            while process.poll() is None:
                headfile=spool/'head.json'
                if headfile.exists():
                    new=json.loads(headfile.read_bytes())['revision']
                    if new!=rev:last_change=time.time();rev=new
                if (run/'archive-failure.json').exists():code='UPLOAD_TIMEOUT';raise RuntimeError(code)
                if shutil.disk_usage(run).free<512*1024*1024:code='LOW_DISK';raise RuntimeError(code)
                if time.time()>=deadline:code='DEADLINE';raise RuntimeError(code)
                if time.time()-last_change>1800:code='NO_PROGRESS';raise RuntimeError(code)
                status('heartbeat',revision=rev)
                time.sleep(5)
            if process.returncode!=0:raise RuntimeError('native collector exited '+str(process.returncode))
        rooms=[r for r in workspace.glob('ppo-v31-*') if r.is_dir()]
        if len(rooms)!=1:raise RuntimeError('one room required')
        meta=final_archive(workspace,spool,rooms[0]);rev=meta['revision']
        while not (spool/'acks/final.json').exists():
            if (run/'archive-failure.json').exists() or time.time()>=deadline:code='UPLOAD_TIMEOUT';raise RuntimeError(code)
            status('heartbeat',revision=rev);time.sleep(2)
        status('completed',revision=rev)
    except BaseException:
        status('failed',code,rev)
        if process and process.poll() is None:
            os.killpg(process.pid,signal.SIGTERM)
            try:process.wait(timeout=10)
            except subprocess.TimeoutExpired:os.killpg(process.pid,signal.SIGKILL);process.wait()
        raise

if __name__=='__main__':main(Path(sys.argv[1]).resolve(),Path(sys.argv[2]).resolve(),sys.argv[3],int(sys.argv[4]))

