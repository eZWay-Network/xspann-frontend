import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { isPlanChangePending, isStalePlanOfferError, planChangeAttemptResolved, planChangeBlockReason, planChangeState, planSelectionState } from "../src/lib/billing.ts";
import { clearPlanChangeAttempt, getPlanChangeAttempt, parsePlanChangeAttempt, savePlanChangeAttempt, subscribePlanChangeAttempts } from "../src/lib/plan-change-attempt.ts";

// Node's TS runner needs the extension that the Next bundler resolves in production.
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "./api" && context.parentURL?.endsWith("/src/services/billing.ts")) {
      return nextResolve("./api.ts", context);
    }
    return nextResolve(specifier, context);
  },
});
const { changeSubscriptionPlan, cancelPlanChange } = await import("../src/services/billing.ts");
hooks.deregister();

const now = Date.parse("2026-11-29T00:00:00Z");
const starter = {
  status: "active", plan: "artist_starter", effective_plan: "artist_starter",
  paid_through: "2026-12-15T00:00:00Z", period_end: "2026-12-15T00:00:00Z",
  cancel_at_period_end: false, renewal_pending: false, plan_change: null,
};

test("active renewing Starter can upgrade and Pro can downgrade", () => {
  assert.equal(planChangeBlockReason(starter, now), null);
  assert.equal(planSelectionState("artist_pro", starter), "change");
  assert.equal(planChangeBlockReason({ ...starter, plan: "artist_pro", effective_plan: "artist_pro" }, now), null);
});

test("unverified upgrade does not mark Pro current or allow another change", () => {
  const subscription = { ...starter, plan: "artist_pro", plan_change: {
    reference: "change-1", target_plan: "artist_pro", status: "awaiting_payment",
    payment_url: "https://invoice.stripe.com/i/example", effective_at: null,
  } };
  assert.equal(planSelectionState("artist_starter", subscription), "current");
  assert.equal(planSelectionState("artist_pro", subscription), "change");
  assert.equal(planChangeBlockReason(subscription, now), "Plan change pending");
});

test("scheduled downgrade preserves current Pro until authoritative access changes", () => {
  const subscription = { ...starter, plan: "artist_pro", effective_plan: "artist_pro", plan_change: {
    reference: "change-2", target_plan: "artist_starter", status: "scheduled",
    payment_url: null, effective_at: starter.period_end,
  } };
  assert.equal(planSelectionState("artist_pro", subscription), "current");
  assert.equal(planChangeBlockReason(subscription, now), "Plan change pending");
});

test("cancelled, expired, free, unknown, and non-active subscriptions cannot change plans", () => {
  for (const subscription of [
    undefined,
    { ...starter, cancel_at_period_end: true },
    { ...starter, renewal_pending: true },
    { ...starter, paid_through: "2026-11-28T00:00:00Z" },
    { ...starter, paid_through: "invalid" },
    { ...starter, paid_through: null },
    { ...starter, effective_plan: "free" },
    { ...starter, status: "past_due" },
    { ...starter, status: "canceled" },
  ]) assert.ok(planChangeBlockReason(subscription, now));
});

test("only explicit stale offer errors discard the chosen terms", () => {
  assert.equal(isStalePlanOfferError({ status: 422, errors: { offer_version: ["Choose current terms"] } }), true);
  assert.equal(isStalePlanOfferError({ status: 409, message: "The offer has changed." }), true);
  assert.equal(isStalePlanOfferError({ status: 409, message: "A plan change is pending." }), false);
  assert.equal(isStalePlanOfferError({ status: 503, message: "Offer version unavailable" }), false);
});

test("plan change sends only contract fields and withdrawal sends no body", async (t) => {
  const requests = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    requests.push({ url, options });
    return Response.json({ data: starter });
  });
  await changeSubscriptionPlan("artist_pro", "terms-2", "stable-change-key", "test-token");
  await cancelPlanChange("test-token");
  assert.ok(requests[0].url.endsWith("/billing/subscription/change-plan"));
  assert.equal(requests[0].options.method, "POST");
  assert.equal(requests[0].options.headers["Idempotency-Key"], "stable-change-key");
  assert.equal(requests[0].options.headers.Authorization, "Bearer test-token");
  assert.deepEqual(JSON.parse(requests[0].options.body), { plan_code: "artist_pro", offer_version: "terms-2" });
  assert.ok(requests[1].url.endsWith("/billing/subscription/cancel-plan-change"));
  assert.equal(requests[1].options.method, "POST");
  assert.equal(requests[1].options.body, undefined);
});

test("a lost response preserves account-scoped identity and exact payload for retry", async (t) => {
  const storage = new Map();
  const events = new EventTarget();
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  t.after(() => {
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else delete globalThis.window;
    if (originalStorage) Object.defineProperty(globalThis, "localStorage", originalStorage);
    else delete globalThis.localStorage;
  });
  Object.defineProperty(globalThis, "window", { configurable: true, value: events });
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  } });
  let notifications = 0;
  const unsubscribe = subscribePlanChangeAttempts(() => notifications++);
  const saved = { userId: 7, key: "durable-change-key", planCode: "artist_pro", offerVersion: "old-terms", createdAt: "2026-11-29T00:00:00Z" };
  savePlanChangeAttempt(saved);
  const requests = [];
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    assert.equal(getPlanChangeAttempt(7).key, saved.key);
    requests.push(options);
    if (requests.length === 1) throw new TypeError("Network connection lost");
    return Response.json({ data: starter });
  });
  await assert.rejects(changeSubscriptionPlan(saved.planCode, saved.offerVersion, saved.key, "test-token"), /Network/);
  assert.deepEqual(getPlanChangeAttempt(7), saved);
  assert.equal(getPlanChangeAttempt(8), null);
  const retry = getPlanChangeAttempt(7);
  await changeSubscriptionPlan(retry.planCode, retry.offerVersion, retry.key, "test-token");
  assert.equal(requests[0].body, requests[1].body);
  assert.equal(requests[0].headers["Idempotency-Key"], requests[1].headers["Idempotency-Key"]);
  clearPlanChangeAttempt(7);
  assert.equal(getPlanChangeAttempt(7), null);
  assert.equal(notifications, 2);
  unsubscribe();
});

test("invalid and other-account saved attempts are ignored", () => {
  assert.equal(parsePlanChangeAttempt("{broken", 7), null);
  assert.equal(parsePlanChangeAttempt(JSON.stringify({ userId: 8, key: "key" }), 7), null);
  assert.equal(parsePlanChangeAttempt(JSON.stringify({ userId: 7, key: "key", planCode: "free", offerVersion: "v1", createdAt: "today" }), 7), null);
});


test("historical applied upgrades allow the next plan change without changing current access", () => {
  const subscription = { ...starter, effective_plan: "artist_pro", plan_change: {
    reference: "applied-1", target_plan: "artist_pro", status: "applied",
    effective_at: "2026-11-29T00:00:00Z", payment_url: null,
  } };
  assert.equal(planChangeState(subscription.plan_change), "applied");
  assert.equal(isPlanChangePending(subscription.plan_change), false);
  assert.equal(planChangeBlockReason(subscription, now), null);
  assert.equal(planSelectionState("artist_pro", subscription), "current");
  assert.equal(planSelectionState("artist_starter", subscription), "change");
  assert.equal(planChangeBlockReason({ ...subscription, renewal_pending: true }, now), "Subscription update pending");
});

test("only known terminal plan changes release pending-action guards", () => {
  for (const status of ["awaiting_payment", "scheduled", "processing", "unknown_future_status"]) {
    assert.equal(isPlanChangePending({ status }), true);
  }
  for (const status of ["applied", "cancelled", "canceled"]) {
    assert.equal(isPlanChangePending({ status }), false);
  }
  assert.equal(isPlanChangePending(null), false);
});

test("historical changes cannot discard a new request's retry identity", () => {
  const cancelled = { ...starter, plan_change: { target_plan: "artist_pro", status: "cancelled" } };
  assert.equal(planChangeAttemptResolved("artist_pro", cancelled), false);
  assert.equal(planChangeAttemptResolved("artist_pro", { ...cancelled, plan_change: { target_plan: "artist_pro", status: "applied" } }), false);
  assert.equal(planChangeAttemptResolved("artist_pro", { ...cancelled, plan_change: { target_plan: "artist_pro", status: "awaiting_payment" } }), true);
  assert.equal(planChangeAttemptResolved("artist_pro", { ...cancelled, effective_plan: "artist_pro" }), true);
  assert.equal(planChangeAttemptResolved("artist_starter", { ...cancelled, plan_change: { target_plan: "artist_pro", status: "awaiting_payment" } }), false);
});
