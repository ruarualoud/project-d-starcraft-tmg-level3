import {controls,blockers,buttonId,describeControl,publicControl} from './table-interactions-v1.mjs';

// Owned by one mounted table, never shared between seats or revisions.
// Writers stay inside React. Readers have no reference to an action callback.
export function createRegistry() {
  const entries=new Map(), listeners=new Set();
  let snapshot=Object.freeze([]);
  function publish() {
    snapshot=Object.freeze([...entries.values()]);
    for(const fn of listeners) fn();
  }
  const subscribe=fn=>{listeners.add(fn); return ()=>listeners.delete(fn);};
  function mount({key,label='',id,disabled=false,reason='',order=0}) {
    const token=Symbol();
    const ref=id || buttonId(label);
    const spec=Object.hasOwn(controls,ref) ? controls[ref] : null;
    entries.set(token,Object.freeze({key,label,id:ref,order,disabled,
      reason:disabled && Object.hasOwn(blockers,reason)?reason:disabled?'disabled':'',
      gesture:spec?.gesture || 'press',effect:spec?.effect || ''}));
    publish();
    return ()=>{if(entries.delete(token))publish();};
  }
  return {mount,subscribe,snapshot:()=>snapshot};
}

export function readTable(goal, rows, revision, result='') {
  const unique=new Map();
  for(const row of rows) unique.set(row.key,unique.has(row.key)?null:row);
  const one=key=>unique.get(key) ?? null;
  // The active map picker takes precedence over a form. The form owns its
  // visible field order, conditional visibility and validation blockers.
  const form=goal.focus==='form';
  const focus=form ? (rows.filter(r=>r.key.startsWith('form:')).sort((a,b)=>a.order-b.order)[0]?.key || 'form') : goal.focus;
  const row=one(focus);
  const reason=!focus ? '' : !row ? (unique.has(focus)?'ambiguous':'unmounted') : row.reason;
  const step=Object.freeze({...goal,focus:reason?'':focus,label:row?.label||'',
    text:reason?blockers[reason]:row?describeControl(row,goal.text):goal.text});
  // Resolve only known public UI semantics. Even a label from the local
  // accessibility tree can contain a user name and must stay on the client.
  const spec=row && publicControl(row.id,goal.id);
  const previewReason=form && one('form')?.reason;
  const screen=Object.freeze({mode:'table',revision,step:goal.id,
    ...(previewReason ? {previewBlocked:previewReason} : {}),
    ...(reason?{blocked:reason}:spec && (!spec.label || spec.label===row?.label) ? {ui:row.id}
      :focus?{blocked:'unverified'}:{})});
  return Object.freeze({
    read_current_ui:()=>screen,
    read_current_step:()=>step,
    list_available_interactions:()=>rows.filter(r=>!r.disabled && one(r.key)),
    describe_interaction:one,
    explain_disabled:key=>one(key)?blockers[one(key).reason] || null:
      unique.has(key)?blockers.ambiguous:blockers.unmounted,
    read_interaction_result:()=>result,
  });
}

// A table under a different room, seat or revision cannot answer a chat.
// Fail closed when two surfaces for the same seat overlap during navigation.
export function createTableBridge() {
  const tables=new Map();
  return {
    connect(scope,reader) {
      const token=Symbol();
      tables.set(token,{scope,reader});
      return ()=>tables.delete(token);
    },
    read(scope,revision) {
      const items=[...tables.values()].filter(t=>t.scope===scope);
      if(items.length!==1)return undefined;
      const screen=items[0].reader.read_current_ui();
      return screen.revision===revision ? screen : undefined;
    },
  };
}
