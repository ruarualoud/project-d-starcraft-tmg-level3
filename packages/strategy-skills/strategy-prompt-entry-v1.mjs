import {clone} from '../skill-production/common.mjs';
// Shared exact projection used by live prompts and offline delivery evidence.
export function compactStrategyEntry(entry) {
  const fields = [
    "axis", "title", "when", "objective", "steps", "decisionProcedure", "procedure",
    "alternatives", "opponentBranches", "risk", "reviseIf",
    "requiredQueries",
  ];
  const excerpt = Object.fromEntries(fields.filter((field) => entry?.[field] !== undefined)
    .map((field) => [field, clone(entry[field])]));
  // Keep the signed excerpt intact and identify the separate Host clarification.
  if (Array.isArray(excerpt.alternatives)
    && excerpt.alternatives.some(item => item?.option === "保留关键激活并提前 Pass")) {
    excerpt.hostRuleClarification = "想让关键单位稍后在本阶段行动时，可先激活另一个单位。选择普通 Pass 会放弃己方在本阶段的所有剩余激活，包括该关键单位。比较的是这些机会与下一阶段先手的价值。";
  }
  return excerpt;
}
