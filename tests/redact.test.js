const test = require("node:test");
const assert = require("node:assert/strict");
const { findIdentifiers, applyRedactions } = require("../redact.js");

test("flags email, phone and website", () => {
  const text = "Write to aisha@example.org or call +92 300 1234567, see https://example.org/page";
  const kinds = findIdentifiers(text).map((f) => f.kind);
  assert.ok(kinds.includes("email"));
  assert.ok(kinds.includes("phone"));
  assert.ok(kinds.includes("url"));
});

test("stored real names are suggested as their pseudonym", () => {
  const text = "Sana Malik said the office was closed.";
  const found = findIdentifiers(text, [{ realName: "Sana Malik", label: "Actor-KQRT" }]);
  const stored = found.find((f) => f.kind === "stored name");
  assert.ok(stored);
  assert.equal(stored.suggestion, "Actor-KQRT");
});

test("organization names are flagged", () => {
  const found = findIdentifiers("We met staff at the Rights Collective today.");
  assert.ok(found.some((f) => f.kind === "organization"));
});

test("applyRedactions replaces only accepted findings", () => {
  const text = "Sana Malik emailed aisha@example.org";
  const found = findIdentifiers(text, [{ realName: "Sana Malik", label: "Actor-KQRT" }]);
  const emailOnly = found.filter((f) => f.kind === "email");
  assert.equal(applyRedactions(text, emailOnly), "Sana Malik emailed [email]");
  assert.equal(applyRedactions(text, found), "Actor-KQRT emailed [email]");
});

test("no findings in plain text", () => {
  assert.equal(findIdentifiers("the market was busy").length, 0);
});
