// Middleware and login checks. Run: node --test "tests/*.test.mjs"
import test from "node:test"; import assert from "node:assert/strict";
import { fileURLToPath } from "node:url"; const R = process.env.REPO ?? fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const { onRequest } = await import(R + "/functions/_middleware.js");
const mod = await import(R + "/functions/api/proofread.js");
const LIVE = "https://profsharma.com";
const logs = []; for (const k of ["log", "warn", "error"]) { const o = console[k]; console[k] = (...a) => { logs.push(a.join(" ")); }; }
const mid = async (u, init) => { let passed = 0; const r = await onRequest({ request: new Request(u, init), next: () => { passed++; return new Response("PAGE"); } }); return { r, passed }; };

// --- host middleware
const REDIRECT = ["https://dssite-public.pages.dev/", "https://abc12345.dssite-public.pages.dev/a/b?x=1", "https://edits.dssite-public.pages.dev/", "https://a.b.dssite-public.pages.dev/", "https://www.profsharma.com/", "https://WWW.PROFSHARMA.COM/", "https://DSSITE-PUBLIC.pages.dev:8443/", "https://dssite-public.pages.dev./", "https://abc12345.dssite-public.pages.dev./", "https://www.profsharma.com./"];
for (const u of REDIRECT) test(`middleware sends ${u} to the live site`, async () => {
  const { r, passed } = await mid(u); assert.equal(passed, 0, "page was served instead of redirected"); assert.equal(r.status, 308);
  assert.equal(new URL(r.headers.get("location")).origin, LIVE); assert.equal(r.headers.get("cache-control"), "no-store"); });
test("middleware serves the live host", async () => assert.equal((await mid(LIVE + "/")).passed, 1));
test("dotted live host is redirected too", async () => assert.equal((await mid(LIVE + "./")).passed, 0));
for (const p of ["//evil.example/", "/\\evil.example", "/@evil.example", "/%2f%2fevil.example", "/.evil.example", "/?next=https://evil.example", "/%0d%0aSet-Cookie:a=b", "/:80@evil.example"]) test(`no open redirect via ${p}`, async () => {
  const { r } = await mid("https://dssite-public.pages.dev" + p); const l = r.headers.get("location"); assert.equal(new URL(l).origin, LIVE); assert.equal(new URL(l).username, ""); assert.equal(r.headers.get("set-cookie"), null); });
for (const m of ["POST", "PUT", "DELETE", "OPTIONS"]) test(`old host redirects ${m} without running the API`, async () => { const { r, passed } = await mid("https://dssite-public.pages.dev/api/proofread", { method: m }); assert.equal(passed, 0); assert.equal(r.status, 308); });
for (const h of ["x-forwarded-host", "x-host", "x-original-url", "x-rewrite-url", "forwarded"]) test(`${h} cannot change the redirect target`, async () => { const { r } = await mid("https://dssite-public.pages.dev/", { headers: { [h]: "evil.example" } }); assert.equal(r.headers.get("location"), LIVE + "/"); });
test("lookalike hosts are not treated as ours to redirect to", async () => assert.equal((await mid("https://xdssite-public.pages.dev/")).passed, 1));

// --- proofreader
const KEY = "SECRET-KEY-VALUE", TOKEN = "tok.en.value";
let login, calls, modelReply;
const reset = () => { login = () => new Response('{"data":{"__typename":"Query"}}'); calls = []; modelReply = '{"suggestions":[]}'; logs.length = 0; };
globalThis.fetch = async (u, init) => { calls.push({ u: String(u), init }); if (/tinajs/.test(u)) return login(); return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: modelReply }] } }] })); };
const ITEMS = [{ id: 0, key: "lead", text: "He has a carrer." }];
const BASE = { origin: LIVE, "x-proofread": "1", authorization: "Bearer " + TOKEN, "content-type": "application/json" };
const env = () => ({ NEXT_PUBLIC_TINA_CLIENT_ID: "cid", GEMINI_API_KEY: KEY });
const post = (h = {}, body = JSON.stringify({ items: ITEMS }), e = env(), url = LIVE + "/api/proofread") => { const headers = { ...BASE, ...h }; for (const k in headers) if (headers[k] === null) delete headers[k]; return mod.onRequestPost({ request: new Request(url, { method: "POST", headers, body }), env: e }); };
const model = () => calls.filter((c) => !/tinajs/.test(c.u)).length;
const refused = (name, run) => test(`refused, no AI call: ${name}`, async () => { reset(); const r = await run(); assert.equal(r.status, 403); assert.equal(model(), 0); assert.deepEqual(await r.json(), { error: "forbidden" }); });

test("only POST is exported, so no other method runs code", () => assert.deepEqual(Object.keys(mod).filter((k) => k.startsWith("onRequest")), ["onRequestPost"]));
test("a valid editor gets an answer", async () => { reset(); const r = await post(); assert.equal(r.status, 200); assert.equal((await r.json()).checked, true); });
for (const o of [null, "null", "", "https://evil.example", "http://profsharma.com", "https://profsharma.com.evil.example", "https://evilprofsharma.com", "https://profsharma.com:8443", "https://profsharma.com/", "https://PROFSHARMA.com", "https://www.profsharma.com", "https://user@profsharma.com", "https://profsharma.com, https://evil.example"]) refused(`origin ${JSON.stringify(o)}`, () => post({ origin: o }));
for (const v of [null, "", "0", "true", "11", "1,1"]) refused(`x-proofread ${JSON.stringify(v)}`, () => post({ "x-proofread": v }));
for (const a of [null, "", "Bearer", "Bearer ", "bearer tok", "BEARER tok", "Basic dXNlcjpwYXNz", "Bearer a b", "Bearer  a", "Token a", "Bearer a,b", "Bearer a;b", 'Bearer "a"', "Bearer a/b", "Bearer <x>", "Bearer " + "a".repeat(8186)]) refused(`authorization ${JSON.stringify(a)?.slice(0, 30)}`, () => post({ authorization: a }));
test("malformed logins are refused without even asking TinaCloud", async () => { reset(); await post({ authorization: "Bearer a b" }); assert.equal(calls.length, 0); });
for (const s of [301, 302, 307, 400, 401, 403, 404, 429, 500, 502, 503]) refused(`TinaCloud answers ${s}`, () => { login = () => new Response(null, { status: s, headers: s < 400 ? { location: "https://evil.example" } : {} }); return post(); });
refused("TinaCloud unreachable", () => { login = () => { throw new TypeError("down"); }; return post(); });
refused("TinaCloud times out", () => { login = () => { throw new DOMException("t", "TimeoutError"); }; return post(); });
refused("TinaCloud answers 200 with errors only", () => { login = () => new Response('{"errors":[{"message":"unauthorized"}]}'); return post(); });
refused("TinaCloud answers 200 with data null", () => { login = () => new Response('{"data":null,"errors":[{"message":"no"}]}'); return post(); });
refused("TinaCloud answers 200 with a web page", () => { login = () => new Response("<html>Sign in</html>"); return post(); });
refused("TinaCloud answers 204 empty", () => { login = () => new Response(null, { status: 204 }); return post(); });
refused("project id missing from settings", () => post({}, undefined, { GEMINI_API_KEY: KEY }));
refused("dotted live host with mismatched origin", () => post({}, undefined, env(), "https://profsharma.com./api/proofread"));
test("no login result is cached between callers", async () => { reset(); await post(); login = () => new Response(null, { status: 401 }); assert.equal((await post()).status, 403); });
test("login is checked before the body is read", async () => { reset(); login = () => new Response(null, { status: 401 }); const r = await post({}, "x".repeat(200000)); assert.equal(r.status, 403); });
test("the editor's token goes only to this project on TinaCloud, and redirects are not followed", async () => { reset(); await post(); const t = calls.filter((c) => JSON.stringify(c).includes(TOKEN)); assert.equal(t.length, 1); assert.match(t[0].u, /^https:\/\/content\.tinajs\.io\/[\d.]+\/content\/cid\/github\/production$/); assert.equal(t[0].init.redirect, "manual"); });
test("project id is escaped in the address", async () => { reset(); await post({}, undefined, { ...env(), NEXT_PUBLIC_TINA_CLIENT_ID: "../../evil?x=" }); assert.match(calls[0].u, /content\/\.\.%2F\.\.%2Fevil%3Fx%3D\/github/); });
test("the Gemini key is sent only to Google, in a header", async () => { reset(); await post(); const k = calls.filter((c) => JSON.stringify(c).includes(KEY)); assert.ok(k.length); for (const c of k) { assert.equal(new URL(c.u).host, "generativelanguage.googleapis.com"); assert.ok(!c.u.includes(KEY)); } });
test("neither key nor token is ever in a reply or a log", async () => { for (const reply of ['{"suggestions":[]}', "boom", `{"suggestions":[{"id":0,"original":"carrer","replacement":"${KEY}"}]}`]) { reset(); modelReply = reply; const t = await (await post()).text(); for (const s of [KEY, TOKEN]) { assert.ok(!t.includes(s)); assert.ok(!logs.join().includes(s)); } } });
test("a provider error naming the key does not put it in the logs", async () => { reset(); const f = globalThis.fetch; globalThis.fetch = async (u, i) => /tinajs/.test(u) ? login() : new Response(JSON.stringify({ error: { status: "DENIED", message: `Consumer 'api_key:${KEY}' has been suspended` } }), { status: 403 }); try { await post(); } finally { globalThis.fetch = f; } assert.ok(!logs.join().includes(KEY), logs.join()); });
test("the edited text never reaches the logs when a reply is not JSON", async () => { reset(); modelReply = '{"He has a carrer." oops}'; await post(); assert.ok(!logs.join().includes("carrer"), logs.join()); });
test("replies are private and never cached", async () => { reset(); const r = await post(); assert.equal(r.headers.get("cache-control"), "no-store"); assert.equal(r.headers.get("access-control-allow-origin"), null); assert.match(r.headers.get("content-type"), /json/); });
