const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

const source = fs.readFileSync(path.join(__dirname, "../lib/readApiJson.ts"), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const sandbox = { exports: {}, Error };
vm.runInNewContext(js, sandbox);
const { readApiJson } = sandbox.exports;

test("reads JSON responses", async () => {
  const result = await readApiJson({ status: 200, text: async () => '{"message":"Sent"}' });
  assert.equal(result.message, "Sent");
});

test("handles HTML and rate limits without exposing response bodies", async () => {
  await assert.rejects(readApiJson({ status: 502, text: async () => "<!DOCTYPE html>" }), /unexpected response/);
  await assert.rejects(readApiJson({ status: 429, text: async () => "Too Many Requests" }), /Too many requests/);
});
