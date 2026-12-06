import { attestPinnedDshRuntimeV1 } from '../../../starcraft-tmg-level3/packages/skill-generation-runtime/dsh-pinned-runtime-v1.mjs';
import { prepareExecutionProjection } from '../../../starcraft-tmg-level3/packages/skill-production/runtime-projection.mjs';
import { writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve('starcraft-tmg-level3'),pin=await attestPinnedDshRuntimeV1({repositoryRoot:root});
const projection=await prepareExecutionProjection(root,pin);
await writeFile(path.join(import.meta.dirname,'../receipts/ai-new','vendor-production-'+process.argv[2]+'.json'),JSON.stringify({sourceRoot:projection.sourceRoot,manifest:projection.manifestHash,inode:(await stat(projection.sourceRoot)).ino,receipt:projection.receipt}));
