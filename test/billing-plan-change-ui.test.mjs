import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

// Render the real status component with an isolated auth context and billing responses.
const componentUrl = new URL("../src/components/billing/plan-change-status.tsx", import.meta.url).href;
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/components/common/auth-provider") {
      return { url: "data:text/javascript,export function useAuth() { return { user: null }; }", shortCircuit: true };
    }
    if (specifier === "@/lib/billing") {
      return nextResolve(new URL("../src/lib/billing.ts", import.meta.url).href, context);
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === componentUrl) {
      const source = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
        compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext },
      }).outputText;
      return { format: "module", source, shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});
const { PlanChangeStatus } = await import(componentUrl);
hooks.deregister();

function renderStatus(status, { attempt = null, effectivePlan = "artist_pro", paymentUrl = null } = {}) {
  return renderToStaticMarkup(createElement(PlanChangeStatus, { billing: {
    subscription: { data: { data: {
      effective_plan: effectivePlan,
      plan_change: { reference: "change-1", target_plan: "artist_pro", status, effective_at: null, payment_url: paymentUrl },
    } }, isFetching: false, refetch() {} },
    attempt, change: { isPending: false, mutate() {} }, withdraw: { isPending: false, mutate() {} }, error: "",
  } }));
}

test("applied change renders success with no pending, payment, retry, or withdrawal controls", () => {
  const html = renderStatus("applied", { paymentUrl: "https://invoice.stripe.com/i/old" });
  assert.match(html, /Plan change completed/);
  assert.match(html, /No further payment action is needed/);
  assert.doesNotMatch(html, /Plan change in progress|Withdraw pending change|Complete upgrade payment|Refresh status|Retry saved/);
  assert.doesNotMatch(html, /https:\/\/invoice.stripe.com/);
});

test("awaiting payment keeps payment and withdrawal controls", () => {
  const html = renderStatus("awaiting_payment", { effectivePlan: "artist_starter", paymentUrl: "https://invoice.stripe.com/i/pending" });
  assert.match(html, /Plan change in progress/);
  assert.match(html, /Complete upgrade payment/);
  assert.match(html, /Withdraw pending change/);
  assert.match(html, /Refresh status/);
});

test("scheduled change remains pending and withdrawable", () => {
  const html = renderStatus("scheduled");
  assert.match(html, /Plan change scheduled/);
  assert.match(html, /Your current plan stays active until renewal/);
  assert.match(html, /Withdraw pending change/);
});

test("withdrawn change has no pending controls", () => {
  const html = renderStatus("cancelled");
  assert.match(html, /Plan change withdrawn/);
  assert.doesNotMatch(html, /Withdraw pending change|Refresh status|Plan change in progress/);
});

test("an older completed record cannot hide a new saved request", () => {
  const html = renderStatus("applied", { attempt: { planCode: "artist_starter" } });
  assert.match(html, /Plan change in progress/);
  assert.match(html, /artist starter/);
  assert.match(html, /Retry saved plan change/);
  assert.doesNotMatch(html, /Plan change completed|Withdraw pending change/);
});

test("a resolved saved request immediately shows the completed state", () => {
  const html = renderStatus("applied", { attempt: { planCode: "artist_pro" } });
  assert.match(html, /Plan change completed/);
  assert.doesNotMatch(html, /Retry saved plan change/);
});
