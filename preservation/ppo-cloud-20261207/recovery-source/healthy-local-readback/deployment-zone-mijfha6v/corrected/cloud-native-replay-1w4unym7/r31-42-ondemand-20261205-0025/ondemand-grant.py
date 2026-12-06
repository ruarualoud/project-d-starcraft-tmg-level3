"""Dormant on-demand core. No listener, creation, or precomputed target digests."""
import base64
import importlib.util
import json
import os
from pathlib import Path
import re
import subprocess
import time
import zlib

SCOPE = 'r31-42-ondemand-20261205-0025'
PREFIX = 'experiments/old-room-phase1/' + SCOPE
BASE = Path('/workspace') / SCOPE
MAX_GZIP_BYTES = 8 * 1024 * 1024
MAX_JSON_BYTES = 64 * 1024 * 1024


def validate_request(value):
    required = {'scope', 'requestId', 'revision', 'sha256', 'size'}
    if not isinstance(value, dict) or set(value) != required:
        raise ValueError('exact request fields required')
    if value['scope'] != SCOPE:
        raise ValueError('wrong scope')
    if not isinstance(value['requestId'], str) or not re.fullmatch(r'[A-Za-z0-9_-]{8,80}', value['requestId']):
        raise ValueError('invalid request id')
    if type(value['revision']) is not int or not 31 <= value['revision'] <= 42:
        raise ValueError('invalid archived revision')
    if not isinstance(value['sha256'], str) or not re.fullmatch('[0-9a-f]{64}', value['sha256']):
        raise ValueError('actual producer SHA256 required')
    if type(value['size']) is not int or not 1 <= value['size'] <= MAX_GZIP_BYTES:
        raise ValueError('invalid actual gzip length')
    return dict(value)


def native_fextra(raw):
    if len(raw) < 24 or raw[:3] != b'\x1f\x8b\x08' or not raw[3] & 4 or raw[3] & 0xe0:
        raise ValueError('standard gzip with FEXTRA required')
    length = int.from_bytes(raw[10:12], 'little')
    extra = raw[12:12 + length]
    if len(extra) != length or 12 + length + 8 > len(raw):
        raise ValueError('truncated FEXTRA')
    offset = 0
    fields = []
    while offset < length:
        if offset + 4 > length:
            raise ValueError('truncated extra subfield')
        size = int.from_bytes(extra[offset + 2:offset + 4], 'little')
        if offset + 4 + size > length:
            raise ValueError('invalid extra subfield size')
        fields.append({'idHex': extra[offset:offset + 2].hex(), 'bytes': size})
        offset += 4 + size
    if not fields or not any(field['bytes'] for field in fields):
        raise ValueError('nonempty producer extra subfield required')
    decompressor = zlib.decompressobj(wbits=31)
    plain = decompressor.decompress(raw, MAX_JSON_BYTES + 1)
    if len(plain) > MAX_JSON_BYTES or decompressor.unconsumed_tail:
        raise ValueError('checkpoint JSON exceeds limit')
    plain += decompressor.flush()
    if not decompressor.eof or decompressor.unused_data or len(plain) > MAX_JSON_BYTES:
        raise ValueError('exactly one complete gzip member required')
    return plain, fields


class GrantService:
    """Bind only behind a separately verified private, authenticated request adapter."""
    def __init__(self, request_authorizer=None):
        self.authorize = request_authorizer
        self.module = None
        self.client = None

    def network(self):
        if self.module is None:
            spec = importlib.util.spec_from_file_location('verified_stream_helpers',
                    '/workspace/old-room-phase1-b-test/stream-receiver.py')
            module = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(module)
            self.module = module
            self.client = module.Net()
        return self.module, self.client

    def private_save(self, name, value):
        raw = (json.dumps(value, sort_keys=True, indent=2) + '\n').encode()
        for key in ('HF_TOKEN', 'HF_token', 'HUGGING_FACE_HUB_TOKEN'):
            secret = os.environ.get(key)
            if secret and secret.encode() in raw:
                raise ValueError('account credentials excluded from stored control')
        path = BASE / 'private' / name
        path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        os.fchmod(fd, 0o600)
        with os.fdopen(fd, 'wb') as output:
            output.write(raw)

    def grant(self, request):
        request = validate_request(request)
        if not callable(self.authorize) or self.authorize(request) is not True:
            raise PermissionError('verified private request-channel authorization required')
        # No target SHA is read or calculated before this actual producer request.
        module, client = self.network()
        request_path = BASE / 'private' / (request['requestId'] + '.json')
        if request_path.exists():
            old = json.loads(request_path.read_bytes())
            if old['request'] != request:
                raise ValueError('request id reused with different bytes')
            return old['reply']
        revision_path = BASE / 'private' / ('revision-' + str(request['revision']) + '.json')
        if revision_path.exists() and json.loads(revision_path.read_bytes()) != request:
            raise ValueError('revision already assigned to a different request')
        row = {'wireSha256': request['sha256'], 'wireSize': request['size']}
        began = module.start()
        status, info, _ = client.batch('upload', [row])
        objects = info.get('objects', [])
        if status != 200 or info.get('transfer', 'basic') != 'basic' or len(objects) != 1:
            raise RuntimeError('single-object basic upload unavailable')
        obj = objects[0]
        if obj.get('oid') != request['sha256'] or obj.get('size') != request['size'] or obj.get('error'):
            raise RuntimeError('official object identity mismatch')
        actions = obj.get('actions', {})
        upload = actions.get('upload')
        if not upload:
            raise RuntimeError('object has no fresh upload operation; inspect idempotent receipt')
        parsed = module.parse.urlsplit(upload.get('href', ''))
        query = module.parse.parse_qs(parsed.query)
        headers = upload.get('header', {})
        if (parsed.scheme != 'https' or request['sha256'] not in module.parse.unquote(parsed.path)
                or 'X-Amz-Signature' not in query
                or any(k.lower() in ('authorization', 'proxy-authorization') for k in headers)
                or 'chunk_size' in headers or any(str(k).isdigit() for k in headers)):
            raise RuntimeError('upload operation is not a narrow single-object PUT')
        payload = module.encode({'request': request, 'method': 'PUT', 'upload': upload,
                                 'verifyHandledBy': 'B'})
        if any(secret.encode() in payload for secret in module.ACCOUNT_VALUES):
            raise ValueError('account credentials excluded from delegated operation')
        env = {k: v for k, v in os.environ.items()
               if k not in ('HF_TOKEN', 'HF_token', 'HUGGING_FACE_HUB_TOKEN')}
        encrypted = subprocess.run(['openssl', 'cms', '-encrypt', '-binary', '-aes-256-cbc',
                                    '-outform', 'DER', '/workspace/preflight-b/relay-A-onetime-public.pem'],
                                   input=payload, stdout=subprocess.PIPE, stderr=subprocess.PIPE, env=env)
        if encrypted.returncode:
            raise RuntimeError('request reply encryption failed')
        reply = {'requestId': request['requestId'], 'revision': request['revision'],
                 'scope': SCOPE, 'sha256': request['sha256'], 'size': request['size'],
                 'cmsDerBase64': base64.b64encode(encrypted.stdout).decode()}
        safe_actions = {}
        for name, action in actions.items():
            safe = dict(action)
            safe['header'] = {k: v for k, v in action.get('header', {}).items()
                              if k.lower() not in ('authorization', 'proxy-authorization')
                              and not any(secret in str(v) for secret in module.ACCOUNT_VALUES)}
            safe_actions[name] = safe
        self.private_save('revision-' + str(request['revision']) + '.json', request)
        self.private_save(request['requestId'] + '.json', {'request': request, 'reply': reply,
                          'controls': safe_actions, 'grantTiming': module.finish(began)})
        return reply

    def receive_and_archive(self, request_id):
        if not isinstance(request_id, str) or not re.fullmatch(r'[A-Za-z0-9_-]{8,80}', request_id):
            raise ValueError('invalid granted request id')
        record = json.loads((BASE / 'private' / (request_id + '.json')).read_bytes())
        request = validate_request(record['request'])
        module, client = self.network()
        revision = request['revision']
        # Legacy identities and JSON are consulted only after the actual grant.
        old_base = Path('/workspace/phase1-relay-B')
        old_report = json.loads((old_base / 'boot-qfui2_ag/lane-report.json').read_bytes())
        expected = next(row for row in old_report['steps'] if row['revision'] == revision)
        old_files = list(old_base.glob('worker-*/r' + str(revision) + '.json.gz'))
        if not old_files:
            raise RuntimeError('verified old JSON reference missing')
        old_json = json.loads(module.gzip.decompress(old_files[0].read_bytes()))
        row = {'revision': revision, 'wireSha256': request['sha256'], 'wireSize': request['size'],
               'rawSha256': request['sha256'], 'rawSize': request['size'], 'prefix': '',
               'stateHash': expected['stateHash'], 'journalHash': expected['journalHash'],
               'checkpointHash': expected['checkpointHash'], 'matchBindingHash': old_json['matchBindingHash']}
        began = module.start()
        wire, actual_gzip, identity, waited, downloaded = module.receive(
                client, row, record['controls'], time.monotonic() + 1200)
        if wire != actual_gzip:
            raise ValueError('on-demand object must be the producer gzip itself')
        plain, extra = native_fextra(actual_gzip)
        if json.loads(plain) != old_json:
            raise ValueError('received JSON differs from the verified old checkpoint')
        local = BASE / 'received' / ('r' + str(revision) + '.json.gz')
        local.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        if local.exists() and local.read_bytes() != actual_gzip:
            raise ValueError('different received gzip already exists')
        if not local.exists():
            with local.open('xb') as output:
                output.write(actual_gzip)
            local.chmod(0o600)
        # The archived value is only the new network-received gzip, never the reference file.
        state = module.encode(dict(identity, blobSha256=request['sha256'],
                                   gzipBase64=base64.b64encode(actual_gzip).decode()))
        state_path = PREFIX + '/states/r' + str(revision) + '.json'
        receipt_path = PREFIX + '/receipts/B/r' + str(revision) + '.json'
        receipt = module.encode(identity)
        client.parent, _ = client.head()
        archived = client.cas({state_path: state, receipt_path: receipt},
                               'on-demand-cas/r' + str(revision), inspect=True)
        returned = client.file(archived['commit'], state_path, 'on-demand-fixed-state')
        if returned != state or client.file(archived['commit'], receipt_path, 'on-demand-fixed-receipt') != receipt:
            raise RuntimeError('fixed commit readback differs')
        recovered = base64.b64decode(json.loads(returned)['gzipBase64'], validate=True)
        if recovered != actual_gzip or module.sha(recovered) != request['sha256']:
            raise RuntimeError('fixed commit gzip integrity mismatch')
        return {'requestId': request_id, 'revision': revision, 'commit': archived['commit'],
                'sha256': module.sha(recovered), 'bytes': len(recovered), 'fextraSubfields': extra,
                'identity': identity, 'fresh': archived['fresh'], 'wait': waited,
                'download': downloaded, 'total': module.finish(began),
                'archiveSource': 'actual authorized network gzip', 'allChecksPassed': True}


if __name__ == '__main__':
    # Introspection only; there is deliberately no stdin-grant or HTTP-listener mode.
    print(json.dumps({'scope': SCOPE, 'enabled': False, 'listenerStarted': False,
                      'requestFields': ['scope', 'requestId', 'revision', 'sha256', 'size'],
                      'transportRequirement': 'verified private authenticated request adapter',
                      'grantCount': 0, 'precomputedTargetHashes': 0,
                      'gzipVariant': 'standard FEXTRA, identical decompressed old checkpoint JSON'}))
