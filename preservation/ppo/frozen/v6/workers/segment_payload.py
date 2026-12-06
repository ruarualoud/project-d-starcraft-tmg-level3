"""Add reconstructable, credential-free segment evidence without changing old metadata."""
import hashlib,json
from pathlib import Path

def add_segment(z,room,revision,sample):
    if revision>=271:
        from segment_payload_v6 import add_v6
        return add_v6(z,room,revision,sample)
    if revision<258:return
    manifest_file=room/'segment/manifest.json';raw=manifest_file.read_bytes();m=json.loads(raw)
    assert (m['room'],m['previousRevision'],m['startRevision'])==(room.name,257,258)
    assert m['previousFixedCommit']=='52b6170fd4b4fcc9dcd3c7fcaa6871d9ab61d2dc'
    row=json.loads(sample)
    assert row['stateRevision']==revision-1 and row['observation']['encoderVersion']==m['encoderVersion']=='starcraft_seat_knowledge_features_v5'
    assert row['encoderVersion']==m['encoderVersion'] and row['policyId']==m['newPolicyId'] and row['behaviorSegmentId']==m['segmentId']
    with (room/'samples.ndjson').open('rb') as f:prefix=f.read(m['historySamplePrefixBytes'])
    assert hashlib.sha256(prefix).hexdigest()==m['historySamplePrefixSha256']
    if revision==258:
        z.writestr('segment/manifest.json',raw)
        for name,expected in m['artifacts'].items():
            assert name.startswith('segment/') and Path(name).parent.as_posix()=='segment' and Path(name).name not in ('.','..')
            data=(room/name).read_bytes();assert hashlib.sha256(data).hexdigest()==expected
            z.writestr(name,data)
    else:
        z.writestr('segment/reference.json',json.dumps({'room':room.name,'startRevision':258,'encoderVersion':m['encoderVersion'],'segmentId':m['segmentId'],'manifestSha256':hashlib.sha256(raw).hexdigest()},sort_keys=True,separators=(',',':')).encode())

def restore_segment(z,room,revision,sample,room_id):
    if revision>=271:
        from segment_payload_v6 import restore_v6
        return restore_v6(z,room,revision,sample,room_id)
    if revision<258:
        assert 'segment/manifest.json' not in z.namelist();return
    folder=room/'segment'
    if revision==258:
        raw=z.read('segment/manifest.json');m=json.loads(raw)
        assert (m['room'],m['previousRevision'],m['startRevision'])==(room_id,257,258)
        folder.mkdir(exist_ok=False)
        for name,expected in m['artifacts'].items():
            assert name.startswith('segment/') and Path(name).parent.as_posix()=='segment' and Path(name).name not in ('.','..')
            data=z.read(name);assert hashlib.sha256(data).hexdigest()==expected
            (room/name).write_bytes(data)
        (folder/'manifest.json').write_bytes(raw)
        (room/'behavior-checkpoint.json').write_bytes((folder/'behavior-v5.json').read_bytes())
    else:
        raw=(folder/'manifest.json').read_bytes();m=json.loads(raw);ref=json.loads(z.read('segment/reference.json'))
        assert ref['segmentId']==m['segmentId'] and ref['manifestSha256']==hashlib.sha256(raw).hexdigest()
    row=json.loads(sample)
    assert row['stateRevision']==revision-1 and row['observation']['encoderVersion']==m['encoderVersion']=='starcraft_seat_knowledge_features_v5'
    assert row['policyId']==m['newPolicyId'] and row['behaviorSegmentId']==m['segmentId']
