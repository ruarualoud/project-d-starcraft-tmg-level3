import fs from 'node:fs'
import path from 'node:path'
import {randomBytes,generateKeyPairSync} from 'node:crypto'
export function temporaryVault(root){
  const vault=fs.mkdtempSync(path.join(root,'build/wave4-web/local-fixture-'))
  for(const n of ['store.bin','hmac.bin'])fs.writeFileSync(path.join(vault,n),randomBytes(32),{mode:0o600,flag:'wx'})
  fs.writeFileSync(path.join(vault,'signer.pem'),generateKeyPairSync('ed25519').privateKey.export({format:'pem',type:'pkcs8'}),{mode:0o600,flag:'wx'})
  return vault
}
