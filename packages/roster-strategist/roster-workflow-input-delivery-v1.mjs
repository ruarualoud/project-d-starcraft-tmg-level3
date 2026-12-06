// Transport projection identity shared by request assembly and recovery.
// It is not a fact/strategy version and grants no semantic retry or approval.
export const ROSTER_WORKFLOW_INPUT_DELIVERY_VERSION_V1='source_directories_v2';
export const ROSTER_WORKFLOW_DICTIONARY_DELIVERY_V1='source_directories_dictionary_v1';
export const ROSTER_WORKFLOW_MAP_DELIVERY_V1='source_directories_map_terrain_v1';
const versions=['exact_json_children_v1',ROSTER_WORKFLOW_INPUT_DELIVERY_VERSION_V1,ROSTER_WORKFLOW_DICTIONARY_DELIVERY_V1,ROSTER_WORKFLOW_MAP_DELIVERY_V1];

export function rosterWorkflowContextLimitRejectionV1(rejection){
  return rejection?.httpStatus===400&&(rejection.contextLengthExceeded===true||rejection.providerErrorCode==='context_length_exceeded');
}
export function rosterWorkflowCanReflowInputV1({operationState,request,inputDeliveryVersion}){
  const requested=versions.indexOf(inputDeliveryVersion);
  const delivered=versions.indexOf(request?.promptNodes?.find(n=>n.kind==='workflow_input_delivery')?.version);
  return requested>=0&&requested>delivered
    &&!operationState?.contextReflows?.some(row=>row.inputDeliveryVersion===inputDeliveryVersion);
}
