export const STANDARD_ROLEPLAY_WIRE_PACK_V1='companion_standard_roleplay_live_v1';
export const STANDARD_MATCHUP_WIRE_PACK_V1='companion_standard_matchup_live_v1';
export const SHARED_MATCHUP_STRATEGY_WIRE_PACK_V1='companion_matchup_strategy_live_v1';
export const SHARED_MATCHUP_CHOICE_WIRE_PACK_V1='companion_matchup_choice_live_v1';
export const isNativeStandardRoleplayWirePackV1 = pack =>
  pack === STANDARD_ROLEPLAY_WIRE_PACK_V1 || pack === STANDARD_MATCHUP_WIRE_PACK_V1
  || pack === SHARED_MATCHUP_STRATEGY_WIRE_PACK_V1 || pack === SHARED_MATCHUP_CHOICE_WIRE_PACK_V1;
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const invalid=()=>{throw Object.assign(new TypeError('STANDARD_ROLEPLAY_WIRE_INVALID'),{code:'STANDARD_ROLEPLAY_WIRE_INVALID'});};
// This is an explicit companion-only transport profile. It does not translate
// generic game promptNodes, grant tools, or reinterpret imported unknown fields.
export function nativeStandardRoleplayMessagesV1(nodes){
  if(!Array.isArray(nodes)||!nodes.length||nodes.length>1024)invalid();
  return nodes.map((node,index)=>{
    if(!object(node)||Object.keys(node).some(key=>!['nodeType','authority','sequence','content'].includes(key)))invalid();
    const role=String(node.nodeType||'').replace(/^companion_/u,'');
    if(!['system','user','assistant'].includes(role)||node.nodeType!=='companion_'+role||node.sequence!==index
      ||node.authority!==(role==='system'?'platform':'participant')||typeof node.content!=='string')invalid();
    return {role,content:node.content};
  });
}

export function assertStandardRoleplayPromptEnvelopeV1(value){
  if(value===undefined)return;
  if(!object(value)||Object.keys(value).some(key=>!['mode','messageCount','roles','messagesHash','reasoningEffort'].includes(key))
    ||value.mode!=='native_ordered_messages_v1'||!Array.isArray(value.roles)||value.roles.length>1026
    ||!Number.isSafeInteger(value.messageCount)||value.messageCount<3||value.messageCount!==value.roles.length
    ||value.roles.some(role=>!['system','developer','user','assistant'].includes(role))
    ||!/^[a-f0-9]{64}$/u.test(value.messagesHash||'')
    ||value.reasoningEffort!==undefined&&!['none','low','medium','high','xhigh'].includes(value.reasoningEffort))invalid();
}
