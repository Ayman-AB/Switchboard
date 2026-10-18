export type Fallback = "maintenance" | "old" | "custom";
export type Rule = { id: string; attribute: "country" | "plan" | "userId"; op: "is" | "is one of" | "contains"; value: string; result: "New version" | "Fallback" | "Maintenance" };

export type Draft = {
  on: boolean;
  rollout: number;
  fallback: Fallback;
  message: string;
  backAt: string;
  rules: Rule[];
  testers: string[];
};

export type TestUser = { userId: string; country: string; plan: string };

export const DEFAULT_MESSAGE = "We're making a few improvements. Please try again shortly.";

export const fallbackLabel: Record<Fallback, string> = {
  maintenance: "Maintenance page",
  old: "Old design",
  custom: "Custom variant",
};

export const defaultRules: Rule[] = [
  { id: "r1", attribute: "country", op: "is", value: "United States", result: "New version" },
  { id: "r2", attribute: "plan", op: "is one of", value: "Pro, Enterprise", result: "New version" },
];

// Stable 0-99 bucket so the same user always gets the same rollout result.
export function bucket(userId: string, flagKey: string) {
  let h = 0;
  const s = `${userId}:${flagKey}`;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h % 100;
}

function matches(rule: Rule, user: TestUser) {
  const actual = String(user[rule.attribute]).toLowerCase();
  const target = rule.value.trim().toLowerCase();
  if (!target) return false;
  if (rule.op === "is") return actual === target;
  if (rule.op === "contains") return actual.includes(target);
  return target.split(",").map((v) => v.trim()).includes(actual);
}

export function evaluate(draft: Draft, user: TestUser, flagKey: string): { variant: string; reason: string } {
  const fallback = fallbackLabel[draft.fallback];
  if (!draft.on) {
    if (draft.testers.includes(user.userId)) return { variant: "New version", reason: "Tester bypass" };
    return { variant: fallback, reason: "Flag is off" };
  }
  for (let i = 0; i < draft.rules.length; i++) {
    const r = draft.rules[i];
    if (matches(r, user)) {
      const variant = r.result === "Fallback" ? fallback : r.result === "Maintenance" ? "Maintenance page" : "New version";
      return { variant, reason: `Matched rule ${i + 1}: ${r.attribute} ${r.op} ${r.value}` };
    }
  }
  if (bucket(user.userId, flagKey) < draft.rollout) return { variant: "New version", reason: `Inside the ${draft.rollout}% rollout` };
  return { variant: fallback, reason: `Outside the ${draft.rollout}% rollout` };
}