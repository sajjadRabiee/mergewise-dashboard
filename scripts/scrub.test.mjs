// @vitest-environment node
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { hits } from "./scrub.mjs";

// Planted strings are built from pieces, so this file itself never contains them.
test("catches a forbidden name, in any case, inside a URL", () => {
  expect(hits("clone https://git." + "digi" + "kala.com/a/b")).not.toEqual([]);
  expect(hits("NE" + "XUS rules")).not.toEqual([]);
});

test("catches a home path", () => {
  expect(hits("see /" + "Users/someone/x")).not.toEqual([]);
});

test("catches a ticket key by its prefix, case-sensitively", () => {
  expect(hits("ticket " + "PP" + "-12")).not.toEqual([]);
  expect(hits("ticket " + "pp" + "-12")).toEqual([]);
});

test("ignores ordinary text", () => {
  expect(hits("format HH:MM:SS and the core module, acme/api!12, alice and bob")).toEqual([]);
  expect(hits("hash b1" + "029afd3 stays one token")).toEqual([]);
});

test("the script keeps no plaintext or reversible encoding of the names", () => {
  const src = readFileSync(new URL("./scrub.mjs", import.meta.url), "utf8") + readFileSync(new URL("./scrub-check.sh", import.meta.url), "utf8");
  expect(src).not.toMatch(/base64/);
  expect(hits(src)).toEqual([]);
});
