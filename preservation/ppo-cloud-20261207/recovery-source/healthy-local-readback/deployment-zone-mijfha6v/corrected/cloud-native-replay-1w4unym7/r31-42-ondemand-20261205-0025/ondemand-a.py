"""Preparation by default. A future --run needs an explicitly supplied RPC adapter."""
import argparse
import base64
import gzip
import hashlib
import importlib
import importlib.util
import json
import os
from pathlib import Path
import queue
import subprocess
import sys
import tempfile
import threading
import time
import zlib

from object_put import put_file, require
from ondemand_core import SCOPE, REVISIONS, PermitClient, PermitAcquisitionFailed, materialize_ready

BASE = Path(__file__).resolve().parent
PREVIOUS = Path('/workspace/old-room-native-v2/stream-r31-42-20261204-2314')
sys.path.insert(0, str(PREVIOUS))
spec = importlib.util.spec_from_file_location('existing_native_driver', PREVIOUS/'stream-lane-a.py')
shared = importlib.util.module_from_spec(spec)
spec.loader.exec_module(shared)
QUEUE_CAPACITY = 16


def check_preparation():
    identity = shared.preflight()
    identity.update(scope=SCOPE, queueCapacity=QUEUE_CAPACITY, uploaderWorkers=1,
                    permitTransportConfigured=False, productionStarted=False,
                    saltsPregenerated=False, prospectiveObjectHashesComputed=False,
                    nativeReplayEntry=str(shared.NATIVE),
                    producerClientSha256=shared.sha(Path(__file__).read_bytes()),
                    ondemandCoreSha256=shared.sha((BASE/'ondemand_core.py').read_bytes()),
                    objectUploaderSha256=shared.sha((BASE/'object_put.py').read_bytes()))
    return identity


def run(call, identity):
    # No legacy grant batch is loaded: each object obtains a grant after readiness.
    with (BASE/'run-once.lock').open('x') as claim:
        claim.write(json.dumps({'scope': SCOPE, 'claimedUtc': time.time()}))
        claim.flush()
        os.fsync(claim.fileno())
    output = Path(tempfile.mkdtemp(prefix='run-', dir=BASE))
    work = queue.Queue(maxsize=QUEUE_CAPACITY)
    client = PermitClient(call)
    lock = threading.Lock()
    rows = {}
    producer_error = None
    native_exit = None
    generated = []

    def persist(row, phase):
        with lock:
            with (output/'outbox.ndjson').open('a') as log:
                log.write(json.dumps(dict(row, phase=phase), separators=(',', ':'))+'\n')
                log.flush()
                os.fsync(log.fileno())
            shared.write_json(output/('r'+str(row['revision']))/'outbox.json', row)
            print('ONDEMAND_A_ROW '+json.dumps(dict(row, phase=phase), separators=(',', ':')), flush=True)

    def upload_worker():
        while True:
            task = work.get()
            try:
                if task is None:
                    return
                ready, queued_mono = task
                row = dict(ready)
                row['queueWaitSeconds'] = time.monotonic()-queued_mono
                try:
                    grant, permit_metadata = client.acquire(ready)
                    row.update(permit_metadata)
                    # Only the returned object capability is used; it stays in memory.
                    row.update(put_file(Path(ready['archivePath']), grant))
                except PermitAcquisitionFailed as error:
                    row.update(error.metadata)
                    row.update(success=False, errorType=type(error).__name__, httpStatus=None,
                               attempts=0, retries=0)
                except Exception as error:
                    row.update(success=False, errorType=type(error).__name__, httpStatus=None,
                               attempts=0, retries=0)
                row['genToCompletionSeconds'] = time.monotonic()-row['genStartMonotonic']
                rows[row['revision']] = row
                try:
                    persist(row, 'completed')
                except Exception as error:
                    row['success'] = False
                    row['outboxErrorType'] = type(error).__name__
            finally:
                work.task_done()

    worker = threading.Thread(target=upload_worker, name='single-ondemand-permit-uploader')
    worker.start()
    process_started_utc, process_started_mono = time.time(), time.monotonic()
    command = ['node', str(shared.NATIVE), str(shared.RUNTIME/'portable/starcraft-tmg-level3'),
               str(shared.FIXTURE), str(output), '42', str(shared.SNAPSHOT)]
    process = None
    first_gen_utc = None
    first_gen_mono = None
    generation_ended_utc = None
    with (output/'native-stderr.log').open('wb') as stderr:
        try:
            process = subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                       stderr=stderr, text=True)
            ready = shared.readrow(process)
            require(ready.get('ready') is True and ready['revision'] == 30
                    and ready['stateHash'] == identity['r30StateHash'], 'signed R30 restore failed')
            print(json.dumps({'event': 'native_ready', 'scope': SCOPE, 'revision': 30,
                              'pid': ready['pid'], 'outputDirectory': str(output)}), flush=True)
            for revision in REVISIONS:
                gen_start_utc, gen_start_mono = time.time(), time.monotonic()
                if first_gen_utc is None:
                    first_gen_utc, first_gen_mono = gen_start_utc, gen_start_mono
                process.stdin.write('step\n')
                process.stdin.flush()
                native = shared.readrow(process)
                require(native['revision'] == revision, 'native revision mismatch')
                native_path = (output/native['file']).resolve()
                require(native_path.parent == output/('r'+str(revision)), 'unexpected native output directory')
                native_bytes = native_path.read_bytes()
                require(len(native_bytes) == native['bytes'] and shared.sha(native_bytes) == native['blobSha256'],
                        'native checkpoint file verification failed')
                checkpoint = json.loads(gzip.decompress(native_bytes).decode('utf-8', errors='strict'))
                require(checkpoint['stateRevision'] == revision and checkpoint['stateHash'] == native['stateHash']
                        and checkpoint['journalHeadHash'] == native['journalHash']
                        and checkpoint['checkpointHash'] == native['checkpointHash'],
                        'native signed checkpoint identity mismatch')
                native_generated_utc, native_generated_mono = time.time(), time.monotonic()
                # This is the first and only fresh marker creation for this revision.
                ready = materialize_ready(native_path, revision, native['blobSha256'])
                ready.update(lane='A', genStartUtc=gen_start_utc, genStartMonotonic=gen_start_mono,
                             nativeGeneratedUtc=native_generated_utc, nativeGeneratedMonotonic=native_generated_mono,
                             generationSeconds=ready['readyMonotonic']-gen_start_mono,
                             nativeGenerationSeconds=native_generated_mono-gen_start_mono,
                             markerAndValidationSeconds=ready['readyMonotonic']-native_generated_mono,
                             checkpointHash=native['checkpointHash'], stateHash=native['stateHash'],
                             journalHash=native['journalHash'], matchBindingHash=checkpoint['matchBindingHash'],
                             nativePath=str(native_path), nativeReplayMs=native['replayMs'],
                             nativeCheckpointMs=native['localCheckpointMs'])
                persist(ready, 'ready')
                generated.append(revision)
                work.put_nowait((ready, time.monotonic()))
                del native_bytes, checkpoint
            generation_ended_utc = time.time()
            process.stdin.close()
            native_exit = process.wait(timeout=30)
            require(native_exit == 0, 'native producer failed')
        except Exception as error:
            producer_error = type(error).__name__
        finally:
            if process is not None and process.poll() is None:
                process.kill()
                native_exit = process.wait(timeout=10)
            elif process is not None:
                native_exit = process.returncode
            work.put_nowait(None)
            work.join()
            worker.join()
    ended_utc, ended_mono = time.time(), time.monotonic()
    completed = [rows[revision] for revision in sorted(rows)]
    success = producer_error is None and native_exit == 0 and len(completed) == 12 and all(r['success'] for r in completed)
    report = {'scope': SCOPE, 'lane': 'A', 'identity': identity, 'success': success,
              'processStartedUtc': process_started_utc, 'firstGenStartUtc': first_gen_utc,
              'generationEndedUtc': generation_ended_utc, 'drainEndedUtc': ended_utc,
              'secondsFromProcessStart': ended_mono-process_started_mono,
              'secondsFromFirstGen': ended_mono-first_gen_mono if first_gen_mono is not None else None,
              'nativeExitCode': native_exit, 'producerErrorType': producer_error,
              'generatedRevisions': generated, 'uploadedCount': sum(r['success'] for r in completed),
              'queueCapacity': QUEUE_CAPACITY, 'uploaderWorkers': 1, 'newGamesStarted': 0,
              'rows': completed, 'outputDirectory': str(output)}
    path = output/'ondemand-a-report.json'
    raw = shared.write_json(path, report)
    print('ONDEMAND_A '+base64.b64encode(zlib.compress(raw)).decode(), flush=True)
    print(json.dumps({'reportPath': str(path), 'reportSha256': shared.sha(raw), 'success': success}), flush=True)
    return 0 if success else 1


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--run', action='store_true')
    parser.add_argument('--transport', help='Future explicitly configured adapter module:callable')
    args = parser.parse_args()
    require(not (args.check and args.run), 'choose preparation or production')
    identity = check_preparation()
    if not args.run:
        shared.write_json(BASE/'prepared.json', identity)
        print(json.dumps(identity))
        return 0
    require(bool(args.transport), 'no official runtime RPC transport has been supplied')
    module_name, name = args.transport.rsplit(':', 1)
    call = getattr(importlib.import_module(module_name), name)
    require(callable(call), 'invalid permit transport adapter')
    identity['permitTransportConfigured'] = True
    identity['productionStarted'] = True
    return run(call, identity)


if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except Exception as error:
        print(json.dumps({'event': 'ondemand_a_failed', 'errorType': type(error).__name__}), flush=True)
        raise SystemExit(2)
