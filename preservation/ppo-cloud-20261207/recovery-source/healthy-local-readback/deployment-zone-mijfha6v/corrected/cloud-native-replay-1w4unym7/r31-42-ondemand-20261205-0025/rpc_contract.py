"""Translate the producer's rich outbox event to the issuer's narrow RPC."""
import base64
import json
import subprocess


def grant_request(event):
    if event.get("schema") != "sc_ondemand_permit_request_v1":
        raise ValueError("unexpected producer event")
    return {"scope": event["scope"], "requestId": event["requestId"], "revision": event["revision"],
            "sha256": event["sha256"], "size": event["bytes"]}


def producer_reply(event, envelope, certificate, key):
    expected = grant_request(event)
    if any(expected[k] != envelope.get(k) for k in expected):
        raise ValueError("reply identity mismatch")
    body = base64.b64decode(envelope["cmsDerBase64"], validate=True)
    process = subprocess.run(
        ["openssl", "cms", "-decrypt", "-binary", "-inform", "DER", "-recip", str(certificate), "-inkey", str(key)],
        input=body, capture_output=True, timeout=5, check=False)
    if process.returncode:
        raise ValueError("reply decryption failed")
    decoded = json.loads(process.stdout)
    if decoded["request"] != expected or decoded.get("method") != "PUT" or decoded.get("verifyHandledBy") != "B":
        raise ValueError("decrypted grant does not match request")
    # The production uploader independently validates the HTTPS destination, headers and object binding.
    return {"scope": event["scope"], "requestId": event["requestId"], "revision": event["revision"],
            "oid": event["sha256"], "bytes": event["bytes"], "method": "PUT", "upload": decoded["upload"]}
