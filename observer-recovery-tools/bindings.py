from common import *
import subprocess,zlib,csv
raw=lambda f:json.loads(b''.join(zlib.decompress((B/'old-evidence/chunks'/h[:2]/h[2:]).read_bytes()) for h in f['chunks']))
get=lambda p:subprocess.check_output(['git','-C',str(p),'rev-parse','HEAD'],text=True).strip()
ds=[v for f in (B/'old-evidence').glob('original-*.manifest.json') for v in read(f)]
def unique(s):return next(v for v in ds if v['path'].endswith(s))
ob=raw(unique('/rooms/'+O+'/observer.public.json'));ui=raw(unique('/watch/human-observer-acceptance.public.json'));launch=raw(unique('/launch.public.json'));opening=raw(unique('/rooms/'+O+'/opening.public.json'))
assert ob['readOnly'] and not ob['authorityEngineCreated'] and ob['providerCalls']==0 and len({o['roomId'] for o in [ob,ui,launch,opening]})==1
p=Path(ob['humanTableExport']);export=p.parents[2]
d={str(x):str(x.resolve()) for x in [export/'assets',export/'content',export/'packages-readonly-source-link']}
sc=P/'starcraft-tmg-level3';orig=E/'starcraft-tmg-level3'
frozen=opening['release']
shared=[str(sc/'.git'),str(I),str(export),*d,*d.values(),str(P/'build/wave4-offline-resume-20261204/code'),str(P/'build/wave4-offline-resume-20261204/planner-checkpoint'),str(P/'scripts/starcraft-tmg-rules-v0.mjs')]
diff={}
for repo,paths in [(I,reports+sources+forks),(sc,['build/wave4-room-observer-export','packages/room-store/room-store-v1.mjs']), (orig,['scripts/verify-wave4-original-room-r0-cold-replay.mjs','scripts/export-wave4-original-match-report-inputs.mjs'])]:
 env=dict(os.environ,GIT_OPTIONAL_LOCKS='0')
 p=subprocess.run(['git','-C',str(repo),'status','--porcelain','-uno','--',*paths],env=env,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
 diff[str(repo)]={'head':get(repo),'trackedConsumerDifferences':p.stdout.splitlines(),'captureScope':paths,'untrackedStagedInPrivateSnapshots':True}
dump(B/'shared-bindings.json',{'plan':'de0a7958','observer':{k:ob[k] for k in ['roomId','readOnly','authorityEngineCreated','providerCalls','originalDatabase','humanTableExport']},'humanBoardAcceptance':{k:ui[k] for k in ['stateRevision','stateHash','mapSeedId','mapAssetSha256','frozenEntriesVerified','worldOrigin','worldY','readOnlyWritesRejected','actualHumanUiPassed','providerCalls']},'frozenRelease':frozen,'symlinkTargets':d,'sharedKeep':shared,'sourceWorktrees':diff,'sharedCleanupReleased':[]})
