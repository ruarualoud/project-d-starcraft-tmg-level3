import pathlib,json,subprocess,sys
d,w,old=map(pathlib.Path,sys.argv[1:]); restored=json.loads((d/'entry-restore.public.json').read_bytes()); room=pathlib.Path(restored['restoredRoom'])
route=w/'build/ppo-v31'/d.name/'entry-two'
args=['nice','-n','19','node','--max-old-space-size=1250',str(w/'scripts/run-starcraft-ppo-v31.mjs'),'--mode=collect','--games=1','--seed=2102','--maxSteps=2','--expectedSpatialVersion=1.6.1','--compressRoomSnapshots=true','--out='+str(route),'--resume='+str(room)]
assert not route.exists()
with (d/'entry-two.log').open('x') as f: subprocess.run(args,cwd=w,stdout=f,stderr=subprocess.STDOUT,check=True)
read=lambda p:json.loads(p.read_bytes()); base=pathlib.Path(read(old/'two-cold.public.json')['actual']).parent/'collection.public.json'
a=read(base)['results'][0];b=read(route/'collection.public.json')['results'][0]
keys=['rolloutHash','sourceTrajectoryHash','trajectoryHash','finalStateHash','acceptedJournal','terminated','truncated','decisions']
assert all(a[k]==b[k] for k in keys),(a['rolloutHash'],b['rolloutHash']);assert b['decisions']==2 and b['truncated'] and not b['terminated']
assert read(room/'rollout.json')['seed']==2102
with (d/'entry-two.log').open() as f:
 reports=[j for l in f if l.startswith('{') and (j:=json.loads(l)).get('resumedThrough') is not None]
assert len(reports)==1 and reports[0]['nativeTransitionsReexecuted']==reports[0]['resumedThrough']==2 and reports[0]['checkpointRevision']==0
out={'room':room.name,'restore':restored['archiveSha256'],'source':str(base),'collector':str(route/'collection.public.json'),'resume':reports[0],'matchesFrozenBaseline':{k:b[k] for k in keys},'newGameSteps':0,'countsAsCampaignMatch':False,'trainingTruth':False}
(d/'entry-point.public.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out))