const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const program = ["rules.js", "capture.js"].map(file =>
  fs.readFileSync(path.join(__dirname, "../extension", file), "utf8")).join("\n");

function browser(title) {
  const pending = new Map();
  const rows = {};
  async function visit(page, hasForm, hasPanel = false, formId = "example") {
    await vm.runInNewContext(program, {
      crypto, console, location: {pathname: "/forms/d/e/" + formId + "/" + page},
      document: {title, querySelector: selector => selector === ".vHW8K" ? hasPanel : hasForm},
      sessionStorage: {getItem: k => pending.get(k), setItem: (k,v) => pending.set(k,v), removeItem: k => pending.delete(k)},
      chrome: {runtime:{sendMessage: async ({event}) => {if (!event) return null;rows[event.id] = require("../extension/events.js").incorporate(null,event); return {result:"saved"};}}}
    });
  }
  return {rows, visit};
}

test("success captures the explicit employer, position and date once", async () => {
  const {rows, visit} = browser("Hiring: Data Engineer at Acme");
  await visit("viewform", true);
  await visit("formResponse", false, true);
  await visit("formResponse", false, true);
  assert.equal(Object.keys(rows).length, 1);
  const [row] = Object.values(rows);
  assert.equal(row.role, "Data Engineer");
  assert.equal(row.company, "Acme");
  assert.ok(Date.parse(row.applied));
});

test("referral preserves its date and leaves applied date empty", async () => {
  const {rows, visit} = browser("Employee referral");
  await visit("viewform", true);
  await visit("formResponse", false, true);
  const [row] = Object.values(rows);
  assert.equal(row.stage, "Referral requested");
  assert.ok(Date.parse(row.recorded));
  assert.equal(row.applied, "");
});

test("abandoned, validation, unrelated confirmation and error pages are ignored", async () => {
  const {rows, visit} = browser("Job application");
  await visit("viewform", true);
  await visit("formResponse", true, true);
  await visit("formResponse", false, true, "another-form");
  await visit("formResponse", false);
  assert.equal(Object.keys(rows).length, 0);
});

test("ordinary survey does not create an application", async () => {
  const {rows, visit} = browser("Weekly lunch survey");
  await visit("viewform", true);
  await visit("formResponse", false, true);
  assert.equal(Object.keys(rows).length, 0);
});
