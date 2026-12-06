// One experiment limit for both the HTTP coordinator and its browser driver.
// This is an operational guard, not a game terminal condition. Resume retains
// the authoritative applied-action count and every previous failure record.
export const TICKET23_AGENT_AGENT_MAX_APPLIED_ACTIONS_V1 = 512;
