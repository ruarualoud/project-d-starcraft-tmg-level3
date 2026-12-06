from preserve_after_restart import *
def context():
 for p in tree(tr):
  parts=p.relative_to(tr).parts
  if ('rooms' in parts and not any('.preparing-' in x for x in parts)) or 'watch' in parts:continue
  if p.suffix in ('.json','.mjs','.md','.sqlite','.jsonl') and ('acceptance.json.published' in parts or ('workspace' not in parts and 'rooms' not in parts)):
   yield p,'roster-plan-or-binding'
 for p in tree(tr):
  parts=p.relative_to(tr).parts
  if 'rooms' in parts and not any('.preparing-' in x for x in parts):continue
  yield p,'room-auxiliary'
runlist(context(),'context')
