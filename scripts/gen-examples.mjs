// Extracts each operation's success-response example from openapi.yaml into src/test/examples.json,
// so test fixtures are exactly the contract's examples.
import { readFileSync, writeFileSync } from "node:fs";
import { parse } from "yaml";

const src = process.env.MERGEWISE_OPENAPI ?? "../mergewise/api/openapi.yaml";
const doc = parse(readFileSync(src, "utf8"));
const out = {};
for (const [path, item] of Object.entries(doc.paths)) {
  for (const [method, op] of Object.entries(item)) {
    if (!op || typeof op !== "object" || !op.operationId) continue;
    const code = Object.keys(op.responses).filter((c) => c.startsWith("2")).sort()[0];
    const content = op.responses[code]?.content;
    if (!content) continue;
    const example = Object.values(content)[0]?.example;
    if (example !== undefined) out[op.operationId] = example;
  }
}
writeFileSync("src/test/examples.json", JSON.stringify(out, null, 2) + "\n");
console.log(`examples: ${Object.keys(out).length} operations from ${src}`);
