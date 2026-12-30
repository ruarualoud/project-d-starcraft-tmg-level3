// Only expose sanitized engine fault codes from local synthetic two-seat tests.
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
assert(existsSync('.personal-staging')&&process.argv.includes('--ephemeral-port'))
const file=pathToFileURL(resolve('scripts/support/human-roster-lobby-v1.mjs')).href
registerHooks({load(url,ctx,next){
 const out=next(url,ctx)
 if(url!==file)return out
 const source=String(out.source)
 assert(source.includes('openingIssues.set(s.id,'))
 return {...out,source:source.replace('openingIssues.set(s.id,',`console.error('Local opening',String(error.message).slice(0,220),String(error.stack).split('\\n').slice(1,6).map(f=>f.replace(process.cwd(),'')));openingIssues.set(s.id,`)}
}})
