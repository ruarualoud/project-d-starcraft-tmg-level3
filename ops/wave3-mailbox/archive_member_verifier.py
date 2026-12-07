"""Read-only member checks extracted from the deployed derivative guard."""

import hashlib
import stat
import zipfile
from functools import partial
from pathlib import PurePosixPath


def sha(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def identity(stat_result):
    return (stat_result.st_dev, stat_result.st_ino, stat_result.st_size,
            stat_result.st_mtime_ns, stat_result.st_ctime_ns, stat_result.st_nlink)


def member_sha(info, stage, evidence, verify_compacted, *, screen_cache):
    member = PurePosixPath(info.filename)
    if member.is_absolute() or '..' in member.parts or info.is_dir() or stat.S_ISLNK(info.external_attr >> 16):
        raise ValueError('归档成员路径不适用自动清理')
    if len(member.parts) == 2 and member.parts[0] == 'screenshots' and member.suffix in ('.png', '.txt'):
        target = evidence / member
        if target.is_symlink():
            if not verify_compacted or member.suffix != '.png' or (screen_cache is None or target.resolve(strict=False) != screen_cache / member.name):
                raise ValueError(f'没有持久规范成员映射 {member}')
            data = verify_compacted(target.stem)
            return len(data), hashlib.sha256(data).hexdigest(), '持久可逆原图'
    elif len(member.parts) == 1 and member.suffix in ('.md', '.csv', '.xlsx', '.json'):
        target = stage / member.name
    else:
        raise ValueError(f'未知归档成员类型 {member}')
    if not stat.S_ISREG(target.lstat().st_mode):
        raise ValueError(f'规范文件类型不符 {member}')
    return target.stat().st_size, sha(target), '规范文件'


def verify_derivative(bundle, stage, evidence, receipt, meta, verify_compacted=None, *, frozen_commit, screen_cache):
    keys = ('name', 'bytes', 'sha256', 'members')
    if any(meta.get(key) != receipt[key] for key in keys):
        raise ValueError('回执与经私有 Drive 核对的归档索引不符')
    if not (meta.get('folder_id') and meta.get('index_file_id') and '仅所有者' in meta.get('drive_status', '')
            and meta.get('volumes') and all(volume.get('fileId') for volume in meta['volumes'])):
        raise ValueError('缺少已核验的受限 Drive 归档索引')
    report = stage / '中文报告与最短复现.md'
    if not report.is_file() or frozen_commit not in report.read_text():
        raise ValueError('无法从规范报告确认旧版冻结提交')
    before = bundle.lstat()
    if not stat.S_ISREG(before.st_mode) or before.st_nlink != 1 or before.st_size != receipt['bytes'] or sha(bundle) != receipt['sha256']:
        raise ValueError('云端 ZIP 路径类型、大小或散列与回执不符')
    mapping = {}
    with zipfile.ZipFile(bundle) as archive:
        if len(archive.infolist()) != receipt['members']:
            raise ValueError('云端 ZIP 成员数与回执不符')
        for info in archive.infolist():
            if info.filename in mapping:
                raise ValueError('云端 ZIP 存在重名成员')
            with archive.open(info) as stream:
                expected = hashlib.file_digest(stream, 'sha256').hexdigest()
            size, checksum, method = member_sha(info, stage, evidence, verify_compacted, screen_cache=screen_cache)
            if size != info.file_size or checksum != expected:
                raise ValueError(f'与规范证据不一致 {info.filename}')
            mapping[info.filename] = {'bytes': size, 'sha256': checksum, '规范映射': method}
    if identity(before) != identity(bundle.lstat()):
        raise ValueError('核对期间派生 ZIP 已变化')
    return before, mapping



def make_guard(evidence, screen_cache, compacted_records, frozen_commit):
    restore = None
    if screen_cache is not None and compacted_records is not None:
        def restore(stem):
            from compacted_image import restore_record
            return restore_record(compacted_records / (stem + '.json'))
    return {
        'EVID': evidence,
        'member_sha': partial(member_sha, screen_cache=screen_cache),
        'verify_derivative': partial(verify_derivative, frozen_commit=frozen_commit, screen_cache=screen_cache),
        'compacted_png': restore,
    }
