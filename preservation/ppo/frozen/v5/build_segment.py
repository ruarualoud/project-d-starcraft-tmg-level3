"""Deterministic credential-free overlay + source diff + public segment manifest."""
import difflib,gzip,hashlib,io,json,os,re,subprocess,tarfile
from pathlib import Path
HERE=Path(__file__).resolve().parent;BASE=HERE.parent;ORIGINAL=Path(os.environ.get('V5_BASE_RUNTIME',str(BASE/'runtime')))
def sha(data):return hashlib.sha256(data).hexdigest()
def main():
    os.umask(0o077);subprocess.run(['node','make-policy.mjs'],cwd=HERE,check=True)
    m=json.loads((HERE/'segment-identity.safe.json').read_bytes())
    names=['packages/ppo/player-knowledge-v2.mjs','packages/ppo/knowledge-features-v2.mjs','packages/ppo/decision-port-v1.mjs','packages/ppo/friendly-unit-projection-v5.mjs','packages/ppo/behavior-segment-v5.mjs','scripts/support/starcraft-ppo-v31-host-v1.mjs','scripts/support/verify-behavior-segment-v5.mjs','scripts/cloud-segment-resume.mjs','scripts/verify-starcraft-ppo-collection-v1.mjs','scripts/test-segment-v5.mjs']
    files={};diff=[];sources={}
    for n in names:
        key='runtime/starcraft-tmg-level3/'+n;raw=(HERE/key).read_bytes();prior=(ORIGINAL/'starcraft-tmg-level3'/n).read_bytes() if (ORIGINAL/'starcraft-tmg-level3'/n).exists() else b''
        files[key]=raw;sources[key]={'oldSha256':sha(prior),'sha256':sha(raw)}
        diff.extend(difflib.unified_diff(prior.decode().splitlines(True),raw.decode().splitlines(True),fromfile='a/'+key if prior else '/dev/null',tofile='b/'+key))
    for n in ['checkpoint.py','archive_ack.py','recovery_io.py','one_game.py','restore.py','segment_payload.py','segment_gate.py','offline_step_gate.py','verify-storage.py','verify-recovery.py','alarm.py']:
        key='workers/'+n;raw=(HERE/key).read_bytes();prior=(BASE/'workers-resume01'/n).read_bytes() if (BASE/'workers-resume01'/n).exists() else b'';files[key]=raw;sources[key]={'oldSha256':sha(prior),'sha256':sha(raw)}
        diff.extend(difflib.unified_diff(prior.decode().splitlines(True),raw.decode().splitlines(True),fromfile='a/'+key if prior else '/dev/null',tofile='b/'+key))
    for n in ['run_segment_a.py','chain_common.py','build_segment.py','make-policy.mjs','offline_step.py','launch_segment.py','verify_delta.py','test_supervisor.py']:
        files[n]=(HERE/n).read_bytes();sources[n]={'sha256':sha(files[n])}
    files['BASE-RUNTIME-SHA256SUMS']=(ORIGINAL/'SHA256SUMS').read_bytes()
    files['runtime-v5.diff']=''.join(diff).encode()
    files['source-sha256s.json']=(json.dumps(sources,sort_keys=True,indent=2)+'\n').encode()
    config=json.loads((HERE/'config.safe.json').read_bytes());files['config.template.json']=(json.dumps({**config,'originalRoom':'<local restored original room>','isolatedRoom':'<isolated copy>','prepDirectory':'<local overlay root>'},sort_keys=True,indent=2)+'\n').encode()
    files['REBUILD.md']=b'Extract the fixed base runtime package (SHA in segment manifest) under runtime/, then overlay this archive using safe relative paths. The overlay contains full replacement/new files and runtime-v5.diff. Supply config.safe.json with the manifest identities plus local originalRoom/isolatedRoom/prepDirectory paths. No credentials are bundled. A production run requires the original A RSA identity on A and a fresh scoped bootstrap; never start a new room. Use node scripts/test-segment-v5.mjs for regression and cloud-segment-resume.mjs --mode=segment-verify --resume=<restored room> --seed=<frozen seed> for cold verification. Restore all prior checkpoint blocks, then apply segment payload at R258. No training is allowed.\n'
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
    m['artifacts']={'segment/'+n:sha((payload/n).read_bytes()) for n in ('runtime-overlay.tar.gz','source-sha256s.json','behavior-v2.json','behavior-v5.json')}
    m['sampleContract']={'samplePreRevision':257,'observationEncoderVersion':m['encoderVersion'],'policyId':m['newPolicyId'],'behaviorSegmentId':m['segmentId'],'historicalRouting':'preRevision < 257 uses v2; >= 257 uses v5'}
    (payload/'manifest.json').write_text(json.dumps(m,sort_keys=True,indent=2)+'\n')
    print(json.dumps({'manifestPath':str(payload/'manifest.json'),'manifestSha256':sha((payload/'manifest.json').read_bytes()),'overlayBytes':len(buf.getvalue()),'overlaySha256':sha(buf.getvalue()),'artifacts':m['artifacts']}))
if __name__=='__main__':main()
