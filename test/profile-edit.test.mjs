import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import ts from "typescript";

// Exercise the actual component's event handlers and services with a small hook
// host. Requests are controlled so cancelled uploads can still settle out of order.
let host;
const componentUrl = new URL("../src/components/profile/profile-card.tsx", import.meta.url).href;
const stub = (source) => `data:text/javascript,${encodeURIComponent(source)}`;
globalThis.__profileEditHost = () => host;
const uiNames = ["Dialog", "DialogContent", "DialogDescription", "DialogFooter", "DialogHeader", "DialogTitle", "Tabs", "TabsList", "TabsTrigger", "UserAvatar", "XpnLoader", "ProfileSafetyActions"];
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL === componentUrl && specifier === "react") {
      return { url: stub(`
        export const useState = (value) => globalThis.__profileEditHost().useState(value);
        export const useRef = (value) => globalThis.__profileEditHost().useRef(value);
        export const useEffect = (effect) => globalThis.__profileEditHost().useEffect(effect);
      `), shortCircuit: true };
    }
    if (context.parentURL === componentUrl && specifier === "@tanstack/react-query") {
      return { url: stub(`
        export const useQuery = ({queryKey}) => queryKey[0] === "profile"
          ? {data: {data: globalThis.__profileEditHost().profile}} : {};
        export const useInfiniteQuery = () => ({data: {pages: []}});
        export const useQueryClient = () => ({
          setQueryData(key, update) { const h = globalThis.__profileEditHost(); h.profile = update({data: h.profile}).data; },
          invalidateQueries() {},
        });
      `), shortCircuit: true };
    }
    if (specifier === "@/components/common/auth-provider") {
      return { url: stub(`export const useAuth = () => ({authenticated: true, loading: false, token: "test-token", user: {id: 1}, refreshUser: async () => {}});`), shortCircuit: true };
    }
    if (specifier === "@/components/common/theme-provider") {
      return { url: stub(`export const useTheme = () => ({theme: "light"});`), shortCircuit: true };
    }
    if (specifier.startsWith("@/components/")) {
      return { url: stub(uiNames.map((name) => `export const ${name} = "${name}";`).join("\n")), shortCircuit: true };
    }
    if (specifier === "next/link") return { url: stub('export default "a";'), shortCircuit: true };
    if (specifier === "next/navigation") return { url: stub("export const useRouter = () => ({replace() {}});"), shortCircuit: true };
    if (specifier.startsWith("@/")) return nextResolve(new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href, context);
    if (specifier.startsWith("./") && context.parentURL?.includes("/src/")) return nextResolve(`${specifier}.ts`, context);
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === componentUrl) {
      return { format: "module", source: ts.transpileModule(readFileSync(new URL(url), "utf8"), {
        compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext },
      }).outputText, shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});
const { ProfileCard } = await import(componentUrl);
hooks.deregister();

function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!tree || typeof tree !== "object") return [];
  return [tree, ...nodes(tree.props?.children)];
}
function textOf(tree) {
  if (Array.isArray(tree)) return tree.map(textOf).join("");
  if (tree == null || typeof tree === "boolean") return "";
  if (typeof tree !== "object") return String(tree);
  if (tree.type?.name === "FieldError") return textOf(tree.type(tree.props));
  return textOf(tree.props?.children);
}
const flush = () => new Promise((resolve) => setImmediate(resolve));
function setup(t, avatar = "https://example.com/existing.png") {
  const slots = [];
  let cursor = 0;
  host = {
    profile: { id: 1, username: "alice", name: "Alice", avatar, bio: "Hello", followers_count: 0, following_count: 0, likes_count: 0 },
    cleanups: [], requests: [],
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = initial;
      return [slots[index], (value) => { slots[index] = typeof value === "function" ? value(slots[index]) : value; }];
    },
    useRef(initial) {
      const index = cursor++;
      return slots[index] ??= { current: initial };
    },
    useEffect(effect) {
      const index = cursor++;
      if (!(index in slots)) { slots[index] = true; host.cleanups.push(effect()); }
    },
    render() { cursor = 0; return ProfileCard({ username: "alice" }); },
    find(predicate) { const result = nodes(this.render()).find(predicate); assert.ok(result, "Expected UI element exists"); return result; },
    button(label) { return this.find((node) => node.type === "button" && textOf(node).trim() === label); },
    input(id) { return this.find((node) => node.props?.id === id); },
    dialog() { return this.find((node) => node.type === "Dialog"); },
    upload() { return this.find((node) => node.type === "input" && node.props.type === "file"); },
    submit() { return this.find((node) => node.type === "form").props.onSubmit({ preventDefault() {} }); },
    startUpload() { this.upload().props.onChange({ target: { files: [new File(["png"], "avatar.png", {type: "image/png"})], value: "" } }); return this.requests.at(-1); },
  };
  t.mock.method(globalThis, "fetch", (url, options) => new Promise((resolve, reject) => {
    host.requests.push({ url, options, resolve: (data, status = 200) => resolve(new Response(JSON.stringify(data), {status})), reject });
  }));
  t.after(() => { for (const cleanup of host.cleanups) cleanup?.(); });
  host.button("Edit profile").props.onClick();
  return host;
}

for (const avatar of ["https://example.com/existing.png", null]) {
  test(`saves name without a photo upload (avatar: ${avatar})`, async (t) => {
    const h = setup(t, avatar);
    h.input("profile-name").props.onChange({target: {value: "Updated Alice"}});
    const saving = h.submit();
    assert.equal(h.requests.length, 1);
    const request = h.requests[0];
    assert.ok(request.url.endsWith("/auth/profile"));
    assert.equal(request.options.method, "PUT");
    const payload = JSON.parse(request.options.body);
    assert.equal(payload.name, "Updated Alice");
    assert.equal(Object.hasOwn(payload, "avatar"), false);
    request.resolve({data: {...h.profile, ...payload}});
    await saving;
    assert.equal(h.profile.avatar, avatar);
    assert.equal(h.dialog().props.open, false);
  });
}

test("removing an existing photo explicitly saves a null avatar", async (t) => {
  const h = setup(t);
  h.button("Remove").props.onClick();
  const saving = h.submit();
  assert.equal(JSON.parse(h.requests[0].options.body).avatar, null);
  h.requests[0].resolve({data: {...h.profile, avatar: null}});
  await saving;
});

for (const dismissal of ["Cancel", "dialog close", "Remove", "URL change"]) {
  test(`${dismissal} aborts upload and ignores its late response`, async (t) => {
    const h = setup(t);
    const request = h.startUpload();
    assert.equal(h.upload().props.disabled, true);
    if (dismissal === "dialog close") h.dialog().props.onOpenChange(false);
    else if (dismissal === "URL change") h.input("profile-avatar").props.onChange({target: {value: "https://example.com/manual.png"}});
    else h.button(dismissal).props.onClick();
    assert.equal(request.options.signal.aborted, true);
    if (["Cancel", "dialog close"].includes(dismissal)) h.button("Edit profile").props.onClick();
    assert.equal(h.upload().props.disabled, false);
    const expectedAvatar = h.input("profile-avatar").props.value;
    request.resolve({data: {avatar_url: "https://example.com/abandoned.png"}});
    await flush();
    assert.equal(h.input("profile-avatar").props.value, expectedAvatar);
    assert.equal(h.upload().props.disabled, false);
  });
}

test("old upload failure cannot stop a newer upload or show stale errors", async (t) => {
  const h = setup(t);
  const old = h.startUpload();
  h.button("Cancel").props.onClick();
  h.button("Edit profile").props.onClick();
  const current = h.startUpload();
  old.reject(new Error("Old upload failed"));
  await flush();
  assert.equal(h.upload().props.disabled, true);
  assert.doesNotMatch(textOf(h.render()), /Old upload failed|Could not upload/);
  current.resolve({data: {avatar_url: "https://example.com/new.png"}});
  await flush();
  assert.equal(h.upload().props.disabled, false);
  assert.equal(h.input("profile-avatar").props.value, "https://example.com/new.png");
  const saving = h.submit();
  assert.equal(JSON.parse(h.requests.at(-1).options.body).avatar, "https://example.com/new.png");
  h.requests.at(-1).resolve({data: {...h.profile, avatar: "https://example.com/new.png"}});
  await saving;
});

test("file upload validation appears only beside the photo and does not block name saving", async (t) => {
  const h = setup(t);
  const request = h.startUpload();
  assert.ok(request.options.body instanceof FormData);
  assert.equal(request.options.body.get("file").name, "avatar.png");
  request.resolve({message: "The File field is required.", errors: {file: ["The File field is required."]}}, 422);
  await flush();
  const errors = nodes(h.render()).filter((node) => node.type?.name === "FieldError");
  assert.equal(errors.length, 1);
  assert.deepEqual(errors[0].props.messages, ["The File field is required."]);
  assert.equal(textOf(h.render()).split("The File field is required.").length - 1, 1);
  const saving = h.submit();
  assert.ok(h.requests.at(-1).url.endsWith("/auth/profile"));
  h.requests.at(-1).resolve({data: h.profile});
  await saving;
});

test("username validation is displayed once; general failures remain visible", async (t) => {
  const h = setup(t);
  h.input("profile-username").props.onChange({target: {value: "new_User@"}});
  const saving = h.submit();
  const message = "The username may only contain letters, numbers, dashes and underscores.";
  h.requests[0].resolve({message, errors: {username: [message]}}, 422);
  await saving;
  assert.equal(textOf(h.render()).split(message).length - 1, 1);
  const retry = h.submit();
  h.requests[1].resolve({message: "Service unavailable"}, 503);
  await retry;
  assert.match(textOf(h.render()), /Service unavailable/);
});

test("unmount aborts the active upload and releases its preview", (t) => {
  const revoke = t.mock.method(URL, "revokeObjectURL");
  const h = setup(t);
  const request = h.startUpload();
  for (const cleanup of h.cleanups) cleanup?.();
  assert.equal(request.options.signal.aborted, true);
  assert.equal(revoke.mock.callCount(), 1);
});
