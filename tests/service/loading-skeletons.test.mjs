import test from "node:test";
import assert from "node:assert/strict";
import { call, login } from "../helpers/service.mjs";

test("streamed skeletons resolve to page content while access and redirects stay protected", async () => {
  const base = process.env.TEST_BASE_URL;
  assert.equal(new URL(base).hostname, "127.0.0.1");
  const cookie = await login();
  const created = await call(
    "/api/pages",
    "POST",
    { title: "Loading privacy " + crypto.randomUUID() },
    cookie,
  );
  assert.equal(created.status, 201);
  let page = await created.json();
  const privateResponse = await fetch(base + "/garden/" + page.slug);
  assert.equal(privateResponse.status, 404);
  assert.ok(!(await privateResponse.text()).includes(page.title));
  const adminResponse = await fetch(base + "/admin/pages", {
    redirect: "manual",
  });
  assert.equal(adminResponse.status, 307);
  assert.equal(adminResponse.headers.get("location"), "/login");
  const signedInLogin = await fetch(base + "/login", {
    headers: { Cookie: cookie },
    redirect: "manual",
  });
  assert.equal(signedInLogin.status, 307);

  const marker = "Ready memory " + crypto.randomUUID();
  const updated = await call(
    "/api/pages/" + page.id,
    "PATCH",
    {
      version: page.version,
      visibility: "public",
      content: {
        root: { props: {} },
        content: [
          {
            type: "Text",
            props: { id: "loading-copy", text: marker, style: "p" },
          },
        ],
      },
    },
    cookie,
  );
  assert.equal(updated.status, 200, await updated.clone().text());
  page = await updated.json();
  const publicResponse = await fetch(base + "/garden/" + page.slug);
  assert.equal(publicResponse.status, 200);
  const html = await publicResponse.text();
  assert.ok(html.includes('aria-label="Loading page…"'));
  assert.ok(html.includes('aria-busy="true"'));
  assert.ok(html.includes(marker));
  assert.ok(html.includes('class="public-header"'));
  const list = await fetch(
    base + "/admin/pages?q=" + encodeURIComponent(page.title),
    {
      headers: { Cookie: cookie },
    },
  );
  assert.equal(list.status, 200);
  const adminHtml = await list.text();
  assert.ok(adminHtml.includes('aria-label="Loading list…"'));
  assert.ok(adminHtml.includes('aria-label="Administration"'));
  assert.ok(adminHtml.includes(page.title));
  assert.equal(
    (await fetch(base + "/category/missing-" + crypto.randomUUID())).status,
    404,
  );
});
