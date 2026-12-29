const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const path = require("node:path");

function setup() {
  const storage = new Map();
  const popups = [];
  class FakeNotification {
    static permission = "granted";
    constructor(title, options) { popups.push({ title, ...options }); }
  }
  const sandbox = {
    exports: {}, require, Set, Event, Notification: FakeNotification,
    window: { Notification: FakeNotification, isSecureContext: true, dispatchEvent() {} },
    navigator: {},
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
  };
  const source = fs.readFileSync(path.join(__dirname, "../lib/notifications.ts"), "utf8");
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  vm.runInNewContext(js, sandbox);
  return { api: sandbox.exports, popups, Notification: FakeNotification };
}

test("matches case-insensitive keywords and respects account preferences", async () => {
  const { api, popups, Notification } = setup();
  assert.equal(await api.notifyTweet("one", "1", "Cricket news"), false);
  assert.equal(popups.length, 0);
  api.setNotificationsEnabled("one", true);
  await api.notifyTweet("two", "1", "Cricket news");
  await api.notifyTweet("one", "2", "Other news");
  assert.equal(await api.notifyTweet("one", "3", "SCIENCE news with full content"), true);
  assert.equal(await api.notifyTweet("one", "3", "SCIENCE news with full content"), false);
  assert.equal(popups.length, 0);
  api.setNotificationsEnabled("one", false);
  await api.notifyTweet("one", "4", "Cricket news");
  api.setNotificationsEnabled("one", true);
  Notification.permission = "denied";
  assert.equal(await api.notifyTweet("one", "5", "Science news"), true);
  assert.equal(popups.length, 0);
});
