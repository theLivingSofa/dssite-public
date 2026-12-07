// The shown date that follows the machine date. Run: node --test "tests/*.test.mjs"
import test from "node:test"; import assert from "node:assert/strict";
import { readableDate } from "../lib/content-rules.mjs";
test("a real date reads the way the page shows it", () => { assert.equal(readableDate("2026-12-07"), "7 December 2026"); assert.equal(readableDate("2024-02-29"), "29 February 2024"); assert.equal(readableDate("2026-01-01"), "1 January 2026"); });
test("a half-typed or impossible date gives nothing, so the shown text is left alone", () => { for (const v of ["", "2026-12", "2026-12-0", "2026-02-30", "07-12-2026", "soon", undefined, null, 20261207]) assert.equal(readableDate(v), undefined); });
