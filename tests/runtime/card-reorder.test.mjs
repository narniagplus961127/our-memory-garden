import "../helpers/source-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { act, createElement as h, useState } from "react";
import { createRoot } from "react-dom/client";
const { useListReorder } =
  await import("../../src/components/use-list-reorder.ts");

async function fixture(t, initial, tree = false, legacy = false) {
  const window = new Window({ url: "https://garden.test/" });
  const bindings = {
    window,
    document: window.document,
    Element: window.Element,
    IS_REACT_ACT_ENVIRONMENT: true,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
  };
  const previous = new Map(
    Object.keys(bindings).map((key) => [
      key,
      Object.getOwnPropertyDescriptor(globalThis, key),
    ]),
  );
  for (const [key, value] of Object.entries(bindings))
    Object.defineProperty(globalThis, key, { value, configurable: true });
  const captures = new Set();
  window.HTMLElement.prototype.hasPointerCapture = (id) => captures.has(id);
  window.HTMLElement.prototype.setPointerCapture = (id) => captures.add(id);
  window.HTMLElement.prototype.releasePointerCapture = (id) =>
    captures.delete(id);
  const container = document.createElement("div");
  document.body.append(container);
  let sort,
    ordered,
    saves = [],
    edits = [],
    actions = 0,
    target;
  document.elementFromPoint = () => target;
  function Harness() {
    const [items, setItems] = useState(initial);
    ordered = items;
    sort = useListReorder(
      items,
      false,
      (next, movedId) => {
        saves.push({ next, movedId });
        setItems(next);
      },
      tree ? (item, parentId) => ({ ...item, parentId }) : undefined,
    );
    return h(
      "ul",
      null,
      items.map((item) =>
        h(
          "li",
          { key: item.id, ...sort.rowProps(item.id) },
          h(
            "div",
            {
              className: "admin-list-row",
              ...(legacy ? {} : sort.cardProps(item)),
            },
            legacy && h("button", { ...sort.handleProps(item) }, "Grip"),
            h(
              "a",
              {
                className: "admin-list-edit",
                href: "/edit/" + item.id,
                onClick: (e) => {
                  if (!e.defaultPrevented) edits.push(item.id);
                  e.preventDefault();
                },
              },
              h("span", null, item.label),
            ),
            h("button", { onClick: () => actions++ }, "Actions"),
          ),
        ),
      ),
    );
  }
  const root = createRoot(container);
  await act(() => root.render(h(Harness)));
  function layout() {
    const rect = (top, height) => ({
      left: 0,
      right: 400,
      top,
      bottom: top + height,
      width: 400,
      height,
      x: 0,
      y: top,
      toJSON() {},
    });
    container.querySelector("ul").getBoundingClientRect = () =>
      rect(0, initial.length * 100);
    for (const [i, li] of [...container.querySelectorAll("li")].entries()) {
      li.getBoundingClientRect = () => rect(i * 100, 80);
      li.querySelector("div").getBoundingClientRect = () => rect(i * 100, 80);
    }
  }
  layout();
  t.after(async () => {
    await act(() => root.unmount());
    await window.happyDOM.close();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  const card = (id) =>
    container.querySelector(`[data-reorder-id="${id}"] [data-reorder-handle]`);
  const pointer = (element, type, x = 20, y = 30) =>
    element.dispatchEvent(
      new window.PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        isPrimary: true,
        pointerId: 1,
        pointerType: "mouse",
        button: 0,
        clientX: x,
        clientY: y,
      }),
    );
  const click = (element) =>
    element.dispatchEvent(
      new window.MouseEvent("click", { bubbles: true, cancelable: true }),
    );
  const key = (element, value) =>
    element.dispatchEvent(
      new window.KeyboardEvent("keydown", {
        key: value,
        bubbles: true,
        cancelable: true,
      }),
    );
  const touch = (element, type, x = 20, y = 30) => {
    const event = new window.Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(event, "touches", {
      value:
        type === "touchend" || type === "touchcancel"
          ? []
          : [{ identifier: 5, clientX: x, clientY: y }],
    });
    element.dispatchEvent(event);
    return event;
  };
  return {
    card,
    pointer,
    click,
    key,
    touch,
    layout,
    get sort() {
      return sort;
    },
    get ordered() {
      return ordered;
    },
    saves,
    edits,
    get actions() {
      return actions;
    },
    captures,
    setTarget(id) {
      target = card(id).closest(".admin-list-row");
    },
    window,
  };
}
const rows = [
  { id: "a", label: "One", parentId: null },
  { id: "b", label: "Two", parentId: null },
  { id: "c", label: "Three", parentId: null },
];

test("card click/edit and action buttons remain independent from drag; dragging suppresses the trailing click", async (t) => {
  const f = await fixture(t, rows);
  const card = f.card("a"),
    link = card.querySelector("a"),
    button = card.querySelector("button");
  await act(() => {
    f.pointer(link, "pointerdown");
    f.pointer(link, "pointermove", 22, 32);
    f.pointer(link, "pointerup", 22, 32);
    f.click(link);
  });
  assert.deepEqual(f.edits, ["a"]);
  assert.equal(f.saves.length, 0);
  await act(() => {
    f.pointer(button, "pointerdown");
    f.pointer(button, "pointermove", 20, 260);
    f.pointer(button, "pointerup", 20, 260);
    f.click(button);
  });
  assert.equal(f.actions, 1);
  assert.equal(f.saves.length, 0);
  await act(() => {
    f.pointer(link, "pointerdown");
    f.pointer(link, "pointermove", 20, 260);
  });
  assert.ok(f.captures.has(1));
  assert.equal(f.sort.drag.id, "a");
  await act(() => {
    f.pointer(card, "pointerup", 20, 260);
    f.click(link);
  });
  assert.deepEqual(
    f.ordered.map((x) => x.id),
    ["b", "c", "a"],
  );
  assert.deepEqual(f.edits, ["a"]);
  assert.equal(f.saves.length, 1);
  assert.equal(f.captures.size, 0);
});

test("card keyboard sorting preserves link Enter and supports cancellation", async (t) => {
  const f = await fixture(t, rows);
  const card = f.card("b");
  await act(() => f.key(card.querySelector("a"), "Enter"));
  assert.equal(f.sort.drag, null);
  await act(() => f.key(card, " "));
  await act(() => f.key(card, "ArrowUp"));
  await act(() => f.key(card, "Escape"));
  assert.equal(f.saves.length, 0);
  await act(() => f.key(card, " "));
  await act(() => f.key(card, "ArrowUp"));
  await act(() => f.key(card, "Enter"));
  assert.deepEqual(
    f.ordered.map((x) => x.id),
    ["b", "a", "c"],
  );
});

test("touch scrolling before the hold does not reorder; intentional hold/move drops once and suppresses edit", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const f = await fixture(t, rows);
  let card = f.card("a");
  await act(() => f.touch(card, "touchstart"));
  let scroll;
  await act(() => {
    scroll = f.touch(card, "touchmove", 20, 70);
    t.mock.timers.tick(300);
  });
  assert.equal(scroll.defaultPrevented, false);
  assert.equal(f.sort.drag, null);
  assert.equal(f.saves.length, 0);
  await act(() => {
    f.touch(card, "touchstart");
    f.touch(card, "touchend");
    f.click(card.querySelector("a"));
  });
  assert.deepEqual(f.edits, ["a"]);
  await act(() => f.touch(card, "touchstart"));
  await act(() => t.mock.timers.tick(280));
  assert.equal(f.sort.drag.id, "a");
  let move;
  await act(() => {
    move = f.touch(card, "touchmove", 20, 260);
  });
  assert.equal(move.defaultPrevented, true);
  await act(() => {
    f.touch(card, "touchend");
    f.click(card.querySelector("a"));
  });
  assert.deepEqual(
    f.ordered.map((x) => x.id),
    ["b", "c", "a"],
  );
  assert.equal(f.saves.length, 1);
  assert.deepEqual(f.edits, ["a"]);
});

test("tree card dragging rejects descendants and permits reparenting", async (t) => {
  const f = await fixture(
    t,
    [rows[0], { ...rows[1], parentId: "a" }, rows[2]],
    true,
  );
  f.setTarget("b");
  await act(() => {
    f.pointer(f.card("a"), "pointerdown");
    f.pointer(f.card("a"), "pointermove", 20, 140);
  });
  assert.equal(f.sort.drag.valid, false);
  await act(() => f.pointer(f.card("a"), "pointerup", 20, 140));
  assert.equal(f.saves.length, 0);
  f.setTarget("a");
  await act(() => {
    f.pointer(f.card("c"), "pointerdown", 20, 240);
    f.pointer(f.card("c"), "pointermove", 20, 40);
  });
  await act(() => f.pointer(f.card("c"), "pointerup", 20, 40));
  assert.equal(f.ordered.find((x) => x.id === "c").parentId, "a");
  assert.equal(f.ordered.find((x) => x.id === "b").parentId, "a");
});

test("legacy photo-grid handles keep their existing immediate drag and keyboard behaviour", async (t) => {
  const f = await fixture(t, rows, false, true);
  const handle = f.card("b");
  await act(() => f.key(handle, " "));
  await act(() => f.key(handle, "ArrowUp"));
  await act(() => f.key(handle, "Enter"));
  assert.deepEqual(
    f.ordered.map((x) => x.id),
    ["b", "a", "c"],
  );
  f.layout();
  const last = f.card("c");
  await act(() => f.pointer(last, "pointerdown", 20, 240));
  assert.ok(f.captures.has(1), "legacy handles still capture immediately");
  await act(() => f.pointer(last, "pointermove", 20, 0));
  await act(() => f.pointer(last, "pointerup", 20, 0));
  assert.deepEqual(
    f.ordered.map((x) => x.id),
    ["c", "b", "a"],
  );
});
