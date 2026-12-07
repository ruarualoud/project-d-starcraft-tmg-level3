# Archive mailbox consumer recovery source

This is a portable source export of the deployed consumer. It retains the HEAD-only mailbox reader, signed conditional archive PUT, HEAD size and CRC64 validation, manifest and recipient pins, recovery checks, release journal, private status proof, and acknowledgement replay handling. Provider identity, bucket hostname, filesystem layout, original sender fingerprint, approved manifest hash and allowed batch list are supplied by a private runtime profile.

## Offline verification

Requires Linux, Python 3.12 with cryptography, and liblzma for CRC64. The live transport also uses curl. Install the separate image dependencies only for canonical evidence using reversible image records.

    python -B -m unittest -v test_offline.py

The Node contract harness requires an externally supplied synthetic fixture. It refuses any file whose digest or synthetic marker differs, runs the actual Python parser and seal verifier against an in-memory transport, and writes the simulated request headers in the ackHeaders field. No provider calls are made by the harness.

    python -B node_fixture_check.py --fixture synthetic.json --fixture-sha256 <sha256> --output ack-proof.json

The fixture stays outside this source package. It includes synthetic key material solely for testing.

## Recovery inputs

Copy profile.example.json to an owner-private profile and supply real values via your existing secure delivery process. Paths are resolved relative to the working directory if given as relative paths. Use an owner-only runtime directory and owner-only profile, key and lease files. Configuration and any existing journal, approvals or credentials must be supplied separately and must not be copied into the source package.

The runtime directory contains the separately approved approved.json and the independently verified drive-attestation.json. The consumer reads the existing checkpoint and per-lane event logs. The checkpoint supplies the frozen revision, pending build queue and configured build floor. Available space comes from statvfs on the configured run directory. A new archive starts only when a pending build exists and working-disk space is below that floor. Already admitted transactions and terminal receipt recovery bypass that gate.

Provide the authorized HEAD-only bootstrap through the existing private handoff. The private bootstrap file keeps the mailbox HEAD URL and the confirmed issuer exclusivity flag. Valid renewed HEAD leases and independent journal entries persist in the same private runtime directory. A valid authorization for each archive, separate recovery attestation, and matching canonical evidence are required before any local release.

    python -B wave3_mailbox.py --config /path/to/private-profile.json --once

Omit --once to run the single-owner poll loop. A scheduled one-shot exits safely if the same worker already holds the lock. Expired read leases without a usable bootstrap await a fresh private bootstrap.

## Source provenance

source-fingerprints.json lists the SHA-256 and byte length of each deployed source input and each portable equivalent. The member verifier and reversible image reader are the read-only subsets the consumer uses. Provider deployment, manifests, runtime snapshots, signed URLs, private keys and state ledgers are excluded. This consumer consumes approved queues. Evidence closure, package creation, independent retention and candidate admission belong to the producer and approval workflow.

### Refreshing an idle mailbox from a background Git client

An authorized writer on the signer branch can refresh the polling lease for an acknowledged queue by retaining its existing `run` digest in `.github/wave3-oss-mailbox-job.json`, setting `operation` to `renew-final-ack`, and updating `requestedAt` before a normal Git push. Use the current UTC timestamp for `requestedAt` so Git records a change. The signer checks the registered queue digest and its last acknowledgement before renewing. A current lease with more than 30 minutes remaining needs no write. The consumer obtains the sealed renewal through its existing private mailbox poll. Run this before that poll expires.

The offline dispatch test accepts the pinned recipient public PEM. Run `node ops/wave3-mailbox/test_idle_renewal_push.mjs /path/to/recipient-public.pem` from the repository root.

### Registering the next verified pair

The source owner saves the approved queue and its exact gzip bytes in the private workspace.
Stage the matching consumer profile and independent recovery attestations before dispatch.
The authorized signer-branch push uses `operation: register-approved`, the predecessor's
`previous` run digest, the successor's `run` digest, and `commitment` (SHA-256 of the
exact gzip bytes). Each run digest covers the ordered compact JSON array of request ID and
object digest pairs. Only these commitments enter the Git marker.

The original worker uses its current private HEAD lease, verifies the SHA-256 of the
decoded `x-oss-meta-wave3-intake` envelope against `x-oss-meta-wave3-intake-sha256`,
and decrypts the envelope. Its `control.intake` holds a short-lived POST form for one private, immutable
intake object. Save the offer to an owner-only file and submit from the source workspace:

    python3 -B submit_private_intake.py --offer offer.json --packed queue.json.gz --bucket "$WAVE3_OSS_BUCKET"

The object contains a one-byte marker and the compressed queue in metadata. The signer
reads it by HEAD and verifies the commitment, recipient, successor identity, and predecessor
ACK before registering the new queue. It then uses the usual per-archive PUT, HEAD, and
release journal. A retry of an already registered generation resumes that generation.
Keep the prior consumer journals when switching to the staged profile.

For an explicitly approved capacity cleanup, set `archive_reserve_bytes` in
the dedicated owner-private consumer profile to the desired free capacity. The worker
finishes already journaled transactions and admits new pinned items while space is below
that reserve, including while another test is running. The room controller retains its
own build minimum. Omitting this setting preserves the pending-build emergency policy.

For a TAR whose derivative ZIP was already released, the approved object also pins
`sourceZipReleaseReceiptSha256`, the SHA-256 of the exact original compressed receipt
at `run_dir/private/wave3-zip-only-release/<batch>.receipt.json.gz`. The worker binds
that receipt to the ZIP identity, signed TAR, independent volume and index, then checks
each canonical member. A previously released ZIP contributes zero to the current
release. Its original allocation remains in the historical field of the acknowledgement.

Some historical `*.verified.json` files use `index_fileId`. Keep those files as
written. After independently checking both Drive objects and confirming owner-only
visibility, add `legacy_metadata` in the private batch attestation with schema
`wave3.legacy-drive-attestation.v1`, the exact `metadata_sha256` of the old file,
and the verified `index_id` and `volume_id`. The consumer uses this companion
only when the original index alias matches the verified index, then applies the
normal length, hash, signature, canonical-member, and release checks.

For the first backup of the approved 187 ZIP, the private queue can instead consist
entirely of objects with `purpose: first-copy-187-v1`. Include the original
`sourceArchiveSha256`, `sourceArchiveBytes`, and `volumeCount` (31). Volume objects
use `backupKind: volume`, `volumeNumber` 0 through 30 and batch names `187-v00` through
`187-v30`. The encrypted index uses `backupKind: index`, number 31 and `187-index`.
Each object still needs its exact ciphertext digest, content-addressed key, size and
decimal CRC64. Queue size limits also apply to these manifests.

The storage worker for this purpose uploads and verifies each immutable ciphertext
object and journals its HEAD before acknowledging. The regular release worker rejects
this purpose before opening its release journal. Once every volume is verified, retain
the signed index and usable independent recovery keys before deciding whether to retire
the original ZIP.

To follow successive 187 volume groups from an explicitly dispatched queue, set
`operation: follow-first-copy-187` and pin `run` to the exact registered volume queue.
After the final ACK of each group, the signer independently checks every object's
length and CRC64 by HEAD. It sends a sealed POST offer addressed to the original
consumer for the next one to three contiguous volumes. The consumer verifies the
offer's predecessor and first volume against its own ledger, then uses the same
`submit_private_intake.py` command with its packed successor. The signer rereads
the predecessor and verifies the exact pinned source and ordered successor before
registering it. Each offer targets a single immutable inbox object for that predecessor.
The automatic chain stops at volume 30. Use the separately approved index registration
after the consumer has verified the entire source stream.

### Repeatable cleanup of previously verified derivatives

For a queue of approved historical TAR releases, set the signer job's operation to
`release-approved-sequence`. Set `run` to the exact last acknowledged mailbox queue
and `successors` to the ordered list of approved `{run, commitment}` pairs. The
commitment covers the exact private compressed manifest. Keep the matching profile and
independent verification records at the original consumer before starting the plan.

The original worker posts the private manifest when the sealed offer appears. It uses
the existing release journal and requires the previously verified ZIP receipt and
independent recovery evidence before releasing a TAR. The signer issues another offer
only after the previous queue's final ACK. A scheduled dispatch can resume the same plan
from an already registered queue with a matching commitment. An unlisted queue or a
changed manifest stops the plan. New evidence and first-copy archives use their own
workflows.

Run `node ops/wave3-mailbox/test_private_intake.mjs /path/to/recipient-public.pem` for the
offline producer and signer checks.
