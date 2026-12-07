"""Single-owner, HEAD-only Wave3 archive mailbox consumer."""

import argparse
import base64
import binascii
import datetime as dt
import fcntl
import gzip
import hashlib
import io
import json
import os
import re
import stat
import subprocess
import sys
import tarfile
import tempfile
import time
import zipfile
import zlib
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

from cryptography.exceptions import InvalidSignature, InvalidTag
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.ciphers.aead import AESGCM


# Defaults are used by network-free tests. main() replaces them from the private runtime profile.
HOST = 'mailbox-fixture.invalid'
MAILBOX = 'starcraft/v1/wave3/control/archive-ticket'
PREFIX = 'starcraft/v1/wave3/objects/'
META = 'x-oss-meta-wave3-'
MIN_ACK_SECONDS = 30
MAX_TICKET_ENVELOPE_BYTES = 32768
DECIMAL_ATTEMPT = re.compile(r'[1-9][0-9]{0,8}')
UUID_ATTEMPT = re.compile(r'[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}')


class Hold(Exception):
    """A safe, redacted reason to poll again or wait for the issuer."""


def require(condition, reason):
    if not condition:
        raise Hold(reason)


def utc():
    return dt.datetime.now(dt.timezone.utc)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def fsync_directory(directory):
    fd = os.open(directory, os.O_RDONLY | os.O_DIRECTORY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def atomic(path, value):
    with tempfile.NamedTemporaryFile(dir=path.parent, prefix='.pending-', delete=False) as f:
        temp = Path(f.name)
        try:
            f.write(json.dumps(value, ensure_ascii=False, sort_keys=True).encode() + b'\n')
            f.flush()
            os.fsync(f.fileno())
            os.replace(temp, path)
            fsync_directory(path.parent)
        finally:
            temp.unlink(missing_ok=True)


def private_bytes(path, limit=65536):
    with os.fdopen(os.open(path, os.O_RDONLY | os.O_NOFOLLOW), 'rb') as stream:
        s = os.fstat(stream.fileno())
        require(s.st_uid == os.getuid() and stat.S_ISREG(s.st_mode) and not s.st_mode & 0o077,
                'private_file_permissions')
        raw = stream.read(limit + 1)
        require(len(raw) <= limit, 'private_file_too_large')
        return raw


def unique_dict(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, 'duplicate_json_key')
        result[key] = value
    return result


def parse(raw):
    try:
        return json.loads(raw, object_pairs_hook=unique_dict)
    except (ValueError, UnicodeError) as exc:
        raise Hold('invalid_json') from exc


def b64(raw, ceiling):
    require(isinstance(raw, str) and len(raw) <= ceiling * 2, 'invalid_base64_length')
    try:
        value = base64.b64decode(raw, validate=True)
    except (ValueError, binascii.Error) as exc:
        raise Hold('invalid_base64') from exc
    require(len(value) <= ceiling, 'decoded_length_exceeded')
    return value


def unzip(raw, ceiling=32768):
    try:
        with gzip.GzipFile(fileobj=io.BytesIO(raw)) as stream:
            result = stream.read(ceiling + 1)
    except (OSError, EOFError, ValueError, zlib.error) as exc:
        raise Hold('invalid_gzip') from exc
    require(len(result) <= ceiling, 'inflated_length_exceeded')
    return result


def ticket_envelope(headers):
    encoding = headers.get(META + 'ticket-encoding', 'base64')
    require(encoding in ('base64', 'gzip-base64'), 'unsupported_ticket_encoding')
    raw = b64(headers.get(META + 'ticket'), MAX_TICKET_ENVELOPE_BYTES)
    if encoding == 'gzip-base64':
        return unzip(raw, MAX_TICKET_ENVELOPE_BYTES)
    return raw


def valid_attempt(value):
    return isinstance(value, str) and (DECIMAL_ATTEMPT.fullmatch(value) or UUID_ATTEMPT.fullmatch(value)) is not None


def persisted_attempt(value):
    # Pre-UUID journals recorded canonical decimal attempts as JSON integers.
    return str(value) if type(value) is int else value


def control_attempt_matches(claim, raw):
    if isinstance(claim, str):
        return claim == raw
    return type(claim) is int and DECIMAL_ATTEMPT.fullmatch(raw) is not None and str(claim) == raw


def older_decimal(candidate, previous):
    return (isinstance(previous, str) and DECIMAL_ATTEMPT.fullmatch(candidate) is not None
            and DECIMAL_ATTEMPT.fullmatch(previous) is not None
            and (len(candidate), candidate) < (len(previous), previous))


def deadline(text):
    try:
        if re.fullmatch(r'[0-9]{10}', text):
            return dt.datetime.fromtimestamp(int(text), dt.timezone.utc)
        when = dt.datetime.fromisoformat(text.replace('Z', '+00:00'))
        require(when.tzinfo is not None and when.utcoffset() == dt.timedelta(0), 'deadline_not_utc')
        return when
    except (ValueError, TypeError, OverflowError) as exc:
        raise Hold('invalid_deadline') from exc


def verify_url(url, object_key, now):
    require(isinstance(url, str) and 0 < len(url) < 8192 and all(32 < ord(c) < 127 for c in url),
            'invalid_signed_url')
    parsed = urlsplit(url)
    require(parsed.scheme == 'https' and parsed.netloc == HOST and not parsed.fragment
            and unquote(parsed.path) == '/' + object_key, 'signed_url_out_of_scope')
    try:
        query = parse_qs(parsed.query, strict_parsing=True, max_num_fields=10)
        required = {'x-oss-signature-version', 'x-oss-credential', 'x-oss-date', 'x-oss-expires', 'x-oss-signature'}
        accepted = required | {'x-oss-additional-headers', 'x-oss-security-token'}
        require(required <= query.keys() <= accepted and all(len(v) == 1 for v in query.values())
                and query['x-oss-signature-version'] == ['OSS4-HMAC-SHA256'], 'invalid_signature_fields')
        start = dt.datetime.strptime(query['x-oss-date'][0], '%Y%m%dT%H%M%SZ').replace(tzinfo=dt.timezone.utc)
        seconds = int(query['x-oss-expires'][0])
        end = start + dt.timedelta(seconds=seconds)
        require(0 < seconds <= 604800 and start - dt.timedelta(seconds=10) <= now < end, 'signed_url_expired')
        return end
    except (KeyError, TypeError, ValueError, OverflowError) as exc:
        raise Hold('invalid_signature_fields') from exc


@dataclass(frozen=True)
class Reply:
    status: int
    headers: dict


class OSS:
    def anonymous_mailbox_head(self):
        url = f'https://{HOST}/{MAILBOX}'
        response = subprocess.run(['curl', '-q', '-sS', '--head', '--proto', '=https', '--connect-timeout', '10',
            '--max-time', '15', '--output', '/dev/null', '--write-out', '%{http_code}', url],
            capture_output=True, timeout=17)
        if response.returncode == 0 and re.fullmatch(rb'\d{3}', response.stdout):
            return int(response.stdout)
        return None

    def call(self, method, url, key, headers=None, file=None):
        require(method in ('HEAD', 'PUT'), 'method_not_allowed')
        verify_url(url, key, utc())
        command = ['curl', '-q', '-sS', '--http1.1', '--proto', '=https', '--connect-timeout', '12',
                   '--max-time', '80' if file else '18', '--dump-header', '-', '--output', '/dev/null',
                   '--write-out', '\nW3HTTP:%{http_code}\n', '--config', '-']
        for key, value in (headers or {}).items():
            require(re.fullmatch('[a-z0-9-]+', key) and all(31 < ord(c) < 127 for c in value), 'bad_request_header')
            command += ['--header', f'{key}: {value}']
        pass_fds = ()
        if method == 'HEAD':
            command += ['--head']
        elif file is not None:
            pass_fds = (file.fileno(),)
            command += ['--header', 'Expect: 100-continue', '--expect100-timeout', '5',
                        '--upload-file', f'/proc/self/fd/{file.fileno()}']
        else:
            command += ['--request', 'PUT', '--data-binary', '', '--header', 'Expect:']
        result = subprocess.run(command, input=('url = ' + json.dumps(url) + '\n').encode(),
                                capture_output=True, pass_fds=pass_fds, timeout=85)
        require(result.returncode == 0 and len(result.stdout) < 65536, 'oss_transport_error')
        raw = result.stdout.decode('iso-8859-1')
        statuses = re.findall(r'^W3HTTP:(\d{3})$', raw, re.M)
        require(len(statuses) == 1, 'oss_response_invalid')
        chunks = re.split(r'(?m)^HTTP/[^\r\n]+\r?\n', raw)
        require(len(chunks) >= 2, 'oss_response_invalid')
        pairs = {}
        for line in chunks[-1].splitlines():
            if not line:
                break
            name, sep, value = line.partition(':')
            name = name.lower()
            if not sep or not (name.startswith(META) or name in {'content-length', 'etag', 'x-oss-request-id',
                    'x-oss-hash-crc64ecma', 'x-oss-meta-sha256'}):
                continue
            require(name not in pairs, 'ambiguous_response_header')
            pairs[name] = value.strip()
        return Reply(int(statuses[0]), pairs)


def unseal(raw, key):
    envelope = parse(raw)
    require(isinstance(envelope, dict) and envelope.get('compression') == 'gzip', 'unsupported_envelope')
    try:
        secret = key.decrypt(b64(envelope.get('wrapped_key'), 512), padding.OAEP(
            mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None))
        nonce = b64(envelope.get('nonce'), 12)
        require(len(secret) == 32 and len(nonce) == 12, 'invalid_cipher_parameters')
        clear = AESGCM(secret).decrypt(nonce, b64(envelope.get('ciphertext'), MAX_TICKET_ENVELOPE_BYTES), None)
    except (ValueError, InvalidTag, TypeError) as exc:
        raise Hold('sealed_ticket_authentication_failed') from exc
    return parse(unzip(clear))


class Consumer:
    def __init__(self, home, approved, key, transport, archives, *, clock=utc, stable_issuer=False):
        self.home = home
        self.approved = approved
        self.items = {i['requestId']: i['object'] for i in approved['items']}
        self.key = key
        self.transport = transport
        self.archives = archives
        self.clock = clock
        self.stable_issuer = stable_issuer

    def publish_ack(self, request, path, seen):
        if seen.get('acknowledged') and not seen.get('published'):
            self.archives.publish(request, seen['attempt'])
            atomic(path, {**seen, 'published': True})

    def publish_pending(self):
        for request in self.items:
            path = self.home / f'{request}.attempt.json'
            if path.exists():
                self.publish_ack(request, path, parse(path.read_bytes()))

    def renew_head(self, headers):
        names = tuple(META + k for k in ('poll-renewal', 'poll-renewal-sha256', 'poll-until'))
        values = [headers.get(name) for name in names]
        if all(v is None for v in values):
            return False
        require(all(isinstance(v, str) and v for v in values), 'incomplete_poll_renewal')
        envelope = b64(values[0], MAX_TICKET_ENVELOPE_BYTES)
        digest = sha(envelope)
        require(digest == values[1], 'poll_renewal_digest_mismatch')
        ticket = unseal(envelope, self.key)
        ctl = ticket.get('control') if isinstance(ticket, dict) else None
        require(isinstance(ctl, dict) and ctl.get('kind') == 'wave3.mailbox-head-renewal.v1', 'wrong_poll_renewal_kind')
        declared = deadline(values[2])
        require(deadline(str(ctl.get('validUntil'))) == declared and self.clock() < declared,
                'poll_renewal_deadline_mismatch')
        url = ctl.get('poll')
        effective = verify_url(url, MAILBOX, self.clock())
        require(effective <= declared, 'poll_renewal_exceeds_declared_limit')
        lease = self.home / 'poll.json'
        if lease.exists():
            current = parse(private_bytes(lease))
            try:
                previous = verify_url(current.get('head'), MAILBOX, self.clock())
                if previous >= effective:
                    return False
            except Hold as exc:
                if str(exc) != 'signed_url_expired':
                    raise
        atomic(lease, {'head': url, 'valid_until_utc': effective.isoformat(),
                       'renewed_at_utc': self.clock().isoformat(), 'sealed_sha256': digest})
        return True

    def run_ticket(self, response):
        if response.status == 404:
            return 'mailbox_empty'
        header = response.headers
        require(response.status == 200 and header.get('content-length') == '0'
                and header.get(META + 'channel') == 'v1', 'invalid_mailbox_head')
        state = header.get(META + 'state')
        if state == 'ready':
            queue = header.get(META + 'queue')
            require(parse(unzip(b64(queue, 8192))) == self.approved, 'queue_outside_pinned_manifest')
            proof_path = self.home / 'ready-proof.json'
            if not proof_path.exists():
                unsigned_status = self.transport.anonymous_mailbox_head()
                require(unsigned_status in (403, 404), 'mailbox_privacy_unconfirmed')
                request_id = header.get('x-oss-request-id', '')
                require(re.fullmatch(r'[A-Za-z0-9_-]{6,128}', request_id), 'mailbox_head_missing_request_id')
                atomic(proof_path, {'at_utc': self.clock().isoformat(), 'head_http': 200,
                                    'anonymous_head_http': unsigned_status, 'content_length': 0,
                                    'channel': 'v1', 'state': 'ready', 'request_id': request_id,
                                    'approved_batches': sorted(x['batch'] for x in self.items.values()),
                                    'oss_body_gets': 0})
            return 'mailbox_ready'
        if state == 'ack':
            request = header.get(META + 'request')
            attempt = header.get(META + 'attempt', '')
            if request in self.items and valid_attempt(attempt):
                path = self.home / f'{request}.attempt.json'
                seen = parse(path.read_bytes()) if path.exists() else {}
                if (persisted_attempt(seen.get('attempt')) == attempt and seen.get('deadline') == header.get(META + 'deadline')
                        and seen.get('queue_sha256') == sha(header.get(META + 'queue', '').encode())
                        and not seen.get('acknowledged')):
                    accepted = {**seen, 'attempt': attempt, 'acknowledged': True, 'ack_reconciled_at_utc': self.clock().isoformat()}
                    atomic(path, accepted)
                    self.publish_ack(request, path, accepted)
            return 'mailbox_head_renewed' if self.renew_head(header) else 'mailbox_acknowledged'
        require(state == 'issued', 'invalid_mailbox_state')
        request = header.get(META + 'request')
        obj = self.items.get(request)
        require(obj is not None, 'unknown_request')
        attempt = header.get(META + 'attempt', '')
        require(valid_attempt(attempt), 'invalid_attempt')
        until_text = header.get(META + 'deadline', '')
        until = deadline(until_text)
        require((until - self.clock()).total_seconds() > MIN_ACK_SECONDS, 'ticket_deadline_too_close')
        queue = header.get(META + 'queue')
        require(parse(unzip(b64(queue, 8192))) == self.approved, 'queue_outside_pinned_manifest')
        sealed = ticket_envelope(header)
        sealed_sha = sha(sealed)
        require(sealed_sha == header.get(META + 'ticket-sha256'), 'ticket_digest_mismatch')
        attempt_file = self.home / f'{request}.attempt.json'
        seen = parse(attempt_file.read_bytes()) if attempt_file.exists() else {}
        prior = persisted_attempt(seen.get('attempt'))
        retired = seen.get('retired_attempts', [])
        require(attempt not in retired and not older_decimal(attempt, prior), 'stale_attempt')
        if attempt == prior:
            require(seen.get('sealed_sha256') == sealed_sha, 'same_attempt_changed')
        ticket = unseal(sealed, self.key)
        require(isinstance(ticket, dict) and ticket.get('objects') == [obj], 'ticket_object_outside_allowlist')
        ctl = ticket.get('control') or {}
        require(isinstance(ctl, dict) and ctl.get('requestId') == request and control_attempt_matches(ctl.get('attempt'), attempt)
                and str(ctl.get('deadline')) == until_text, 'ticket_control_mismatch')
        key = obj['objectKey']
        require(key == PREFIX + obj['sha256'], 'archive_key_outside_allowlist')
        all_urls = ticket.get('tickets') or {}
        require(isinstance(all_urls, dict) and set(all_urls) == {obj['sha256']}, 'ticket_url_outside_allowlist')
        urls = all_urls[obj['sha256']]
        require(isinstance(urls, dict) and set(urls) == {'key', 'size', 'head', 'put'}
                and urls['key'] == key and urls['size'] == obj['bytes'] and urls['head'] != urls['put'], 'invalid_archive_routes')
        for url, expected in ((urls['head'], key), (urls['put'], key), (ctl.get('poll'), MAILBOX), (ctl.get('ack'), MAILBOX)):
            verify_url(url, expected, self.clock())
        require(ctl['poll'] != ctl['ack'], 'invalid_control_routes')
        require(self.stable_issuer, 'issuer_exclusive_unexpired_attempt_unconfirmed')
        if seen.get('acknowledged') and attempt == prior:
            self.publish_ack(request, attempt_file, seen)
            return 'repeat_acknowledged_attempt'

        def fresh():
            require((until - self.clock()).total_seconds() > MIN_ACK_SECONDS, 'ticket_deadline_too_close')
            live = self.transport.call('HEAD', ctl['poll'], MAILBOX)
            wanted = ['channel', 'state', 'request', 'attempt', 'deadline', 'queue', 'ticket-sha256']
            require(live.status == 200 and live.headers.get('content-length') == '0'
                    and all(live.headers.get(META + k) == header.get(META + k) for k in wanted),
                    'mailbox_attempt_replaced')

        fresh()
        if not seen.get('admitted'):
            self.archives.admit_new(request, obj)
        if prior and prior != attempt:
            retired = [*retired, prior]
        active = {'attempt': attempt, 'retired_attempts': retired, 'sealed_sha256': sealed_sha,
                  'deadline': until_text, 'queue_sha256': sha(queue.encode()), 'admitted': True}
        atomic(attempt_file, active)
        atomic(self.home / 'poll.json', {'head': ctl['poll']})
        self.archives.consume(request, obj, urls, fresh)
        fresh()
        ack_headers = {META + k: header[META + k] for k in ('channel', 'request', 'attempt', 'deadline', 'queue')}
        ack_headers.update({META + 'state': 'ack', 'content-type': 'application/octet-stream', 'content-length': '0'})
        reply = self.transport.call('PUT', ctl['ack'], MAILBOX, ack_headers)
        require(reply.status == 200, 'mailbox_ack_rejected')
        accepted = {**active, 'acknowledged': True, 'ack_at_utc': self.clock().isoformat()}
        atomic(attempt_file, accepted)
        self.publish_ack(request, attempt_file, accepted)
        return 'archive_acknowledged'


def poll_once(transport, home, boot):
    lease = home / 'poll.json'
    bootstrap = boot.get('head')
    poll = parse(private_bytes(lease)).get('head') if lease.exists() else bootstrap
    try:
        return transport.call('HEAD', poll, MAILBOX)
    except Hold as exc:
        if str(exc) != 'signed_url_expired':
            raise
        if poll == bootstrap:
            raise Hold('awaiting_fresh_private_bootstrap') from exc
    try:
        return transport.call('HEAD', bootstrap, MAILBOX)
    except Hold as exc:
        if str(exc) == 'signed_url_expired':
            raise Hold('awaiting_fresh_private_bootstrap') from exc
        raise


def main():
    global HOST, MAILBOX, PREFIX
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--once', action='store_true')
    parser.add_argument('--config', required=True, type=Path, help='owner-private runtime profile JSON')
    args = parser.parse_args()
    settings = parse(private_bytes(args.config))
    HOST = settings['oss_host']
    MAILBOX, PREFIX = settings['mailbox_key'], settings['object_prefix']
    require(re.fullmatch(r'[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?', HOST) is not None, 'invalid_config_host')
    require(re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9/_-]*', MAILBOX) is not None
            and re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9/_-]*/', PREFIX) is not None,
            'invalid_config_object_scope')
    home = Path(settings['runtime_dir']).absolute()
    scope = home.lstat()
    require(stat.S_ISDIR(scope.st_mode) and scope.st_uid == os.getuid() and not scope.st_mode & 0o077,
            'private_runtime_directory_required')
    approved_raw = private_bytes(home / 'approved.json')
    require(sha(approved_raw) == settings['approved_manifest_sha256'], 'manifest_pin_mismatch')
    approved = parse(approved_raw)
    allowed = settings['approved_batches']
    items = approved['items']
    require(approved['schema'] == 'wave3.oss-mailbox.v1' and len(items) == len(allowed)
            and {x['object']['batch'] for x in items} == set(allowed)
            and len({x['requestId'] for x in items}) == len(items)
            and all(re.fullmatch('[a-zA-Z0-9_.-]{1,128}', x['requestId']) and x['requestId'] not in ('.', '..') for x in items),
            'manifest_scope_mismatch')
    secret = Path(settings['recipient_key_path'])
    key = serialization.load_pem_private_key(private_bytes(secret), None)
    cert = serialization.load_pem_public_key(approved['recipientPem'].encode())
    require(cert.public_numbers() == key.public_key().public_numbers(), 'recipient_key_mismatch')
    from archive_release import Archives
    transport = OSS()
    consumer = Consumer(home, approved, key, transport, Archives(home, transport, settings))
    with os.fdopen(os.open(home / 'consumer.lock', os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW, 0o600), 'r+b') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            if args.once:
                print('consumer_already_running')
                return
            raise
        while True:
            try:
                consumer.publish_pending()
                boot = parse(private_bytes(home / 'bootstrap.json'))
                consumer.stable_issuer = boot.get('issuer_holds_attempt_until_deadline') is True
                status = consumer.run_ticket(poll_once(transport, home, boot))
            except FileNotFoundError:
                status = 'awaiting_private_bootstrap' if not (home / 'bootstrap.json').exists() else 'required_local_file_missing'
            except Hold as exc:
                status = str(exc)
            except (OSError, KeyError, TypeError, ValueError, InvalidSignature, tarfile.TarError,
                    zipfile.BadZipFile, subprocess.SubprocessError) as exc:
                status = 'local_or_transport_error_' + type(exc).__name__
            atomic(home / 'heartbeat.json', {'at_utc': utc().isoformat(), 'status': status, 'pid': os.getpid(), 'oss_body_gets': 0})
            if args.once:
                print(status)
                return
            time.sleep(10)


if __name__ == '__main__':
    sys.modules.setdefault('wave3_mailbox', sys.modules[__name__])
    main()
