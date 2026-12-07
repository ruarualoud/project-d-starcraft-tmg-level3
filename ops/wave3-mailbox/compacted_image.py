import hashlib,io,json
import numpy as np
import zstandard as zs
from PIL import Image

def restore_record(meta_path):
    meta=json.loads(meta_path.read_text())
    with Image.open(meta_path.parent/meta['anchor']) as f:base=np.asarray(f.convert('RGB'))
    delta=zs.ZstdDecompressor().decompress((meta_path.parent/meta['data']).read_bytes())
    data=np.bitwise_xor(base,np.frombuffer(delta,dtype=np.uint8).reshape(base.shape))
    assert hashlib.sha256(data.tobytes()).hexdigest()==meta['pixel_sha256']
    result=io.BytesIO()
    Image.fromarray(data).save(result,format='PNG',compress_level=4)
    assert hashlib.sha256(result.getvalue()).hexdigest()==meta['png_sha256']
    return result.getvalue()
