import test from "node:test";
import assert from "node:assert/strict";
import { call, login } from "../helpers/service.mjs";

test("image framing saves and renders safely while old images retain their original data", async () => {
  const base = process.env.TEST_BASE_URL;
  assert.equal(new URL(base).hostname, "127.0.0.1");
  const cookie = await login();
  const created = await call(
    "/api/pages",
    "POST",
    { title: "Image framing " + crypto.randomUUID() },
    cookie,
  );
  assert.equal(created.status, 201);
  let page = await created.json();
  const props = {
    id: "framed-image",
    photoId: "",
    alt: "A framed memory",
    fit: "cover",
    width: "full",
  };
  const content = (properties) => ({
    root: { props: {} },
    content: [{ type: "Image", props: properties }],
  });
  const save = (properties) =>
    call(
      "/api/pages/" + page.id,
      "PATCH",
      {
        version: page.version,
        visibility: "public",
        content: content(properties),
      },
      cookie,
    );
  let response = await save(props);
  assert.equal(response.status, 200, await response.clone().text());
  page = await response.json();
  assert.deepEqual(page.content, content(props));
  const framed = {
    ...props,
    focalPoint: { x: 50, y: 25, mobile: { x: 50, y: 60 } },
    imageMaxHeight: 1000,
  };
  response = await save(framed);
  assert.equal(response.status, 200, await response.clone().text());
  page = await response.json();
  assert.deepEqual(page.content, content(framed));
  const html = await (await fetch(base + "/p/" + page.id)).text();
  assert.ok(html.includes("--image-position:50% 25%"));
  assert.ok(html.includes("--image-mobile-position:50% 60%"));
  assert.ok(html.includes("--image-max-height:1000px"));
  for (const imageMaxHeight of [null, "1000", 119, 2001, 800.5]) {
    assert.equal((await save({ ...props, imageMaxHeight })).status, 400);
  }
  for (const focalPoint of [
    { x: -1, y: 50 },
    { x: 50, y: 101 },
    { x: "50", y: 50 },
    { x: 50, y: 50, mobile: { x: 50, y: 200 } },
    { x: 50, y: 50, injected: "background:red" },
  ]) {
    assert.equal((await save({ ...props, focalPoint })).status, 400);
  }
  response = await save(props);
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).content, content(props));
});
