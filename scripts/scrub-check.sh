#!/bin/sh
# Fails when a tracked or new (not ignored) text file contains private material. See scripts/scrub.mjs.
set -eu
cd "$(dirname "$0")/.."
exec node --input-type=module -e '
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { hits } from "./scripts/scrub.mjs";
const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"]).toString().split("\0").filter(Boolean);
const found = [];
for (const f of files) {
  let data;
  try { data = readFileSync(f); } catch { continue; }
  if (data.includes(0)) continue; // binary
  data.toString("utf8").split(/\r?\n/).forEach((line, i) => { if (hits(line).length) found.push(`${f}:${i + 1}`); });
}
if (found.length) { console.error("scrub-check: private material found in:\n" + found.join("\n")); process.exit(1); }
console.log(`scrub-check: clean (${files.length} files)`);
'
