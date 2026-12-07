// The step that copies production into edits must wait for a save that is still publishing.
// Runs the workflow's own script against throwaway git repositories, with a stand-in for gh.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { execFileSync, spawnSync } from "node:child_process";
const yml = fs.readFileSync(new URL("../.github/workflows/production.yml", import.meta.url), "utf8");
const step = yml.split("- name: Bring production into edits")[1].split("run: |\n")[1].split("\n\n")[0].replace(/^ {10}/gm, "");
const G = (cwd, ...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...a], { cwd, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
function run({ editsAhead, runs }) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sync-")); const origin = path.join(tmp, "origin.git"); const work = path.join(tmp, "work"); const bin = path.join(tmp, "bin");
  fs.mkdirSync(work); G(work, "init", "-q", "-b", "production"); fs.writeFileSync(path.join(work, "a"), "1"); G(work, "add", "a"); G(work, "commit", "-qm", "base");
  G(work, "branch", "edits"); fs.writeFileSync(path.join(work, "code"), "new"); G(work, "add", "code"); G(work, "commit", "-qm", "code change");
  G(work, "checkout", "-q", "edits"); if (editsAhead) { fs.writeFileSync(path.join(work, "save"), "x"); G(work, "add", "save"); G(work, "commit", "-qm", "save"); }
  G(tmp, "clone", "-q", "--bare", work, origin); G(work, "remote", "add", "origin", origin); G(work, "fetch", "-q", "origin");
  // Stand-in for gh: "run list" prints the runs this case describes; "workflow run" is recorded.
  fs.mkdirSync(bin); fs.writeFileSync(path.join(bin, "gh"), `#!/bin/sh\ncase "$*" in *"run list"*) echo '${runs}' ;; *"workflow run"*) echo dispatched >> "${tmp}/dispatched" ;; esac\n`, { mode: 0o755 });
  const r = spawnSync("bash", ["-e", "-c", `gh() { if [ "$1 $2" = "run list" ]; then echo '${runs}' | jq -r "$(echo "$@" | sed -E "s/.*--jq //; s/^'//; s/'$//")" 2>/dev/null || ${bin}/gh "$@"; else ${bin}/gh "$@"; fi; }; ${step}`], { cwd: work, env: { PATH: `${bin}:${process.env.PATH}`, HOME: tmp, GITHUB_REPOSITORY: "o/r" }, encoding: "utf8" });
  const merged = G(origin, "log", "--format=%s", "edits").split("\n").includes("code change");
  const dispatched = fs.existsSync(path.join(tmp, "dispatched")); fs.rmSync(tmp, { recursive: true, force: true });
  return { status: r.status, merged, dispatched, out: r.stdout + r.stderr };
}
const RUNS = (status, conclusion) => JSON.stringify([{ status, conclusion }]);
test("a save still being checked is left to publish first", () => { const r = run({ editsAhead: true, runs: RUNS("in_progress", "") }); assert.deepEqual([r.status, r.merged, r.dispatched], [0, false, false], r.out); });
test("a save that passed and is publishing is left alone too", () => { const r = run({ editsAhead: true, runs: RUNS("completed", "success") }); assert.deepEqual([r.status, r.merged], [0, false], r.out); });
test("a save that failed its checks does not block the code from reaching edits", () => { const r = run({ editsAhead: true, runs: RUNS("completed", "failure") }); assert.deepEqual([r.status, r.merged, r.dispatched], [0, true, true], r.out); });
test("with nothing waiting, production is brought into edits as before", () => { const r = run({ editsAhead: false, runs: "[]" }); assert.deepEqual([r.status, r.merged, r.dispatched], [0, true, false], r.out); });
