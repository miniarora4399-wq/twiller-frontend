const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

test("generated passwords contain only mixed-case letters", () => {
  const source = fs.readFileSync(path.join(__dirname, "../lib/passwordGenerator.ts"), "utf8");
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const sandbox = { exports: {}, crypto: require("node:crypto").webcrypto, Uint8Array };
  vm.runInNewContext(js, sandbox);
  const values = new Set();
  for (let i = 0; i < 200; i++) {
    const password = sandbox.exports.generateRecoveryPassword();
    assert.match(password, /^[A-Za-z]{20}$/);
    assert.match(password, /[A-Z]/);
    assert.match(password, /[a-z]/);
    values.add(password);
  }
  assert.equal(values.size, 200);
});
