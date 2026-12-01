// Which addresses use the free daily Functions allowance. Run: node --test "tests/*.test.mjs"
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
test("only the proofreader runs a Function, so visitors use none of the allowance", () => {
  const routes = JSON.parse(fs.readFileSync(new URL("../public/_routes.json", import.meta.url)));
  assert.deepEqual(routes, { version: 1, include: ["/api/*"], exclude: [] });
});
test("the daily check watches the redirect that replaced the code", () => {
  const check = fs.readFileSync(new URL("../scripts/check-live.mjs", import.meta.url), "utf8");
  for (const host of ["https://dssite-public.pages.dev/", "https://dssite-public.pages.dev./", "https://old.dssite-public.pages.dev/"]) assert.ok(check.includes(`"${host}"`), host);
});
