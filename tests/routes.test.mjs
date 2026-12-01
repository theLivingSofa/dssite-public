// Which addresses run the redirect code. Run: node --test "tests/*.test.mjs"
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
const { include, exclude } = JSON.parse(fs.readFileSync(new URL("../public/_routes.json", import.meta.url)));
const match = (rule, path) => (rule.endsWith("*") ? path.startsWith(rule.slice(0, -1)) : path === rule);
const runs = (path) => include.some((r) => match(r, path)) && !exclude.some((r) => match(r, path));
for (const p of ["/", "/index.html", "/404", "/404.html", "/nonexistent", "/_not-found/index.txt", "/edit/", "/edit/index.txt", "/admin/", "/admin/index.html", "/api/proofread", "/assets", "/_next/static/chunks/a.js"]) test(`runs for ${p}`, () => assert.ok(runs(p)));
for (const p of ["/assets/img/gallery/a.jpg", "/assets/generated/a.webp", "/assets/fonts/a.woff2", "/css/main.css", "/js/main.js", "/admin/assets/index.js"]) test(`plain file, not counted: ${p}`, () => assert.ok(!runs(p)));
test("no page or text can be reached through the uncounted folders", () => { for (const d of ["assets", "css", "js"]) for (const f of fs.readdirSync(new URL(`../public/${d}`, import.meta.url), { recursive: true })) assert.ok(!/\.(html?|txt|json|svg|xml|md)$/i.test(f), f); });
