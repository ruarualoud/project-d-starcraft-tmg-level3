"""Offline mailbox protocol and unlink journal regression tests."""

import base64
import ctypes
import datetime as dt
import gzip
import io
import json
import os
import tarfile
import tempfile
import unittest
import zipfile
from pathlib import Path
from urllib.parse import quote
from unittest.mock import patch

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ed25519, padding, rsa
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from archive_release import Archives, verified_zip_metadata
from archive_member_verifier import make_guard
from wave3_mailbox import Consumer, Hold, HOST, MAILBOX, MAX_TICKET_ENVELOPE_BYTES, META, PREFIX, Reply, atomic, deadline, poll_once, private_bytes, sha


OLD = "0" * 40  # synthetic fixture SHA


class LegacyArchiveMetadata(unittest.TestCase):
    def test_normalizes_only_matching_independently_verified_alias(self):
        raw = b'{"index_fileId":"fixture-index","drive_status":"uploaded","members":2}'
        proof = {
            'index': {'id': 'fixture-index', 'owner_only': True},
            'volume': {'id': 'fixture-volume', 'owner_only': True},
            'legacy_metadata': {'schema': 'wave3.legacy-drive-attestation.v1',
                                'metadata_sha256': sha(raw), 'index_id': 'fixture-index',
                                'volume_id': 'fixture-volume'},
        }
        self.assertEqual(verified_zip_metadata(raw, proof),
                         dict(json.loads(raw), index_file_id='fixture-index', drive_status='仅所有者'))
        for altered in (
                {},
                dict(proof, index={'id': 'fixture-index', 'owner_only': False}),
                dict(proof, volume={'id': 'other-volume', 'owner_only': True}),
                dict(proof, legacy_metadata=dict(proof['legacy_metadata'], metadata_sha256='0' * 64)),
                dict(proof, legacy_metadata=dict(proof['legacy_metadata'], index_id='other-index'))):
            with self.subTest(altered=altered), self.assertRaisesRegex(Hold, 'legacy_drive_attestation'):
                verified_zip_metadata(raw, altered)
        with self.assertRaisesRegex(Hold, 'legacy_drive_attestation'):
            verified_zip_metadata(raw.replace(b'fixture-index', b'different-id'), proof)
        current = b'{"index_file_id":"current-index","drive_status":"private"}'
        self.assertEqual(verified_zip_metadata(current, {}), json.loads(current))


class FakeOSS:
    def __init__(self):
        self.header = {}
        self.ack_calls = []
        self.fail_once_after_ack = False

    def anonymous_mailbox_head(self):
        return 403

    def call(self, method, url, key, headers=None, file=None):
        assert key == MAILBOX and file is None
        if method == 'HEAD':
            return Reply(200, self.header.copy())
        assert method == 'PUT' and headers[META + 'state'] == 'ack' and headers['content-length'] == '0'
        self.ack_calls.append(headers.copy())
        self.header = {k: v for k, v in headers.items() if k.startswith(META) or k == 'content-length'}
        if self.fail_once_after_ack:
            self.fail_once_after_ack = False
            raise Hold('fake_process_exit_after_ack')
        return Reply(200, {})


class FakeArchive:
    def __init__(self):
        self.removed = set()
        self.completions = set()
        self.publications = []
        self.crash_after_first_release = False
        self.replace_mailbox = None
        self.admission_reason = None

    def admit_new(self, request, obj):
        if self.admission_reason:
            raise Hold(self.admission_reason)

    def consume(self, request, obj, urls, fresh):
        fresh()
        if self.replace_mailbox:
            self.replace_mailbox()
        self.removed.add((request, 'tar'))
        if self.crash_after_first_release:
            self.crash_after_first_release = False
            raise Hold('fake_crash_after_tar')
        fresh()
        self.removed.add((request, 'zip'))
        self.completions.add(request)

    def publish(self, request, attempt):
        assert request in self.completions
        self.publications.append((request, attempt))


class FakeDataOSS:
    def __init__(self):
        self.obj = None
        self.put_calls = 0
        self.bad_crc = False

    def call(self, method, url, key, headers=None, file=None):
        assert key == self.obj['objectKey']
        if method == 'PUT':
            assert headers['x-oss-forbid-overwrite'] == 'true' and headers['content-type'] == 'application/octet-stream'
            assert file is not None and sha(file.read()) == self.obj['sha256']
            self.put_calls += 1
            return Reply(200, {})
        assert method == 'HEAD' and file is None
        if not self.put_calls:
            return Reply(404, {})
        return Reply(200, {'content-length': str(self.obj['bytes']), 'x-oss-request-id': 'fixture-archive-head',
                           'x-oss-hash-crc64ecma': 'invalid' if self.bad_crc else self.obj['crc64Ecma']})


class Offline(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.key = rsa.generate_private_key(public_exponent=65537, key_size=2048)

    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix='wave3-mailbox-offline-')
        self.addCleanup(temp.cleanup)
        self.home = Path(temp.name)
        self.now = dt.datetime.now(dt.timezone.utc).replace(microsecond=0)
        self.oss = FakeOSS()
        self.arch = FakeArchive()
        digest = '3' * 64
        self.object = {'batch': '100', 'objectKey': PREFIX + digest, 'bytes': 29, 'sha256': digest}
        self.request = 'w3-100-test'
        self.manifest = {'schema': 'wave3.oss-mailbox.v1', 'items': [{'object': self.object, 'requestId': self.request}]}

    def client(self, stable=True, home=None):
        return Consumer(home or self.home, self.manifest, self.key, self.oss, self.arch,
                        clock=lambda: self.now, stable_issuer=stable)

    def url(self, key, method):
        date = self.now.strftime('%Y%m%dT%H%M%SZ')
        return (f'https://{HOST}/{quote(key, safe="")}?x-oss-signature-version=OSS4-HMAC-SHA256&'
                f'x-oss-credential=fixture&x-oss-date={date}&x-oss-expires=900&x-oss-signature={method}')

    def issued(self, attempt, seconds=180, *, bad_key=False):
        until = (self.now + dt.timedelta(seconds=seconds)).isoformat()
        key = self.object['objectKey']
        dest = key + '/forbidden' if bad_key else key
        clear = {'objects': [self.object], 'tickets': {self.object['sha256']:
                 {'key': key, 'size': self.object['bytes'], 'head': self.url(dest, 'head'), 'put': self.url(key, 'put')}},
                 'control': {'requestId': self.request, 'attempt': attempt, 'deadline': until,
                             'ack': self.url(MAILBOX, 'ack'), 'poll': self.url(MAILBOX, 'poll')}}
        encode = lambda raw: base64.b64encode(raw).decode('ascii')
        sealed = self.seal(clear)
        header = {'content-length': '0', META + 'channel': 'v1', META + 'state': 'issued', META + 'request': self.request,
                  META + 'attempt': str(attempt), META + 'deadline': until, META + 'ticket': encode(sealed),
                  META + 'ticket-sha256': sha(sealed), META + 'queue': encode(gzip.compress(json.dumps(self.manifest).encode()))}
        self.oss.header = header.copy()
        return Reply(200, header)

    def seal(self, clear):
        secret, nonce = os.urandom(32), os.urandom(12)
        encode = lambda raw: base64.b64encode(raw).decode('ascii')
        wrap = self.key.public_key().encrypt(secret, padding.OAEP(mgf=padding.MGF1(hashes.SHA256()),
                                                                 algorithm=hashes.SHA256(), label=None))
        cipher = AESGCM(secret).encrypt(nonce, gzip.compress(json.dumps(clear).encode()), None)
        return json.dumps({'compression': 'gzip', 'wrapped_key': encode(wrap), 'nonce': encode(nonce),
                           'ciphertext': encode(cipher)}).encode()

    def renewal(self, *, poll=None, end=None):
        url = poll or self.url(MAILBOX, 'renewed-head').replace('expires=900', 'expires=7200')
        limit = end or (self.now + dt.timedelta(hours=2)).isoformat()
        envelope = self.seal({'control': {'kind': 'wave3.mailbox-head-renewal.v1', 'poll': url, 'validUntil': limit}})
        return Reply(200, {'content-length': '0', META + 'channel': 'v1', META + 'state': 'ack',
                           META + 'poll-renewal': base64.b64encode(envelope).decode(),
                           META + 'poll-renewal-sha256': sha(envelope), META + 'poll-until': limit}), url

    def test_ack_renews_poll_without_sending_ack_or_releasing(self):
        lease = self.home / 'poll.json'
        atomic(lease, {'head': self.url(MAILBOX, 'old')})
        response, new = self.renewal()
        self.assertEqual(self.client().run_ticket(response), 'mailbox_head_renewed')
        self.assertEqual(json.loads(private_bytes(lease))['head'], new)
        self.assertEqual(self.client().run_ticket(response), 'mailbox_acknowledged')
        self.assertFalse(self.oss.ack_calls or self.arch.removed)

    def test_renewal_rejects_wrong_digest_path_and_expiry(self):
        lease = self.home / 'poll.json'
        atomic(lease, {'head': self.url(MAILBOX, 'old')})
        baseline = lease.read_bytes()
        response, _ = self.renewal()
        response.headers[META + 'poll-renewal-sha256'] = '0' * 64
        with self.assertRaisesRegex(Hold, 'poll_renewal_digest_mismatch'):
            self.client().run_ticket(response)
        response, _ = self.renewal(poll=self.url(PREFIX + 'x', 'wrong'))
        with self.assertRaisesRegex(Hold, 'signed_url_out_of_scope'):
            self.client().run_ticket(response)
        response, _ = self.renewal(end=(self.now - dt.timedelta(seconds=1)).isoformat())
        with self.assertRaisesRegex(Hold, 'poll_renewal_deadline_mismatch'):
            self.client().run_ticket(response)
        self.assertEqual(lease.read_bytes(), baseline)
        self.assertFalse(self.oss.ack_calls or self.arch.removed)

    def test_old_renewal_does_not_reduce_a_usable_new_lease(self):
        lease = self.home / 'poll.json'
        long_url = self.url(MAILBOX, 'much-newer').replace('expires=900', 'expires=10800')
        atomic(lease, {'head': long_url})
        response, _ = self.renewal()
        self.assertEqual(self.client().run_ticket(response), 'mailbox_acknowledged')
        self.assertEqual(json.loads(private_bytes(lease))['head'], long_url)

    def test_expired_poll_and_bootstrap_wait_for_private_replacement(self):
        class Expired:
            def call(self, method, url, key):
                assert method == 'HEAD' and key == MAILBOX
                raise Hold('signed_url_expired')
        atomic(self.home / 'poll.json', {'head': self.url(MAILBOX, 'stale-poll')})
        with self.assertRaisesRegex(Hold, 'awaiting_fresh_private_bootstrap'):
            poll_once(Expired(), self.home, {'head': self.url(MAILBOX, 'stale-bootstrap')})

    def test_new_ticket_waits_at_high_water_but_inflight_and_reissue_continue(self):
        issued = self.issued(1)
        self.arch.admission_reason = 'archive_deferred_above_build_floor'
        with self.assertRaisesRegex(Hold, 'archive_deferred_above_build_floor'):
            self.client().run_ticket(issued)
        self.assertFalse((self.home / f'{self.request}.attempt.json').exists())
        self.assertFalse(self.arch.removed or self.oss.ack_calls)
        self.arch.admission_reason = None
        self.arch.crash_after_first_release = True
        with self.assertRaisesRegex(Hold, 'fake_crash_after_tar'):
            self.client().run_ticket(issued)
        self.arch.admission_reason = 'archive_deferred_no_pending_build'
        self.assertEqual(self.client().run_ticket(issued), 'archive_acknowledged')
        self.assertEqual(self.client().run_ticket(self.issued(2)), 'archive_acknowledged')
        self.assertEqual(len(self.arch.removed), 2)

    def test_archive_admission_reads_pending_build_and_actual_free_bytes(self):
        worker = Archives.__new__(Archives)
        worker.archive_reserve_bytes = None
        worker.home = self.home
        worker.run = self.home / 'run'
        worker.run.mkdir()
        checkpoint = self.home / 'fixture-checkpoint.json'
        worker.checkpoint = checkpoint
        worker.frozen_commit = OLD
        state = {'old_sha': OLD, 'storage_watch': {'build_min_bytes': 100}, 'queue': []}
        atomic(checkpoint, state)
        with self.assertRaisesRegex(Hold, 'archive_deferred_no_pending_build'):
            worker.admit_new(self.request, self.object)
        state['queue'] = [{'kind': 'build', 'status': 'pending'}]
        atomic(checkpoint, state)
        with patch('archive_release.count_free', return_value=100):
            with self.assertRaisesRegex(Hold, 'archive_deferred_above_build_floor'):
                worker.admit_new(self.request, self.object)
        with patch('archive_release.count_free', return_value=99):
            worker.admit_new(self.request, self.object)
        worker.archive_reserve_bytes = 280
        state['queue'].clear()
        atomic(checkpoint, state)
        with patch('archive_release.count_free', return_value=279):
            worker.admit_new(self.request, self.object)
        with patch('archive_release.count_free', return_value=280):
            with self.assertRaisesRegex(Hold, 'archive_reserve_already_available'):
                worker.admit_new(self.request, self.object)
        worker.archive_reserve_bytes = True
        with self.assertRaisesRegex(Hold, 'invalid_archive_reserve'):
            worker.admit_new(self.request, self.object)
        atomic(worker.journal(self.request), {'request': self.request, 'object': self.object})
        state['queue'].clear()
        atomic(checkpoint, state)
        worker.admit_new(self.request, self.object)

    def test_expired_ticket_no_release_or_ack(self):
        with self.assertRaisesRegex(Hold, 'ticket_deadline_too_close'):
            self.client().run_ticket(self.issued(1, -2))
        self.assertFalse(self.arch.removed or self.oss.ack_calls)

    def test_ready_checks_pinned_queue_and_writes_empty_private_head_proof(self):
        issued = self.issued(1)
        headers = {'content-length': '0', 'x-oss-request-id': 'fixture-request', META + 'channel': 'v1',
                   META + 'state': 'ready', META + 'queue': issued.headers[META + 'queue']}
        self.assertEqual(self.client().run_ticket(Reply(200, headers)), 'mailbox_ready')
        proof = json.loads((self.home / 'ready-proof.json').read_bytes())
        self.assertEqual((proof['anonymous_head_http'], proof['content_length'], proof['approved_batches']), (403, 0, ['100']))
        self.assertFalse(self.arch.removed or self.oss.ack_calls)

    def test_destination_scope_and_digest_guard(self):
        with self.assertRaisesRegex(Hold, 'signed_url_out_of_scope'):
            self.client().run_ticket(self.issued(1, bad_key=True))
        ticket = self.issued(1)
        ticket.headers[META + 'ticket-sha256'] = 'x'
        with self.assertRaisesRegex(Hold, 'ticket_digest_mismatch'):
            self.client().run_ticket(ticket)
        self.assertFalse(self.arch.removed or self.oss.ack_calls)

    def test_repeated_same_attempt_is_noop(self):
        issued = self.issued(1)
        self.assertEqual(self.client().run_ticket(issued), 'archive_acknowledged')
        self.assertEqual(self.client().run_ticket(issued), 'repeat_acknowledged_attempt')
        self.assertEqual(len(self.oss.ack_calls), 1)
        self.assertEqual(len(self.arch.removed), 2)
        self.assertEqual(self.oss.ack_calls[0][META + 'queue'], issued.headers[META + 'queue'])

    def test_uuid_raw_ack_and_replay(self):
        attempt = 'a116db31-a2b7-42e5-a2c7-9eb023884d90'
        issued = self.issued(attempt)
        self.assertEqual(self.client().run_ticket(issued), 'archive_acknowledged')
        self.assertEqual(self.client().run_ticket(issued), 'repeat_acknowledged_attempt')
        self.assertEqual(self.oss.ack_calls[0][META + 'attempt'], attempt)
        journal = json.loads((self.home / f'{self.request}.attempt.json').read_bytes())
        self.assertEqual(journal['attempt'], attempt)
        self.assertEqual(len(self.oss.ack_calls), 1)

    def test_uuid_stale_attempt_cannot_replace_newer_one(self):
        old = self.issued('a116db31-a2b7-42e5-a2c7-9eb023884d90')
        self.client().run_ticket(old)
        self.client().run_ticket(self.issued('b116db31-a2b7-42e5-a2c7-9eb023884d90'))
        with self.assertRaisesRegex(Hold, 'stale_attempt'):
            self.client().run_ticket(old)
        self.assertEqual(len(self.oss.ack_calls), 2)

    def test_uuid_terminal_reissue_and_ack_crash_reconciles_raw_attempt(self):
        self.client().run_ticket(self.issued('a116db31-a2b7-42e5-a2c7-9eb023884d90'))
        new = 'b116db31-a2b7-42e5-a2c7-9eb023884d90'
        self.oss.fail_once_after_ack = True
        with self.assertRaisesRegex(Hold, 'fake_process_exit_after_ack'):
            self.client().run_ticket(self.issued(new))
        self.assertEqual(self.client().run_ticket(Reply(200, self.oss.header.copy())), 'mailbox_acknowledged')
        self.assertEqual(len(self.arch.removed), 2)
        self.assertEqual(len(self.oss.ack_calls), 2)
        self.assertEqual(self.arch.publications[-1], (self.request, new))

    def test_invalid_attempts_are_rejected(self):
        for value in ('', '0', '01', '1100567890', 'a116db31-a2b7-12e5-a2c7-9eb023884d90',
                      'a116db31-a2b7-42e5-72c7-9eb023884d90', 'A116DB31-A2B7-42E5-A2C7-9EB023884D90'):
            with self.subTest(value=value), self.assertRaisesRegex(Hold, 'invalid_attempt'):
                self.client().run_ticket(self.issued(value))
        self.assertFalse(self.oss.ack_calls or self.arch.removed)

    def test_default_plain_and_gzip_wrappers_open_same_long_ticket(self):
        original_url = self.url
        self.url = lambda key, method: original_url(key, method) + '&x-oss-security-token=' + 'a9zQ' * 600
        issued = self.issued(1)
        envelope = base64.b64decode(issued.headers[META + 'ticket'], validate=True)
        for mode in (None, 'base64', 'gzip-base64'):
            with self.subTest(mode=mode):
                headers = issued.headers.copy()
                if mode is not None:
                    headers[META + 'ticket-encoding'] = mode
                if mode == 'gzip-base64':
                    headers[META + 'ticket'] = base64.b64encode(gzip.compress(envelope)).decode('ascii')
                self.oss.header = headers.copy()
                location = self.home / (mode or 'default')
                location.mkdir()
                self.assertEqual(self.client(home=location).run_ticket(Reply(200, headers)), 'archive_acknowledged')
                state = json.loads((location / f'{self.request}.attempt.json').read_bytes())
                self.assertEqual(state['sealed_sha256'], sha(envelope))
                self.assertNotIn(META + 'ticket-encoding', self.oss.ack_calls[-1])
        self.assertTrue(all(ack == self.oss.ack_calls[0] for ack in self.oss.ack_calls))

    def test_unsupported_and_oversized_ticket_wrappers_fail_closed(self):
        issued = self.issued(1)
        headers = issued.headers.copy()
        headers[META + 'ticket-encoding'] = 'unknown'
        with self.assertRaisesRegex(Hold, 'unsupported_ticket_encoding'):
            self.client().run_ticket(Reply(200, headers))
        headers[META + 'ticket-encoding'] = 'gzip-base64'
        headers[META + 'ticket'] = base64.b64encode(gzip.compress(b'x' * (MAX_TICKET_ENVELOPE_BYTES + 1))).decode('ascii')
        with self.assertRaisesRegex(Hold, 'inflated_length_exceeded'):
            self.client().run_ticket(Reply(200, headers))
        self.assertFalse(self.arch.removed or self.oss.ack_calls)

    def test_compressed_ticket_checks_digest_after_unpacking(self):
        issued = self.issued(1)
        headers = issued.headers.copy()
        compressed = gzip.compress(base64.b64decode(headers[META + 'ticket'], validate=True))
        headers[META + 'ticket-encoding'] = 'gzip-base64'
        headers[META + 'ticket'] = base64.b64encode(compressed).decode('ascii')
        headers[META + 'ticket-sha256'] = sha(compressed)
        with self.assertRaisesRegex(Hold, 'ticket_digest_mismatch'):
            self.client().run_ticket(Reply(200, headers))
        self.assertFalse(self.arch.removed or self.oss.ack_calls)

    def test_same_attempt_different_envelope_is_rejected(self):
        self.client().run_ticket(self.issued(1))
        with self.assertRaisesRegex(Hold, 'same_attempt_changed'):
            self.client().run_ticket(self.issued(1))
        self.assertEqual(len(self.oss.ack_calls), 1)

    def test_terminal_reissued_attempt_ack_without_repeated_unlink(self):
        self.client().run_ticket(self.issued(1))
        self.client().run_ticket(self.issued(2))
        self.assertEqual(len(self.arch.removed), 2)
        self.assertEqual([a[META + 'attempt'] for a in self.oss.ack_calls], ['1', '2'])

    def test_old_attempt_cannot_replace_current_issued(self):
        old = self.issued(1)
        self.arch.replace_mailbox = lambda: self.issued(2)
        with self.assertRaisesRegex(Hold, 'mailbox_attempt_replaced'):
            self.client().run_ticket(old)
        self.assertFalse(self.oss.ack_calls)
        self.assertEqual(self.oss.header[META + 'state'], 'issued')
        self.assertEqual(self.oss.header[META + 'attempt'], '2')
        self.arch.replace_mailbox = None
        self.client().run_ticket(Reply(200, self.oss.header.copy()))
        with self.assertRaisesRegex(Hold, 'stale_attempt'):
            self.client().run_ticket(old)
        self.assertEqual(len(self.oss.ack_calls), 1)

    def test_crash_after_one_release_resumes_same_attempt(self):
        issued = self.issued(1)
        self.arch.crash_after_first_release = True
        with self.assertRaisesRegex(Hold, 'fake_crash_after_tar'):
            self.client().run_ticket(issued)
        self.assertEqual(self.arch.removed, {(self.request, 'tar')})
        self.assertFalse(self.oss.ack_calls)
        self.client().run_ticket(issued)
        self.assertEqual(len(self.arch.removed), 2)
        self.assertEqual(len(self.oss.ack_calls), 1)

    def test_crash_after_ack_reconciles_without_second_put(self):
        self.oss.fail_once_after_ack = True
        with self.assertRaisesRegex(Hold, 'fake_process_exit_after_ack'):
            self.client().run_ticket(self.issued(1))
        self.assertEqual(self.client().run_ticket(Reply(200, self.oss.header.copy())), 'mailbox_acknowledged')
        self.assertEqual(len(self.oss.ack_calls), 1)
        self.assertEqual(self.arch.publications, [(self.request, '1')])

    def test_missing_issuer_window_fails_closed(self):
        with self.assertRaisesRegex(Hold, 'issuer_exclusive_unexpired_attempt_unconfirmed'):
            self.client(stable=False).run_ticket(self.issued(1))
        self.assertFalse(self.arch.removed or self.oss.ack_calls)

    def test_real_atomic_release_recovers_from_unlink_before_receipt(self):
        worker = Archives.__new__(Archives)
        worker.run = self.home
        stored = self.home / 'fixture.tar'
        stored.write_bytes(b'fake object')
        st = stored.stat()
        obj = {'bytes': st.st_size, 'sourceInode': st.st_ino, 'sourceAllocatedBytes': st.st_blocks * 512,
               'sourceDevice': st.st_dev}
        journal = self.home / 'fixture.json'
        state = {'files': {}}
        atomic(journal, state)

        def crash():
            raise Hold('crash_after_unlink')

        with self.assertRaisesRegex(Hold, 'crash_after_unlink'):
            worker.release_file(journal, state, stored, obj, 'tar', sha(b'fake object'), after_unlink=crash)
        self.assertFalse(stored.exists())
        durable = json.loads(journal.read_bytes())
        self.assertEqual(durable['files']['tar']['status'], 'unlink_intent')
        worker.release_file(journal, durable, stored, obj, 'tar', sha(b'fake object'))
        self.assertEqual(durable['files']['tar']['status'], 'released')
        self.assertTrue(durable['files']['tar']['recovered_after_unlink'])

    def archive_fixture(self):
        local = self.home / 'sandbox'
        archive = local / 'archive'
        stage = archive / '100'
        stage.mkdir(parents=True)
        downloads = self.home / 'downloads'
        downloads.mkdir()
        evidence = self.home / 'evidence'
        evidence.mkdir()
        checkpoint = local.parent / 'fixture-checkpoint.json'
        atomic(checkpoint, {'old_sha': OLD})
        canonical = stage / '中文报告与最短复现.md'
        canonical.write_text(OLD, encoding='utf-8')
        plain = downloads / 'fixture.zip'
        with zipfile.ZipFile(plain, 'w') as z:
            z.write(canonical, canonical.name)
        zip_bytes = plain.read_bytes()
        private = ed25519.Ed25519PrivateKey.generate()
        cert = private.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)
        encoded = base64.b64encode(cert).decode('ascii')
        ciphertext = b'fixture encrypted data placeholder'
        chunk_sha = sha(ciphertext)
        msg = f'/{sha(zip_bytes)}/0\n{len(ciphertext)}\n{chunk_sha}\n'.encode('ascii')
        chunk = {'index': 0, 'file': 'chunk-000.cms', 'bytes': len(ciphertext), 'sha256': chunk_sha,
                 'signature': base64.b64encode(private.sign(msg)).decode('ascii')}
        manifest = json.dumps({'archive_sha256': sha(zip_bytes), 'chunks': [chunk]}).encode()
        source = stage / 'Wave4-v31-private-100-volume-000.tar'
        with tarfile.open(source, 'w') as tar:
            for name, body in [('manifest.json', manifest), (chunk['file'], ciphertext)]:
                info = tarfile.TarInfo(name)
                info.size = len(body)
                tar.addfile(info, io.BytesIO(body))
        raw = source.read_bytes()
        index = stage / 'Wave4-v31-private-100-index.json'
        atomic(index, {'archive_sha256': sha(zip_bytes), 'archive_bytes': len(zip_bytes),
                       'sender_public_der_base64': encoded, 'volumes': [{'chunks': [chunk]}]})
        index_sha = sha(index.read_bytes())
        atomic(archive / '100.verified.json', {'name': plain.name, 'bytes': len(zip_bytes), 'sha256': sha(zip_bytes),
               'members': 1, 'folder_id': 'fixture-folder', 'index_file_id': 'fixture-index', 'index_sha256': index_sha,
               'drive_status': '仅所有者', 'sender_public_der_base64': encoded,
               'volumes': [{'fileId': 'fixture-volume', 'bytes': len(raw), 'sha256': sha(raw)}]})
        atomic(self.home / 'drive-attestation.json', {'100': {
            'index': {'id': 'fixture-index', 'bytes': index.stat().st_size, 'sha256': index_sha, 'owner_only': True},
            'volume': {'id': 'fixture-volume', 'bytes': len(raw), 'sha256': sha(raw), 'owner_only': True}}})
        h = FakeDataOSS()
        worker = Archives.__new__(Archives)
        worker.home, worker.run, worker.archive, worker.downloads, worker.transport = self.home, local, archive, downloads, h
        worker.checkpoint = checkpoint
        worker.frozen_commit = OLD
        worker.guard = make_guard(evidence, None, None, OLD)
        worker.crc = ctypes.CDLL('liblzma.so.5').lzma_crc64
        worker.crc.argtypes = (ctypes.c_char_p, ctypes.c_size_t, ctypes.c_uint64)
        worker.crc.restype = ctypes.c_uint64
        ss, zs = source.stat(), plain.stat()
        obj = {'batch': '100', 'objectKey': PREFIX + sha(raw), 'sourcePath': str(source), 'bytes': len(raw),
               'sourceDevice': ss.st_dev, 'sourceInode': ss.st_ino, 'sourceAllocatedBytes': ss.st_blocks * 512,
               'sha256': sha(raw), 'crc64Ecma': str(worker.crc(raw, len(raw), 0)), 'sourcePlainZip': str(plain),
               'sourceZipBytes': len(zip_bytes), 'sourceZipSha256': sha(zip_bytes), 'sourceZipInode': zs.st_ino,
               'sourceZipAllocatedBytes': zs.st_blocks * 512, 'canonicalMembers': 1, 'verifiedSignatures': 1,
               'sourceIndexBytes': index.stat().st_size, 'sourceVolumeId': 'fixture-volume',
               'sourceIndexId': 'fixture-index', 'sourceIndexSha256': index_sha}
        h.obj = obj
        worker.sender_ed25519_spki = sha(cert)
        return worker, obj, source, plain, index, canonical, h

    def test_actual_archive_pipeline_preserves_files_on_bad_head_then_resumes(self):
        worker, obj, source, plain, index, canonical, h = self.archive_fixture()
        h.bad_crc = True
        with self.assertRaisesRegex(Hold, 'oss_head_integrity_mismatch'):
            worker.consume(self.request, obj, {'head': 'fixture', 'put': 'fixture'}, lambda: None)
        self.assertTrue(source.exists() and plain.exists())
        h.bad_crc = False
        worker.consume(self.request, obj, {'head': 'fixture', 'put': 'fixture'}, lambda: None)
        self.assertTrue(canonical.exists() and index.exists())
        self.assertFalse(source.exists() or plain.exists())
        worker.consume(self.request, obj, {'head': 'fixture', 'put': 'fixture'}, lambda: None)
        self.assertEqual(h.put_calls, 1)
        j = json.loads(worker.journal(self.request).read_bytes())
        self.assertEqual({e['status'] for e in j['files'].values()}, {'released'})

    def test_prior_zip_uses_real_receipt_after_admission_and_counts_only_tar(self):
        worker, obj, tar, bundle, index, canonical, transport = self.archive_fixture()
        worker.archive_reserve_bytes = 280
        atomic(worker.checkpoint, {'old_sha': OLD, 'storage_watch': {'build_min_bytes': 100}, 'queue': []})
        meta = json.loads((worker.archive / '100.verified.json').read_bytes())
        mapping = worker.canonical(bundle, obj, meta, None)
        original_zip = bundle.read_bytes()
        old = {'schema': 'wave3.zip_only_independent_recovery.v1', 'batch': '100', 'status': 'released',
               'independent_encrypted_recovery_objects_preserved': True, 'plaintext_canonical_members_preserved': True,
               'source_path': str(bundle), 'retained_signed_tar': str(tar), 'retained_index': str(index),
               'identity_before': [obj['sourceDevice'], obj['sourceZipInode'], obj['sourceZipBytes'], 0, 0, 1],
               'allocated_bytes': obj['sourceZipAllocatedBytes'], 'zip_bytes': obj['sourceZipBytes'],
               'zip_sha256': obj['sourceZipSha256'], 'unlinked_at': '2026-12-07T10:00:00Z',
               'drive_metadata_attestation': json.loads((worker.home / 'drive-attestation.json').read_bytes())['100'],
               'canonical_members': 1, 'canonical_member_mapping': mapping, 'local_tar_verified_signatures': 1}
        receipt = worker.run / 'private' / 'wave3-zip-only-release' / '100.receipt.json.gz'
        receipt.parent.mkdir(parents=True)

        def bind(document):
            payload = gzip.compress(json.dumps(document).encode())
            receipt.write_bytes(payload)
            receipt.chmod(0o600)
            obj['sourceZipReleaseReceiptSha256'] = sha(payload)

        def consume():
            worker.consume(self.request, obj, {'head': 'fixture', 'put': 'fixture'}, lambda: None)

        bind(old)
        with patch('archive_release.count_free', return_value=280):
            with self.assertRaisesRegex(Hold, 'archive_reserve_already_available'):
                worker.admit_new(self.request, obj)
        with self.assertRaisesRegex(Hold, 'previously_released_zip_reappeared'):
            consume()
        bundle.unlink()
        obj['sourceZipReleaseReceiptSha256'] = '0' * 64
        with self.assertRaisesRegex(Hold, 'prior_zip_receipt_digest_mismatch'):
            consume()
        for updates, reason in [({'retained_index': str(tar)}, 'prior_zip_paths_mismatch'),
                                ({'zip_sha256': '0' * 64}, 'prior_zip_identity_mismatch'),
                                ({'status': 'unlink_intent'}, 'incomplete_prior_zip_release'),
                                ({'drive_metadata_attestation': {}}, 'prior_zip_recovery_reference_mismatch')]:
            bind({**old, **updates})
            with self.assertRaisesRegex(Hold, reason):
                consume()
        bind(old)
        canonical.write_text('changed')
        with self.assertRaisesRegex(Hold, 'canonical_member_changed_after_release'):
            consume()
        canonical.write_text(OLD)
        self.assertFalse(worker.journal(self.request).exists())
        with patch('archive_release.count_free', return_value=279):
            worker.admit_new(self.request, obj)
        transport.bad_crc = True
        with self.assertRaisesRegex(Hold, 'oss_head_integrity_mismatch'):
            consume()
        self.assertTrue(tar.exists())
        self.assertFalse(worker.journal(self.request).exists())
        transport.bad_crc = False
        consume()
        consume()
        self.assertEqual(transport.put_calls, 1)
        files = json.loads(worker.journal(self.request).read_bytes())['files']
        self.assertEqual(files['zip']['status'], 'previously_released')
        self.assertEqual(files['zip']['allocated_bytes'], 0)
        self.assertEqual(files['zip']['historical_allocated_bytes'], obj['sourceZipAllocatedBytes'])
        self.assertEqual(files['tar']['allocated_bytes'], obj['sourceAllocatedBytes'])
        bundle.write_bytes(original_zip)
        with self.assertRaisesRegex(Hold, 'previously_released_zip_reappeared'):
            consume()
        self.assertTrue(index.exists() and canonical.exists() and bundle.exists())


if __name__ == '__main__':
    unittest.main()
