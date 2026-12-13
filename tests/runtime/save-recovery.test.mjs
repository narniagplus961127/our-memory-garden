import "../helpers/source-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";
const { saveRequest, SaveDeadlineError } =
  await import("../../src/lib/save-request.ts");
const { parseTemplateRecovery, templateRecoveryPrefix } =
  await import("../../src/lib/template-recovery.ts");

test("save deadlines release pending work even when a transport or JSON body stalls; writes are never replayed", async () => {
  const before = globalThis.fetch;
  let calls = 0,
    aborted = false;
  try {
    globalThis.fetch = async (_, options) => {
      calls++;
      options.signal.addEventListener("abort", () => {
        aborted = true;
      });
      return new Promise(() => {});
    };
    await assert.rejects(
      saveRequest("/fixture", { method: "PATCH" }, 10),
      SaveDeadlineError,
    );
    assert.equal(calls, 1);
    assert.equal(aborted, true);
    globalThis.fetch = async () => ({ json: () => new Promise(() => {}) });
    await assert.rejects(saveRequest("/fixture", {}, 10), SaveDeadlineError);
    globalThis.fetch = async () => Response.json({ version: 2 });
    assert.equal((await saveRequest("/fixture")).result.version, 2);
  } finally {
    globalThis.fetch = before;
  }
});

test("template device recovery is bounded, validated and isolated by account and template", () => {
  const content = { root: { props: {} }, content: [] };
  const record = {
    schemaVersion: "template-1",
    accountId: "one",
    templateId: "template",
    version: 1,
    base: { name: "Saved", content },
    draft: { name: "Unsaved", content },
  };
  assert.equal(
    parseTemplateRecovery(JSON.stringify(record), "one", "template").draft.name,
    "Unsaved",
  );
  assert.equal(
    parseTemplateRecovery(JSON.stringify(record), "two", "template"),
    null,
  );
  assert.equal(
    parseTemplateRecovery(JSON.stringify(record), "one", "other"),
    null,
  );
  assert.equal(
    parseTemplateRecovery(
      JSON.stringify({ ...record, version: 0 }),
      "one",
      "template",
    ),
    null,
  );
  assert.equal(
    parseTemplateRecovery("x".repeat(1000001), "one", "template"),
    null,
  );
  assert.ok(
    templateRecoveryPrefix("one", "template").startsWith(
      "garden-recovery:one:",
    ),
  );
});
