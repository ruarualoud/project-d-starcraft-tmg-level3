from pathlib import Path
from datetime import datetime
import json,os,fcntl,hashlib
root=Path(__file__).resolve().parents[1]
get=lambda n:json.loads((root/n).read_bytes())
cloud=get('oss-roundtrip.public.json')
files=get('restored-files.public.json')
expected='62bfa8dfbda64439a6c2c7c0066a12e56d656d9aabfabe84d0e83c284dab9f2b'
room='authored-6566d3efeddae8554fd77568557bb0e7b629223c'
assert cloud['cloudTransferVerified'] and files['authenticatedDecryption'] and files['separateDownloadedInode']
assert files['cipherSHA256']==cloud['sha256']==get('sealed.public.json')['cipherSHA256']
assert files['filesVerified']==918
seats={}
for s in ('player1','player2'):
 v=get(s+'-replay.public.json')
 base=get('operations/local-baseline/'+s+'-replay.public.json')
 assert v['seat']==s and v['roomId']==room and v['from']==0 and v['to']==v['verifiedSignatures']==v['publicPrivateTransitionsMatched']==27
 assert v['checkpointUsed'] is False and v['sqliteIntegrity']=='ok' and v['stateHash']==expected
 for field in ('roomId','stateHash','journalHeadHash','bindingHash','release','snapshot','scores'):assert v[field]==base[field]
 seats[s]=v
chain=get('player1-signed-chain.public.json')
assert len(chain)==27 and chain==get('player2-signed-chain.public.json')
assert [x['revision'] for x in chain]==list(range(1,28))
assert all(x['postStateHash']==y['preStateHash'] for x,y in zip(chain,chain[1:]))
assert chain[-1]['postStateHash']==expected
assert seats['player1']['journalHeadHash']==seats['player2']['journalHeadHash']
instance=root/'restored/cost-reviewed-stage1-20261204-01'
manifest=json.loads((root/'restored/payload/maintenance-r27/files.sha256.private.json').read_bytes())
for name,rec in manifest.items():
    f=instance/name
    assert f.stat().st_size==rec['size']
    with f.open('rb') as fh:assert hashlib.file_digest(fh,'sha256').hexdigest()==rec['sha256'],name

summary={'completedAt':datetime.now().astimezone().isoformat(timespec='seconds'),'roomId':room,'from':0,'to':27,'object':cloud,'restoredFiles':files,'filesReverifiedAfterBothReplays':len(manifest),'seats':seats,'matchingStateHash':expected,'roomStarted':False,'engineSource':'locally preserved frozen v31 runtime and roster inputs','decryptionKeyLocation':'separate local recovery directory','authoritativeResult':'round 1 movement, score 0-0'}
(root/'restore-verified.public.json').write_text(json.dumps(summary,indent=2)+'\n')
lock=(root/'operations/status.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX)
f=root/'transfer-state.public.json';state=json.loads(f.read_bytes());state.update(recordedAt=summary['completedAt'],cloudDownloadVerified=True,cloudRestoreVerified=True,migration='ready for inventory assessment');tmp=f.with_suffix('.tmp');tmp.write_text(json.dumps(state,indent=2,ensure_ascii=False)+'\n');os.replace(tmp,f)
print('OSS room recovery and both independent 27-step replays verified',room,expected,flush=True)
