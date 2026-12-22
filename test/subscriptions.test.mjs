import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ts from "typescript";
import { subscriptionsEnabled } from "../src/lib/subscriptions.ts";

test("only an explicit API boolean opts into subscription features", () => {
  for (const response of [undefined, null, {}, { data: null }, { data: {} }]) {
    assert.equal(subscriptionsEnabled(response), false);
  }
  for (const value of [false, null, 0, 1, "false", "true", {}]) {
    assert.equal(subscriptionsEnabled({ data: { subscription_enabled: value } }), false);
  }
  assert.equal(subscriptionsEnabled({ data: { subscription_enabled: true } }), true);
});

// Render the actual landing section with cached offers from a previously enabled session.
const landing = new URL("../src/components/landing/landing-live-content.tsx", import.meta.url);
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "next/image" || specifier === "next/link") return next(specifier + ".js", context);
    if (specifier === "@/services/artists" || specifier === "@/services/billing") {
      return { url: "data:text/javascript,export function getArtists() {} export function getPlans() {}", shortCircuit: true };
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url !== landing.href) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(landing, "utf8"), {
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext },
    });
    return { format: "module", source: outputText, shortCircuit: true };
  },
});
const { LandingLiveContent } = await import(landing.href);
hooks.deregister();

test("the landing page hides cached offers and disables the catalog request until enabled", () => {
  const client = new QueryClient();
  client.setQueryData(["plans"], { data: {
    environment: "test",
    offers: [{ code: "artist_pro", name: "Artist Pro", amount: 1999, currency: "usd", limits: {} }],
  } });
  const render = (subscriptions) => renderToStaticMarkup(createElement(QueryClientProvider,
    { client }, createElement(LandingLiveContent, { subscriptions })));
  const disabled = render(false);
  assert.match(disabled, /Browse every artist/);
  assert.doesNotMatch(disabled, /pricing|Artist Pro\b|plan catalog|19\.99/i);
  assert.equal(client.getQueryCache().find({ queryKey: ["plans"] }).options.enabled, false);
  const enabled = render(true);
  assert.match(enabled, /href="\/pricing"/);
  assert.match(enabled, /Artist Pro/);
  assert.match(enabled, /19\.99/);
  assert.equal(client.getQueryCache().find({ queryKey: ["plans"] }).options.enabled, true);
  client.clear();
});
