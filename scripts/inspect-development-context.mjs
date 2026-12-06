// Routing shim only; the active worktree owns the implementation.
import { inspectDevelopmentContext } from '../.worktrees/ticket-27-slice-271-codex-integration/scripts/inspect-development-context.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
export { inspectDevelopmentContext };
if (typeof process !== 'undefined' && process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  console.log(JSON.stringify(await inspectDevelopmentContext(), null, 2));
}
