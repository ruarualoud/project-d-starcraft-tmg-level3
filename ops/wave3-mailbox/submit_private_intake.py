"""Submit an approved compressed manifest to a one-byte OSS control object."""
import argparse
import base64
import hashlib
import json
import os
import re
import stat
import zlib
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import HTTPRedirectHandler, Request, build_opener
from uuid import uuid4


def check(value, message):
    if not value:
        raise ValueError(message)


def private_file(path, limit):
    with os.fdopen(os.open(path, os.O_RDONLY | os.O_NOFOLLOW), 'rb') as source:
        info = os.fstat(source.fileno())
        check(stat.S_ISREG(info.st_mode) and info.st_uid == os.getuid() and not info.st_mode & 0o077, 'private file required')
        data = source.read(limit + 1)
        check(len(data) <= limit, 'input too large')
        return data


def intake_identity(offer, packed):
    kind = offer['kind']
    if kind == 'wave3.private-intake.v1':
        digest = hashlib.sha256(packed).hexdigest()
        check(offer['commitment'] == digest, 'offer commitment mismatch')
        return kind, digest
    check(kind == 'wave3.first-copy-187-successor.v1', 'unrecognized offer')
    previous = offer['previous']
    check(re.fullmatch('[a-f0-9]{64}', previous), 'invalid predecessor')
    decoder = zlib.decompressobj(31)
    data = decoder.decompress(packed, 16001)
    check(decoder.eof and not decoder.unused_data and len(data) <= 16000, 'invalid first-copy manifest')
    objects = [item['object'] for item in json.loads(data)['items']]
    first = offer['firstVolume']
    check(type(first) is int and 1 <= first <= 30 and 1 <= len(objects) <= 3 and first + len(objects) <= 31,
          'first-copy group is outside its offer')
    for offset, item in enumerate(objects):
        check(item['purpose'] == 'first-copy-187-v1' and item['backupKind'] == 'volume' and
              item['volumeNumber'] == first + offset, 'first-copy group differs from its offer')
    return kind, previous


def upload_fields(offer, packed, bucket, now):
    encoded = base64.b64encode(packed).decode()
    check(encoded.startswith('H4sI') and len(encoded) <= 4600, 'invalid compressed queue')
    check(re.fullmatch(r'[a-z0-9][a-z0-9-]{1,61}[a-z0-9]', bucket), 'invalid bucket')
    endpoint = 'https://' + bucket + '.oss-cn-hangzhou.aliyuncs.com/'
    check(offer['postUrl'] == endpoint and re.fullmatch('[a-f0-9]{64}', offer['signature']), 'offer binding mismatch')
    kind, identity = intake_identity(offer, packed)
    policy = json.loads(base64.b64decode(offer['policy'], validate=True))
    ttl = (datetime.fromisoformat(policy['expiration'].replace('Z', '+00:00')) - now).total_seconds()
    check(0 < ttl <= 750, 'expired or overlong policy')
    fields = {}
    limits = []
    for condition in policy['conditions']:
        if isinstance(condition, list):
            limits.append(condition)
        else:
            check(len(condition) == 1 and not fields.keys() & condition.keys(), 'duplicate policy fields')
            fields.update(condition)
    key = 'starcraft/v1/wave3/objects/' + hashlib.sha256((kind + '/' + identity).encode()).hexdigest()
    check(set(fields) == {'key', 'bucket', 'x-oss-date', 'x-oss-credential', 'x-oss-signature-version',
                          'x-oss-security-token', 'x-oss-forbid-overwrite', 'success_action_status'}, 'unexpected policy fields')
    check(fields.pop('bucket') == bucket and fields['key'] == key and fields['x-oss-forbid-overwrite'] == 'true'
          and fields['x-oss-signature-version'] == 'OSS4-HMAC-SHA256' and fields['success_action_status'] == '204'
          and limits == [['content-length-range', 1, 1], ['starts-with', '$x-oss-meta-wave3-queue', 'H4sI']], 'inexact policy')
    fields.update({'policy': offer['policy'], 'x-oss-signature': offer['signature'], 'x-oss-meta-wave3-queue': encoded})
    check(all(isinstance(v, str) and v.isascii() and '\r' not in v and '\n' not in v for v in fields.values()), 'unsafe form data')
    return endpoint, fields


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def submit(offer, packed, bucket):
    endpoint, fields = upload_fields(offer, packed, bucket, datetime.now(timezone.utc))
    boundary = 'wave3' + uuid4().hex
    body = bytearray()
    for name, value in fields.items():
        body.extend(f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{value}\r\n'.encode())
    body.extend(f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="intake"\r\n'
                f'Content-Type: application/octet-stream\r\n\r\n1\r\n--{boundary}--\r\n'.encode())
    request = Request(endpoint, data=body, method='POST', headers={'Content-Type': 'multipart/form-data; boundary=' + boundary})
    try:
        with build_opener(NoRedirect).open(request, timeout=25) as response:
            check(response.status == 204, 'unexpected POST status')
            return {'status': response.status, 'requestId': response.headers.get('x-oss-request-id')}
    except HTTPError as exc:
        # The signer must independently authenticate the full manifest with HEAD, including after a conflict.
        import xml.etree.ElementTree as ET
        try:
            code = ET.fromstring(exc.read(1800)).findtext('Code') or ''
        except ET.ParseError:
            code = ''
        safe_code = code if re.fullmatch(r'[a-zA-Z0-9]{1,80}', code) else 'Unknown'
        if exc.code == 409 and safe_code == 'FileAlreadyExists':
            return {'status': 409, 'requestId': exc.headers.get('x-oss-request-id')}
        raise ValueError(f'OSS refused intake ({exc.code}, {safe_code})') from None


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--offer', type=Path, required=True)
    parser.add_argument('--packed', type=Path, required=True)
    parser.add_argument('--bucket', required=True)
    args = parser.parse_args()
    print(json.dumps(submit(json.loads(private_file(args.offer, 16000)), private_file(args.packed, 3500), args.bucket)))
