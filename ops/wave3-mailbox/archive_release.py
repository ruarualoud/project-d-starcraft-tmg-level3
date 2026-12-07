"""Local recovery proof, two-file journal, and sanitized status publication."""

import base64
import ctypes
import fcntl
import hashlib
import json
import os
import re
import stat
import tarfile
from pathlib import Path

from cryptography.hazmat.primitives.serialization import load_der_public_key

from wave3_mailbox import Hold, atomic, fsync_directory, parse, private_bytes, require, sha, unzip, utc


from archive_member_verifier import make_guard


def identity(st):
    return [st.st_dev, st.st_ino, st.st_size, st.st_mtime_ns, st.st_ctime_ns, st.st_nlink]


def file_hash(stream):
    stream.seek(0)
    return hashlib.file_digest(stream, 'sha256').hexdigest()


def count_free(root):
    s = os.statvfs(root)
    return s.f_bavail * s.f_frsize


def verified_zip_metadata(raw, proof):
    metadata = parse(raw)
    if 'index_file_id' in metadata:
        return metadata

    legacy = proof.get('legacy_metadata', {})
    index, volume = proof.get('index', {}), proof.get('volume', {})
    require(legacy.get('schema') == 'wave3.legacy-drive-attestation.v1'
            and legacy.get('metadata_sha256') == sha(raw)
            and isinstance(metadata.get('index_fileId'), str) and metadata['index_fileId']
            and metadata['index_fileId'] == legacy.get('index_id') == index.get('id')
            and isinstance(legacy.get('volume_id'), str) and legacy['volume_id']
            and legacy['volume_id'] == volume.get('id')
            and index.get('owner_only') is True and volume.get('owner_only') is True,
            'legacy_drive_attestation_missing_or_mismatched')
    return dict(metadata, index_file_id=index['id'], drive_status='仅所有者')


def is_unused(path, st):
    target = os.fsencode(path)
    identity_pair = st.st_dev, st.st_ino
    for proc in Path('/proc').iterdir():
        if not proc.name.isdecimal() or int(proc.name) == os.getpid():
            continue
        try:
            if any(target in arg for arg in (proc / 'cmdline').read_bytes().split(b'\0')):
                return False
        except OSError:
            pass
        try:
            handles = list((proc / 'fd').iterdir())
        except OSError:
            continue
        for handle in handles:
            try:
                seen = handle.stat()
            except OSError:
                continue
            if (seen.st_dev, seen.st_ino) == identity_pair:
                return False
    return True


class Archives:
    def __init__(self, home, transport, settings):
        self.home = home
        self.run = Path(settings['run_dir']).resolve()
        self.downloads = Path(settings['downloads_dir']).resolve()
        self.checkpoint = Path(settings['checkpoint_path']).resolve()
        self.events_dir = Path(settings['events_dir']).resolve()
        self.lanes = tuple(settings['status_lanes'])
        require(all(isinstance(lane, str) and re.fullmatch(r'[A-Za-z0-9_-]+', lane) for lane in self.lanes),
                'invalid_status_lanes')
        self.archive = self.run / 'archive'
        self.frozen_commit = settings['frozen_commit']
        self.archive_reserve_bytes = settings.get('archive_reserve_bytes')
        self.sender_ed25519_spki = settings['sender_ed25519_spki_sha256']
        self.transport = transport
        self.guard = make_guard(Path(settings['evidence_dir']).resolve(),
                                Path(settings['screenshot_cache_dir']).resolve() if settings.get('screenshot_cache_dir') else None,
                                Path(settings['compacted_records_dir']).resolve() if settings.get('compacted_records_dir') else None,
                                self.frozen_commit)
        lib = ctypes.CDLL('liblzma.so.5')
        self.crc = lib.lzma_crc64
        self.crc.argtypes = (ctypes.c_char_p, ctypes.c_size_t, ctypes.c_uint64)
        self.crc.restype = ctypes.c_uint64
        require(self.crc(b'123456789', 9, 0) == 0x995DC9BBDF1939FA, 'crc64_implementation_mismatch')

    def journal(self, request):
        return self.home / (request + '.release.json')

    def paths(self, obj):
        batch = obj['batch']
        tar = self.archive / batch / f'Wave4-v31-private-{batch}-volume-000.tar'
        index = self.archive / batch / f'Wave4-v31-private-{batch}-index.json'
        bundle = Path(obj['sourcePlainZip'])
        require(str(tar) == obj['sourcePath'] and bundle.parent == self.downloads and bundle.suffix == '.zip',
                'local_archive_path_out_of_scope')
        require(tar.parent.resolve() == tar.parent and bundle.parent.resolve() == bundle.parent,
                'local_archive_parent_changed')
        return tar, bundle, index

    def attest(self, obj, index):
        batch = obj['batch']
        raw_metadata = (self.archive / f'{batch}.verified.json').read_bytes()
        proof = parse((self.home / 'drive-attestation.json').read_bytes()).get(batch, {})
        volume, item = proof.get('volume', {}), proof.get('index', {})
        require(volume.get('owner_only') and item.get('owner_only')
                and volume.get('id') == obj['sourceVolumeId'] and volume.get('sha256') == obj['sha256']
                and volume.get('bytes') == obj['bytes'] and item.get('id') == obj['sourceIndexId']
                and item.get('bytes') == obj['sourceIndexBytes'] and item.get('sha256') == obj['sourceIndexSha256'],
                'independent_drive_attestation_missing')
        meta = verified_zip_metadata(raw_metadata, proof)
        require(meta['index_file_id'] == item['id'] and len(meta['volumes']) == 1
                and meta['volumes'][0]['fileId'] == volume['id'] and meta['volumes'][0]['bytes'] == volume['bytes']
                and meta['volumes'][0]['sha256'] == volume['sha256'] and meta['index_sha256'] == item['sha256']
                and '仅所有者' in meta['drive_status'] and meta['name'] == Path(obj['sourcePlainZip']).name
                and meta['sha256'] == obj['sourceZipSha256'] and meta['bytes'] == obj['sourceZipBytes']
                and meta['members'] == obj['canonicalMembers'], 'previous_drive_archive_mismatch')
        raw = index.read_bytes()
        require(index.is_file() and not index.is_symlink() and sha(raw) == item['sha256'] and len(raw) == item['bytes'],
                'local_original_index_mismatch')
        indexed = parse(raw)
        require(indexed['archive_sha256'] == meta['sha256'] and indexed['archive_bytes'] == meta['bytes']
                and indexed['sender_public_der_base64'] == meta['sender_public_der_base64'], 'index_archive_mismatch')
        return meta, indexed

    def checked_identity(self, stream, path, obj, kind):
        current = os.fstat(stream.fileno())
        size, inode, allocated = ((obj['bytes'], obj['sourceInode'], obj['sourceAllocatedBytes']) if kind == 'tar'
                                  else (obj['sourceZipBytes'], obj['sourceZipInode'], obj['sourceZipAllocatedBytes']))
        require(stat.S_ISREG(current.st_mode) and current.st_dev == obj['sourceDevice'] == self.run.stat().st_dev
                and current.st_nlink == 1 and current.st_size == size and current.st_ino == inode
                and current.st_blocks * 512 == allocated and identity(current) == identity(path.lstat()),
                'source_file_identity_mismatch_' + kind)
        return current

    def check_tar(self, file, obj, indexed):
        file.seek(0)
        h = hashlib.sha256()
        c = 0
        for block in iter(lambda: file.read(1 << 20), b''):
            h.update(block)
            c = self.crc(block, len(block), c)
        require(h.hexdigest() == obj['sha256'] and str(c) == obj['crc64Ecma'], 'source_tar_integrity_mismatch')
        cert = base64.b64decode(indexed['sender_public_der_base64'], validate=True)
        require(sha(cert) == self.sender_ed25519_spki, 'sender_key_mismatch')
        pub = load_der_public_key(cert)
        file.seek(0)
        with tarfile.open(fileobj=file, mode='r:') as tar:
            manifest = parse(tar.extractfile('manifest.json').read(32769))
            chunks = manifest['chunks']
            require(manifest['archive_sha256'] == obj['sourceZipSha256']
                    and chunks == indexed['volumes'][0]['chunks'] and len(chunks) == obj['verifiedSignatures']
                    and len(tar.getmembers()) == len(chunks) + 1, 'source_tar_manifest_mismatch')
            for chunk in chunks:
                name = chunk['file']
                require(Path(name).name == name and tar.getmember(name).isfile(), 'invalid_tar_chunk_path')
                with tar.extractfile(name) as ciphertext:
                    require(tar.getmember(name).size == chunk['bytes']
                            and hashlib.file_digest(ciphertext, 'sha256').hexdigest() == chunk['sha256'], 'chunk_sha_mismatch')
                signed = f"/{obj['sourceZipSha256']}/{chunk['index']}\n{chunk['bytes']}\n{chunk['sha256']}\n"
                pub.verify(base64.b64decode(chunk['signature'], validate=True), signed.encode('ascii'))
        file.seek(0)

    def canonical(self, bundle, obj, metadata, recorded):
        stage = self.archive / obj['batch']
        if bundle.exists():
            try:
                _, current = self.guard['verify_derivative'](bundle, stage, self.guard['EVID'], metadata, metadata,
                                                             self.guard['compacted_png'])
            except (OSError, ValueError, KeyError) as exc:
                raise Hold('canonical_zip_member_mismatch') from exc
            require(not recorded or recorded == current, 'canonical_zip_changed_since_intent')
            return current
        require(recorded and len(recorded) == obj['canonicalMembers'], 'zip_missing_without_mapping')
        for name, record in recorded.items():
            class Member:
                filename = name
                external_attr = 0

                def is_dir(self):
                    return False

            length, digest, _ = self.guard['member_sha'](Member(), stage, self.guard['EVID'], self.guard['compacted_png'])
            require((length, digest) == (record['bytes'], record['sha256']), 'canonical_member_changed_after_release')
        return recorded

    def prior_zip_release(self, obj, tar, bundle, index):
        digest = obj.get('sourceZipReleaseReceiptSha256')
        require(isinstance(digest, str) and re.fullmatch('[0-9a-f]{64}', digest),
                'invalid_prior_zip_receipt_digest')
        require(not os.path.lexists(bundle), 'previously_released_zip_reappeared')
        root = self.run / 'private' / 'wave3-zip-only-release'
        require(root.resolve() == root, 'prior_zip_receipt_directory_changed')
        raw = private_bytes(root / (obj['batch'] + '.receipt.json.gz'), 3 << 20)
        require(sha(raw) == digest, 'prior_zip_receipt_digest_mismatch')
        old = parse(unzip(raw, 8 << 20))
        require(old.get('schema') == 'wave3.zip_only_independent_recovery.v1'
                and old.get('status') == 'released' and old.get('batch') == obj['batch']
                and old.get('independent_encrypted_recovery_objects_preserved') is True
                and old.get('plaintext_canonical_members_preserved') is True
                and isinstance(old.get('unlinked_at'), str) and old['unlinked_at'],
                'incomplete_prior_zip_release')
        require((old.get('source_path'), old.get('retained_signed_tar'), old.get('retained_index')) ==
                (str(bundle), str(tar), str(index)), 'prior_zip_paths_mismatch')
        identity_before = old.get('identity_before')
        require(isinstance(identity_before, list) and len(identity_before) == 6 and
                (identity_before[0], identity_before[1], identity_before[2], identity_before[5]) ==
                (obj['sourceDevice'], obj['sourceZipInode'], obj['sourceZipBytes'], 1) and
                (old.get('zip_bytes'), old.get('zip_sha256'), old.get('allocated_bytes')) ==
                (obj['sourceZipBytes'], obj['sourceZipSha256'], obj['sourceZipAllocatedBytes']),
                'prior_zip_identity_mismatch')
        evidence = old.get('drive_metadata_attestation', {})
        for kind, expected in (
                ('volume', (obj['sourceVolumeId'], obj['bytes'], obj['sha256'])),
                ('index', (obj['sourceIndexId'], obj['sourceIndexBytes'], obj['sourceIndexSha256']))):
            ref = evidence.get(kind, {})
            require((ref.get('id'), ref.get('bytes'), ref.get('sha') or ref.get('sha256')) == expected,
                    'prior_zip_recovery_reference_mismatch')
        mapping = old.get('canonical_member_mapping', {})
        require(isinstance(mapping, dict) and len(mapping) == old.get('canonical_members') == obj['canonicalMembers']
                and old.get('local_tar_verified_signatures') == obj['verifiedSignatures'], 'prior_zip_mapping_mismatch')
        return mapping, {'status': 'previously_released', 'path': str(bundle), 'sha256': obj['sourceZipSha256'],
                         'receipt_sha256': digest, 'allocated_bytes': 0, 'historical_released_at': old['unlinked_at'],
                         'historical_allocated_bytes': old['allocated_bytes']}

    def head_proof(self, head, obj):
        h = head.headers
        require(head.status == 200 and h.get('content-length') == str(obj['bytes'])
                and h.get('x-oss-hash-crc64ecma') == obj['crc64Ecma']
                and h.get('x-oss-meta-sha256', obj['sha256']) == obj['sha256'], 'oss_head_integrity_mismatch')
        request_id = h.get('x-oss-request-id', '')
        require(re.fullmatch('[A-Za-z0-9_-]{6,128}', request_id), 'oss_head_missing_request_id')
        return {'http': head.status, 'bytes': obj['bytes'], 'crc64_ecma': obj['crc64Ecma'], 'sha256_local': obj['sha256'],
                'request_id': request_id, 'at_utc': utc().isoformat()}

    def admit_new(self, request, obj):
        require('purpose' not in obj, 'upload_only_requires_separate_consumer')
        journal = self.journal(request)
        if journal.exists():
            saved = parse(journal.read_bytes())
            require(saved.get('request') == request and saved.get('object') == obj, 'journal_scope_mismatch')
            return
        checkpoint = parse(self.checkpoint.read_bytes())
        require(checkpoint.get('old_sha') == self.frozen_commit, 'frozen_runtime_changed')
        build = checkpoint['storage_watch']['build_min_bytes']
        require(isinstance(build, int) and build > 0, 'build_floor_unavailable')
        if self.archive_reserve_bytes is not None:
            require(type(self.archive_reserve_bytes) is int and self.archive_reserve_bytes >= build,
                    'invalid_archive_reserve')
            require(count_free(self.run) < self.archive_reserve_bytes, 'archive_reserve_already_available')
            return
        require(any(x.get('kind') == 'build' and x.get('status') == 'pending' for x in checkpoint['queue']),
                'archive_deferred_no_pending_build')
        require(count_free(self.run) < build, 'archive_deferred_above_build_floor')

    def consume(self, request, obj, urls, fresh):
        require('purpose' not in obj, 'upload_only_requires_separate_consumer')
        checkpoint = parse(self.checkpoint.read_bytes())
        require(checkpoint.get('old_sha') == self.frozen_commit, 'frozen_runtime_changed')
        tar, bundle, index = self.paths(obj)
        metadata, indexed = self.attest(obj, index)
        path = self.journal(request)
        record = parse(path.read_bytes()) if path.exists() else {'request': request, 'object': obj, 'files': {}}
        require(record['object'] == obj and record['request'] == request, 'journal_scope_mismatch')
        mapping = record.get('canonical')
        previous_zip = 'sourceZipReleaseReceiptSha256' in obj
        if previous_zip:
            old_mapping, old_zip = self.prior_zip_release(obj, tar, bundle, index)
            require(mapping is None or mapping == old_mapping, 'prior_zip_mapping_changed')
            require(record['files'].get('zip', old_zip) == old_zip, 'prior_zip_release_changed')
            record['files']['zip'] = old_zip
            mapping = old_mapping
        record['canonical'] = self.canonical(bundle, obj, metadata, mapping)
        key = obj['objectKey']
        fresh()
        head = self.transport.call('HEAD', urls['head'], key)
        if tar.exists():
            require(record['files'].get('tar', {}).get('status') != 'released', 'released_tar_reappeared')
            with os.fdopen(os.open(tar, os.O_RDONLY | os.O_NOFOLLOW), 'rb') as stream:
                st = self.checked_identity(stream, tar, obj, 'tar')
                self.check_tar(stream, obj, indexed)
                require(identity(st) == identity(tar.lstat()), 'source_tar_changed')
                if head.status == 404:
                    fresh()
                    put = self.transport.call('PUT', urls['put'], key, {
                        'content-type': 'application/octet-stream', 'x-oss-forbid-overwrite': 'true',
                    }, file=stream)
                    require(put.status in (200, 409, 412), 'oss_archive_put_rejected')
                    head = self.transport.call('HEAD', urls['head'], key)
        else:
            require(record['files'].get('tar', {}).get('status') in ('unlink_intent', 'released'), 'tar_missing_without_intent')
        record['head'] = self.head_proof(head, obj)
        atomic(path, record)
        fresh()
        if previous_zip:
            require(not os.path.lexists(bundle), 'previously_released_zip_reappeared')
        self.release_file(path, record, tar, obj, 'tar', obj['sha256'])
        if previous_zip:
            require(not os.path.lexists(bundle), 'previously_released_zip_reappeared')
        else:
            fresh()
            self.release_file(path, record, bundle, obj, 'zip', obj['sourceZipSha256'])
        require(record['files']['tar']['status'] == 'released' and
                record['files']['zip']['status'] == ('previously_released' if previous_zip else 'released'), 'release_incomplete')
        record['completed_at_utc'] = utc().isoformat()
        atomic(path, record)

    def release_file(self, path, record, local, obj, kind, digest, *, after_unlink=lambda: None):
        entry = record['files'].get(kind, {})
        if not local.exists() and not local.is_symlink():
            require(entry.get('status') in ('released', 'unlink_intent') and entry.get('path') == str(local),
                    'local_copy_missing_without_intent_' + kind)
            if entry['status'] == 'unlink_intent':
                fsync_directory(local.parent)
                entry.update(status='released', recovered_after_unlink=True, available_on_recovery=count_free(self.run))
                atomic(path, record)
            return
        require(entry.get('status') != 'released', 'released_local_path_reappeared_' + kind)
        with os.fdopen(os.open(local, os.O_RDONLY | os.O_NOFOLLOW), 'rb') as stream:
            st = self.checked_identity(stream, local, obj, kind)
            fcntl.flock(stream.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
            require(file_hash(stream) == digest and is_unused(local, st), 'file_hash_or_handle_mismatch_' + kind)
            entry = {'status': 'unlink_intent', 'path': str(local), 'identity': identity(st), 'sha256': digest,
                     'allocated_bytes': st.st_blocks * 512, 'available_before': count_free(self.run)}
            record['files'][kind] = entry
            atomic(path, record)
            require(identity(st) == identity(local.lstat()) and is_unused(local, st), 'file_changed_before_unlink_' + kind)
            local.unlink()
            fsync_directory(local.parent)
            after_unlink()
        entry.update(status='released', released_at_utc=utc().isoformat(), available_after=count_free(self.run))
        atomic(path, record)

    def publish(self, request, attempt):
        path = self.journal(request)
        require(path.is_file(), 'status_without_release_journal')
        item = parse(path.read_bytes())
        require(item.get('completed_at_utc'), 'status_without_verified_releases')
        q = parse(self.checkpoint.read_bytes())
        overview = {'schema': 'wave3.mailbox.ack-proof.v1', 'at_utc': utc().isoformat(), 'request': request,
                    'attempt': attempt, 'batch': item['object']['batch'], 'mailbox_acknowledged': True,
                    'archive_head': item['head'], 'coverage': q.get('coverage'), 'heartbeat': q.get('heartbeat'),
                    'available_bytes': count_free(self.run), 'build_floor_bytes': q['storage_watch']['build_min_bytes'],
                    'archive_reserve_bytes': self.archive_reserve_bytes,
                    'capacity_hold': q['queue_watch']['capacity_hold'],
                    'capacity_event_id': (q['queue_watch'].get('capacity_handoff') or {}).get('id'),
                    'running_jobs': q.get('running_jobs'), 'last_nonpreview_dual_signed': self.last_nonpreview(),
                    'released': {k: {a: r.get(a) for a in ('allocated_bytes', 'available_before', 'available_after',
                                      'available_on_recovery', 'status', 'historical_allocated_bytes', 'receipt_sha256')}
                                      for k, r in item['files'].items()},
                    'oss_body_gets': 0}
        atomic(self.archive / f'OSS-wave3-mailbox-{item["object"]["batch"]}-proof.json', overview)
        atomic(self.archive / 'OSS-wave3-mailbox-latest-status.json', overview)

    def last_nonpreview(self):
        result = {}
        for lane in self.lanes:
            log = self.events_dir / f'{lane}.jsonl'
            with log.open('rb') as stream:
                for index, line in enumerate(stream, 1):
                    if not line.endswith(b'\n'):
                        break
                    event = json.loads(line)
                    action, choice = event.get('action', ''), event.get('choice') or ''
                    rev = event.get('revs') or []
                    if (len(rev) != 2 or rev[0] != rev[1] or not isinstance(rev[0], int) or rev[0] < 0
                            or not (event.get('confirmed') is True or action.startswith('双方确认完成'))
                            or '预览' in action or (isinstance(choice, str) and '预览' in choice)):
                        continue
                    result[lane] = {key: event.get(key) for key in ('room', 'at', 'revs', 'job')}
                    result[lane].update(action=re.sub(r'(?:https?://|file://)\S+', '[隐去]', action),
                                        line=index, sha256_including_lf=sha(line))
        return result
