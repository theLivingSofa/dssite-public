// Which text goes to the proofreader. Run: node --test "tests/*.test.mjs"
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { batches, collectChanges, validItems } from "../lib/proofread-rules.mjs";
const load = (n) => JSON.parse(fs.readFileSync(new URL(`../content/site/${n}.json`, import.meta.url)));
test("deleting or moving a photo sends nothing", () => { const a = load("gallery"), b = structuredClone(a), c = structuredClone(a); b.items.splice(0, 1); c.items.reverse(); assert.deepEqual(collectChanges(a, b), []); assert.deepEqual(collectChanges(a, c), []); });
test("new text is still sent after a deletion, from the right place", () => { const a = load("gallery"), b = structuredClone(a); b.items.splice(0, 1); b.items[2].caption = "A brand new captoin."; const r = collectChanges(a, b); assert.equal(r.length, 1); assert.deepEqual(r[0].path, ["items", 2, "caption"]); });
test("with nothing saved before, everything is sent", () => assert.equal(collectChanges(undefined, { heading: "Hello", list: [{ text: "World" }] }).length, 2));
test("a big save is split into requests the server accepts, with nothing lost", () => { const items = Array.from({ length: 83 }, (_, id) => ({ id, key: "text", path: [id], text: "x".repeat(1 + (id * 37) % 1000) })); const out = batches(items); assert.ok(out.length > 3); out.forEach((b) => assert.ok(validItems(b))); assert.deepEqual(out.flat(), items); assert.deepEqual(batches([]), []); });
