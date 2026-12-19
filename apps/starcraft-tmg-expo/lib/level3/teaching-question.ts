export type TeachingMode = "table" | "rules";

export function defaultTeachingQuestion(mode: TeachingMode, zh: boolean) {
  if (mode === "table") {
    return zh ? "我现在具体该点什么，做完会看到什么？" : "What should I click next, and what will I see?";
  }
  return zh ? "这一阶段有哪些规则？为什么要这样做？" : "What are the rules for this phase, and why?";
}

// Continue reconstructs the teaching route from the saved user turn alone.
export function teachingQuestion(mode: TeachingMode, draft: string, zh: boolean) {
  const question = draft.trim().replace(/^【教(?:游戏|操作)】\s*/u, "");
  const tag = mode === "rules" ? "【教游戏】" : "【教操作】";
  return tag + (question || defaultTeachingQuestion(mode, zh));
}
