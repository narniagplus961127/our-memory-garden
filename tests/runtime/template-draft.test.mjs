import "../helpers/source-modules.mjs";
import { registerHooks } from "node:module";
import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";

registerHooks({
  load(url, context, next) {
    if (url.endsWith("/src/components/page-editor.tsx"))
      return {
        format: "module",
        shortCircuit: true,
        source: `import {createElement as h} from 'react'; export function GardenEditor({workspace}){globalThis.templateFixture=workspace;return h('div',null,workspace.status,workspace.feedback);}`,
      };
    return next(url, context);
  },
});
const { TemplateEditor } =
  await import("../../src/components/template-editor.tsx");
const content = { root: { props: {} }, content: [] };
test("template recovery survives reload, waits for conflicting saved content, and clears on sign-out", async () => {
  const dom = new Window({
    url: "https://garden.test/admin/templates/fixture",
  });
  const previous = new Map(
    [
      "window",
      "document",
      "localStorage",
      "sessionStorage",
      "CustomEvent",
      "IS_REACT_ACT_ENVIRONMENT",
      "fetch",
    ].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]),
  );
  for (const [key, value] of Object.entries({
    window: dom,
    document: dom.document,
    localStorage: dom.localStorage,
    sessionStorage: dom.sessionStorage,
    CustomEvent: dom.CustomEvent,
    IS_REACT_ACT_ENVIRONMENT: true,
  }))
    Object.defineProperty(globalThis, key, {
      value,
      configurable: true,
      writable: true,
    });
  const timers = [];
  dom.setTimeout = (fn) => {
    timers.push(fn);
    return timers.length;
  };
  dom.clearTimeout = () => {};
  const key = "garden-recovery:account:template:fixture:session-id";
  dom.sessionStorage.setItem(
    "garden-recovery:account:template:fixture:session",
    "session-id",
  );
  dom.localStorage.setItem(
    key,
    JSON.stringify({
      schemaVersion: "template-1",
      accountId: "account",
      templateId: "fixture",
      version: 1,
      base: { name: "Original", content },
      draft: { name: "Recovered", content },
    }),
  );
  let requests = 0;
  globalThis.fetch = async () => {
    requests++;
    return Response.json({
      id: "fixture",
      version: 3,
      name: "Recovered",
      content,
    });
  };
  let root = createRoot(dom.document.body);
  try {
    await act(async () =>
      root.render(
        h(TemplateEditor, {
          accountId: "account",
          template: {
            id: "fixture",
            version: 2,
            name: "Changed elsewhere",
            content,
          },
        }),
      ),
    );
    assert.equal(globalThis.templateFixture.title, "Recovered");
    assert.ok(
      dom.document.body.textContent.includes("Choose which content to keep"),
    );
    assert.equal(
      timers.length,
      0,
      "a conflicting recovery cannot silently overwrite remote work",
    );
    assert.equal(
      JSON.parse(dom.localStorage.getItem(key)).version,
      1,
      "reload must keep the unresolved base revision",
    );
    await act(async () => root.unmount());
    root = createRoot(dom.document.body);
    await act(async () =>
      root.render(
        h(TemplateEditor, {
          accountId: "account",
          template: {
            id: "fixture",
            version: 2,
            name: "Changed elsewhere",
            content,
          },
        }),
      ),
    );
    assert.ok(
      dom.document.body.textContent.includes("Choose which content to keep"),
    );
    await act(async () =>
      [...dom.document.querySelectorAll("button")]
        .find((b) => b.textContent === "Keep recovered draft")
        .click(),
    );
    await act(async () => {
      await timers.at(-1)();
      await new Promise((resolve) => setImmediate(resolve));
    });
    assert.equal(requests, 1);
    assert.equal(dom.localStorage.getItem(key), null);
    await act(async () =>
      globalThis.templateFixture.onMetadata({
        title: "Another unsaved change",
      }),
    );
    assert.ok(dom.localStorage.getItem(key));
    await act(async () =>
      dom.dispatchEvent(
        new dom.CustomEvent("garden-signout", { detail: "account" }),
      ),
    );
    assert.equal(dom.localStorage.getItem(key), null);
    assert.equal(globalThis.templateFixture.status, "Signed out");
  } finally {
    await act(async () => root.unmount());
    await dom.happyDOM.abort();
    for (const [key, value] of previous)
      if (value) Object.defineProperty(globalThis, key, value);
      else delete globalThis[key];
    delete globalThis.templateFixture;
  }
});
