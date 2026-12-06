"""Deterministic credential-free overlay + source diff + public segment manifest."""
import difflib,gzip,hashlib,io,json,os,re,subprocess,tarfile
from pathlib import Path
HERE=Path(__file__).resolve().parent;BASE=HERE.parent;ORIGINAL=Path(os.environ.get('V5_BASE_RUNTIME',str(BASE/'runtime')))
def sha(data):return hashlib.sha256(data).hexdigest()
def main():
    os.umask(0o077);subprocess.run(['node','make-policy.mjs'],cwd=HERE,check=True)
    m=json.loads((HERE/'segment-identity.safe.json').read_bytes())
    names=['packages/ppo/player-knowledge-v2.mjs','packages/ppo/knowledge-features-v2.mjs','packages/ppo/decision-port-v1.mjs','packages/ppo/friendly-unit-projection-v5.mjs','packages/ppo/behavior-segment-v5.mjs','packages/ppo/behavior-segments-v6.mjs','packages/ppo/friendly-damage-payment-v6.mjs','scripts/support/starcraft-ppo-v31-host-v1.mjs','scripts/support/verify-behavior-segment-v5.mjs','scripts/cloud-segment-resume.mjs','scripts/verify-starcraft-ppo-collection-v1.mjs','scripts/test-segment-v6.mjs']
    files={};diff=[];sources={}
    for n in names:
        key='runtime/starcraft-tmg-level3/'+n;raw=(HERE/key).read_bytes();prior=(ORIGINAL/'starcraft-tmg-level3'/n).read_bytes() if (ORIGINAL/'starcraft-tmg-level3'/n).exists() else b''
        files[key]=raw;sources[key]={'oldSha256':sha(prior),'sha256':sha(raw)}
        diff.extend(difflib.unified_diff(prior.decode().splitlines(True),raw.decode().splitlines(True),fromfile='a/'+key if prior else '/dev/null',tofile='b/'+key))
    for n in ['checkpoint.py','archive_ack.py','recovery_io.py','one_game.py','restore.py','segment_payload.py','segment_payload_v6.py','segment_gate.py','offline_step_gate.py','verify-storage.py','verify-recovery.py','alarm.py']:
        key='workers/'+n;raw=(HERE/key).read_bytes();prior=(BASE/'workers-resume01'/n).read_bytes() if (BASE/'workers-resume01'/n).exists() else b'';files[key]=raw;sources[key]={'oldSha256':sha(prior),'sha256':sha(raw)}
        diff.extend(difflib.unified_diff(prior.decode().splitlines(True),raw.decode().splitlines(True),fromfile='a/'+key if prior else '/dev/null',tofile='b/'+key))
    for n in ['run_segment_a.py','alarm_io.py','chain_common.py','build_segment.py','make-policy.mjs','offline_step.py','launch_segment.py','verify_delta.py','test_supervisor.py','test_alarm.py','verify_overlay.py']:
        files[n]=(HERE/n).read_bytes();sources[n]={'sha256':sha(files[n])}
    files['regression.safe.json']=(HERE/'regression.safe.json').read_bytes()
    files['BASE-RUNTIME-SHA256SUMS']=(ORIGINAL/'SHA256SUMS').read_bytes()
    files['runtime-v5.diff']=''.join(diff).encode()
    files['source-sha256s.json']=(json.dumps(sources,sort_keys=True,indent=2)+'\n').encode()
    config=json.loads((HERE/'config.safe.json').read_bytes());files['config.template.json']=(json.dumps({**config,'originalRoom':'<local restored original room>','isolatedRoom':'<isolated copy>','prepDirectory':'<local overlay root>'},sort_keys=True,indent=2)+'\n').encode()
    files['REBUILD.md']=b'''# Restore the existing segmented A room
Use the fixed base runtime and worker package SHA256 values in segment/manifest.json.
Extract those packages under runtime/ and workers/, then safely overlay these ordinary
relative files and verify SHA256SUMS. runtime-v5.diff reconstructs the same source bytes.
Restore opening metadata and every changed SQLite block/sample through R270. Preserve
the R258 v5 segment in local segment/. Apply the R271 segment payload to local segment-v6/;
its ZIP member prefix is segment/ for compatibility with the existing archive protocol.
Supply config.safe.json from config.template.json with absolute local paths. The historical
signed revisions are 1..257 v2, 258..270 v5, 271 onward v6. Frozen weights/rules/candidates
and the entire 270-sample prefix are checked by the loader. No credentials are bundled.

Run regression on an isolated R270 copy before applying R271:
  node runtime/starcraft-tmg-level3/scripts/test-segment-v6.mjs
  python3 test_alarm.py
  python3 workers/verify-storage.py
  python3 workers/verify-recovery.py
  python3 verify_overlay.py
offline_step.py creates exactly one isolated native R271 and stops at its signed boundary;
never repeat it on an already advanced copy. test_supervisor.py uses only that local fixture
and mocked HTTP. verify_delta.py takes absolute canonical-R270, ZIP, and fresh destination
paths. Cold recovery uses the restored room, the frozen seed from runtime/jobs/config.json:
  node runtime/starcraft-tmg-level3/scripts/cloud-segment-resume.mjs --mode=segment-verify --resume=<absolute-restored-room> --seed=<frozen-A-seed> --report=<safe-report>

Production uses the existing A RSA identity and the encrypted R270 grant's R271 next slot:
  python3 launch_segment.py <encrypted-source-grant.cms> --sha256=<ciphertext-sha256>
It requires ready.safe.json offlinePassed=true and a separately supplied private task-only
alarm capability with a successful A_ALARM_TEST. No HF/AWS account credential is allowed.
The supervisor resumes only the original room, keeps the original task deadline, checks each
fixed receipt before archive_ack.confirm/GC, and gates final upload on the last offer flag.
No training, new room, ntfy transport, or old watchdog is started.
'''
    files['SHA256SUMS']=''.join(sha(data)+'  '+name+'\n' for name,data in sorted(files.items())).encode()
    for name,data in files.items():
        assert not re.search(rb'-----BEGIN (?:RSA )?PRIVATE KEY-----\r?\n[A-Za-z0-9+/=\r\n]{80,}-----END',data),name
        assert not re.search(rb'(?:X-Amz-Signature=)[0-9a-fA-F]{64}',data),name
    buf=io.BytesIO()
    with gzip.GzipFile(fileobj=buf,mode='wb',mtime=0) as gz:
        with tarfile.open(fileobj=gz,mode='w') as tar:
            for name,data in sorted(files.items()):
                info=tarfile.TarInfo(name);info.size=len(data);info.mode=0o600;info.mtime=0;tar.addfile(info,io.BytesIO(data))
    payload=HERE/'payload';(payload/'runtime-overlay.tar.gz').write_bytes(buf.getvalue());(payload/'source-sha256s.json').write_bytes(files['source-sha256s.json'])
    m['artifacts']={'segment/'+n:sha((payload/n).read_bytes()) for n in ('runtime-overlay.tar.gz','source-sha256s.json','behavior-v2.json','behavior-v5.json','behavior-v6.json','previous-v5-manifest.json')}
    m['sampleContract']={'samplePreRevision':270,'observationEncoderVersion':m['encoderVersion'],'policyId':m['newPolicyId'],'behaviorSegmentId':m['segmentId'],'historicalRouting':'preRevision < 257: v2; 257..269: v5; >=270: v6'}
    m['workerBasePackageSha256']='85e52f4a35f7fb5c071459dc0ac771c366f2bf1775bade5cd9ce1dffcab962e9'
    m['reconstructionInstructions']='segment/runtime-overlay.tar.gz:REBUILD.md'
    m['regressionEvidence']='segment/runtime-overlay.tar.gz:regression.safe.json'
    (payload/'manifest.json').write_text(json.dumps(m,sort_keys=True,indent=2)+'\n')
    print(json.dumps({'manifestPath':str(payload/'manifest.json'),'manifestSha256':sha((payload/'manifest.json').read_bytes()),'overlayBytes':len(buf.getvalue()),'overlaySha256':sha(buf.getvalue()),'artifacts':m['artifacts']}))
if __name__=='__main__':main()
