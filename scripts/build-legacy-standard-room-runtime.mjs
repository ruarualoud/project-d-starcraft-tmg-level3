// Rebuild the archived executable from the committed source. Product startup imports
// the shipped module and needs neither Git, esbuild, nor access to a working tree.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const revision = 'aa4e3aca149410bfe4eb378a10aa8ecfa7a21a13';
const output = path.join(root, 'packages/product-composition/archived/standard-room-aa4e3ac.mjs');
const require = createRequire(new URL('../apps/starcraft-tmg-expo/package.json', import.meta.url));
const esbuild = require('esbuild');
if (esbuild.version !== '0.27.2') throw Error('Use esbuild 0.27.2 for this archived module.');
const spatialFile = 'packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
const spatialBytes = gunzipSync(await readFile(new URL('./support/archived-sources/standard-spatial-20261109.mjs.gz', import.meta.url)));
if (createHash('sha256').update(spatialBytes).digest('hex') !== '4b0728b4d546e21ac7dd3a1d0e00b019d8228e2a75aa8c0154a840c9004e0ac9') {
  throw Error('Historical reserve-entry source does not match the Nov 9 deployment manifest.');
}
const code = `
  export {createOfficialCurrentProductMatchRuntimeV1 as createBase} from './packages/product-composition/official-current-product-match-runtime-v1.mjs';
  export {createOfficialCurrentProductMatchRuntimeV6 as createSingleton} from './packages/product-composition/official-current-product-match-runtime-v6.mjs';
`;
const result = await esbuild.build({
  absWorkingDir: root, logLevel: 'error', stdin: { contents: code, resolveDir: root, sourcefile: 'archived-entry.mjs' },
  format: 'esm', platform: 'node', target: 'node24', bundle: true, write: false,
  banner: {js: '// Generated from Project D '+revision+' with the 2026-11-09 reserve-entry source. Rebuild with scripts/build-legacy-standard-room-runtime.mjs.'},
  plugins: [{name: 'pinned-source', setup(build) {
    build.onResolve({filter: /^\./}, args => {
      const importer = path.isAbsolute(args.importer) ? path.relative(root, args.importer) : args.importer;
      const file = path.posix.normalize(path.posix.join(path.posix.dirname(importer), args.path));
      if (file.startsWith('packages/') || file.startsWith('content/')) return {path: file, namespace: 'pinned'};
      if (file === '../scripts/starcraft-tmg-rules-v0.mjs') {
        return {path: '../../../../scripts/starcraft-tmg-rules-v0.mjs', external: true};
      }
      throw Error('Unaccounted archived dependency: '+file);
    });
    build.onLoad({filter: /.*/, namespace: 'pinned'}, ({path: file}) => ({
      contents: file === spatialFile ? spatialBytes.toString('utf8') : execFileSync('git', ['show', revision+':'+file], {cwd: root, encoding: 'utf8', maxBuffer: 8*1024*1024}),
      loader: 'js',
    }));
  }}],
});
const digest = createHash('sha256').update(result.outputFiles[0].contents).digest('hex');
if (digest !== 'b87b1a31008f3646a65dddcf4cc7191667759421dbc4e969e1cf9499996fc47e') {
  throw Error('Rebuilt historical product module has an unregistered digest: '+digest);
}
await mkdir(path.dirname(output), {recursive:true});
await writeFile(output, result.outputFiles[0].contents);
