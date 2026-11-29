export type PlanChangeAttempt = {
  userId: number;
  key: string;
  planCode: string;
  offerVersion: string;
  createdAt: string;
};

const EVENT = "xpn-plan-change-attempt-changed";
const storageKey = (userId: number) => `xpn-plan-change-attempt:${userId}`;

export function planChangeAttemptSnapshot(userId: number) {
  return typeof window === "undefined" ? null : localStorage.getItem(storageKey(userId));
}

export function parsePlanChangeAttempt(snapshot: string | null, userId: number): PlanChangeAttempt | null {
  try {
    const value = JSON.parse(snapshot ?? "null");
    if (value?.userId !== userId || typeof value.key !== "string" || !value.key
      || !["artist_starter", "artist_pro"].includes(value.planCode)
      || typeof value.offerVersion !== "string" || !value.offerVersion
      || typeof value.createdAt !== "string") return null;
    return value;
  } catch {
    return null;
  }
}

export function getPlanChangeAttempt(userId: number) {
  return parsePlanChangeAttempt(planChangeAttemptSnapshot(userId), userId);
}

export function savePlanChangeAttempt(attempt: PlanChangeAttempt) {
  localStorage.setItem(storageKey(attempt.userId), JSON.stringify(attempt));
  window.dispatchEvent(new Event(EVENT));
}

export function clearPlanChangeAttempt(userId: number) {
  localStorage.removeItem(storageKey(userId));
  window.dispatchEvent(new Event(EVENT));
}

export function subscribePlanChangeAttempts(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}
