"""Add an unpredictable per-file identifier to a native gzip checkpoint."""
import gzip
import hashlib
import secrets
import struct


def new_transport_gzip(original):
    # The frozen native runner emits a single gzip member with no optional fields.
    if len(original) < 18 or original[:4] != b"\x1f\x8b\x08\x00":
        raise ValueError("unexpected native gzip header")
    field = b"PD" + struct.pack("<H", 32) + secrets.token_bytes(32)
    marked = original[:3] + b"\x04" + original[4:10] + struct.pack("<H", len(field)) + field + original[10:]
    if gzip.decompress(marked) != gzip.decompress(original):
        raise ValueError("native checkpoint content changed")
    return marked


def sha256(data):
    return hashlib.sha256(data).hexdigest()
