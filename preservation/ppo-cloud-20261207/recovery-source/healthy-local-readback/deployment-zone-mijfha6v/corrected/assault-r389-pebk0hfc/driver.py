import fcntl, hashlib, json, os, signal, subprocess, sys, time, zipfile
from pathlib import Path

root, work, archives = map(Path, sys.argv[1:4])
case = json.loads((work / 'source.public.json').read_bytes())
def dump(name, data):
    with (work / name).open('x') as out:
        json.dump(data, out, indent=2)
        out.write('\n')

def verify_archive():
    post_ref = json.loads(Path(case['archiveReceipts'][1]).read_bytes())
    assert post_ref['receiptHash'] == case['postReceipt'] and post_ref['revision'] == 390
    post_zip = archives / post_ref['file']
    with post_zip.open('rb') as stream:
        if hasattr(fcntl, 'F_NOCACHE'):
            fcntl.fcntl(stream, fcntl.F_NOCACHE, 1)
        assert hashlib.file_digest(stream, 'sha256').hexdigest() == post_ref['sha256']
    samples_hash = hashlib.sha256()
    with zipfile.ZipFile(post_zip) as archive:
        manifest = json.loads(archive.read('backup.public.json'))
        assert manifest['room'] == case['room'] and manifest['receiptHash'] == case['postReceipt']
        with archive.open('samples.ndjson') as samples:
            for count, line in enumerate(samples, 1):
                samples_hash.update(line)
        assert count == 390 and hashlib.sha256(line).hexdigest() == case['sampleSha256']
        assert samples_hash.hexdigest() == manifest['membersSha256']['samples.ndjson']
    restore = subprocess.run([sys.executable, str(root / 'scripts/restore-starcraft-ppo-room-archive.py'),
        case['archiveReceipts'][0], str(archives), str(work)], cwd=root, check=True, capture_output=True, text=True)
    loaded = json.loads(restore.stdout)
    assert loaded['revision'] == 389 and loaded['receiptHash'] == case['preReceipt'] and loaded['stateHash'] == case['preStateHash']
    dump('restore.public.json', loaded)
    dump('source-archive.public.json', {'archivedSampleSha256':case['sampleSha256'], 'archiveSha256':post_ref['sha256'],
        'archivedSamplesVerified':390, 'preStateArchiveSha256':loaded['archiveSha256'], 'trainingTruth':False})

if len(sys.argv) == 5 and sys.argv[4] == 'verify-source':
    verify_archive()
    sys.exit(0)

def owns(pid, marker):
    ps = subprocess.run(['ps','-p',str(pid),'-o','command='],capture_output=True,text=True)
    return ps.returncode == 0 and marker in ps.stdout

def limited(command, log):
    with (work / log).open('x') as output:
        child = subprocess.Popen(['nice','-n','19',*command],cwd=root,stdout=output,stderr=subprocess.STDOUT,start_new_session=True)
        while True:
            try:
                rc=child.wait(timeout=8)
                if rc: raise RuntimeError(f'{log}: archived process exited {rc}')
                return
            except subprocess.TimeoutExpired:
                try: os.killpg(child.pid,signal.SIGSTOP)
                except ProcessLookupError: continue
                time.sleep(45)
                try: os.killpg(child.pid,signal.SIGCONT)
                except ProcessLookupError: pass

try:
    dump('queued.public.json',{'pid':os.getpid(),'waitingForArchiveWorkers':[52688,59638],
        'case':case['preStateHash'],'maxActiveSecondsPer53':8,'liveRoomWrites':False})
    while owns(52688,'resume-checkpoints-') or owns(59638,'two-v4.py'):
        time.sleep(45)
    limited([sys.executable,__file__,str(root),str(work),str(archives),'verify-source'],'archive.log')
    limited(['node',str(work/'profile.mjs'),str(root),str(work)],'native.log')
except Exception as error:
    dump('failure.public.json',{'error':str(error),'liveRoomWrites':False})
    raise
