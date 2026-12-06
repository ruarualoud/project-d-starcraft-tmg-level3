"""R271 starts v6; all previous v2/v5 manifests and sample bytes stay intact."""
import hashlib,json
from pathlib import Path
V6='starcraft_seat_knowledge_features_v6'
def manifest(folder,room):
    raw=(folder/'manifest.json').read_bytes();m=json.loads(raw)
    assert (m['room'],m['previousRevision'],m['startRevision'],m['encoderVersion'])==(room,270,271,V6)
    assert m['previousFixedCommit']=='35ee0ec4c0cd99cdb06823ccc40700910a634393' and m['previousFileSha256']=='4920b9460673dff8048e5ac87affacc00e97e01462c6146ffabd7ab5dba47c62'
    return raw,m
def check_sample(sample,m,revision):
    s=json.loads(sample);assert s['stateRevision']==revision-1 and s['observation']['encoderVersion']==s['encoderVersion']==V6
    assert s['policyId']==m['newPolicyId'] and s['behaviorSegmentId']==m['segmentId']
def check_prefix(room,m):
    with (room/'samples.ndjson').open('rb') as f:prefix=f.read(m['historySamplePrefixBytes'])
    assert hashlib.sha256(prefix).hexdigest()==m['historySamplePrefixSha256'] and len(prefix.splitlines())==270
def add_v6(z,room,revision,sample):
    raw,m=manifest(room/'segment-v6',room.name);check_sample(sample,m,revision);check_prefix(room,m)
    if revision==271:
        z.writestr('segment/manifest.json',raw)
        for name,h in m['artifacts'].items():
            assert Path(name).parent.as_posix()=='segment' and Path(name).name not in ('.','..')
            data=(room/'segment-v6'/Path(name).name).read_bytes();assert hashlib.sha256(data).hexdigest()==h;z.writestr(name,data)
    else:z.writestr('segment/reference.json',json.dumps({'room':room.name,'startRevision':271,'encoderVersion':V6,'segmentId':m['segmentId'],'manifestSha256':hashlib.sha256(raw).hexdigest()},sort_keys=True,separators=(',',':')).encode())
def restore_v6(z,room,revision,sample,room_id):
    folder=room/'segment-v6'
    if revision==271:
        raw=z.read('segment/manifest.json');m=json.loads(raw);assert (m['room'],m['previousRevision'],m['startRevision'],m['encoderVersion'])==(room_id,270,271,V6)
        folder.mkdir(exist_ok=False)
        for name,h in m['artifacts'].items():
            assert Path(name).parent.as_posix()=='segment' and Path(name).name not in ('.','..')
            data=z.read(name);assert hashlib.sha256(data).hexdigest()==h;(folder/Path(name).name).write_bytes(data)
        (folder/'manifest.json').write_bytes(raw);(room/'behavior-checkpoint.json').write_bytes((folder/'behavior-v6.json').read_bytes())
    else:
        raw,m=manifest(folder,room_id);ref=json.loads(z.read('segment/reference.json'));assert ref['segmentId']==m['segmentId'] and ref['manifestSha256']==hashlib.sha256(raw).hexdigest()
    check_sample(sample,m,revision);check_prefix(room,m)
