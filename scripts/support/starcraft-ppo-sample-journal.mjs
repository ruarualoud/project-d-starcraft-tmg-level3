import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

// Each Room has one collector. Apply may proceed only after its sampled
// decision has been flushed and the same byte range read back from the file.
export async function appendVerifiedPpoSample(file, record) {
  const bytes = Buffer.from(JSON.stringify(record) + '\n');
  const handle = await fs.open(file, 'a+');
  try {
    const start = (await handle.stat()).size;
    await handle.writeFile(bytes);
    await handle.sync();
    assert.equal((await handle.stat()).size, start + bytes.length, 'PPO_SAMPLE_APPEND_SIZE_MISMATCH');
    const actual = Buffer.allocUnsafe(bytes.length);
    for (let offset = 0; offset < actual.length;) {
      const {bytesRead} = await handle.read(actual, offset, actual.length - offset, start + offset);
      assert.ok(bytesRead > 0, 'PPO_SAMPLE_APPEND_SHORT_READ');
      offset += bytesRead;
    }
    assert.ok(bytes.equals(actual), 'PPO_SAMPLE_APPEND_READBACK_MISMATCH');
  } finally {
    await handle.close();
  }
}
