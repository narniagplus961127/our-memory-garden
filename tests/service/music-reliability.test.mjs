import test from "node:test";
import assert from "node:assert/strict";

test("retrying a committed music save succeeds without another revision and stale changes still conflict", async () => {
  const base = process.env.TEST_BASE_URL;
  assert.equal(new URL(base).hostname, "127.0.0.1", "Local fixture only");
  const auth = await fetch(base + "/api/auth/sign-in/email", {
    method: "POST",
    headers: { Origin: base, "Content-Type": "application/json" },
    body: JSON.stringify({
      email: process.env.TEST_ADMIN_EMAIL,
      password: process.env.TEST_ADMIN_PASSWORD,
    }),
  });
  assert.equal(auth.status, 200);
  const cookie = auth.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  const headers = {
    Origin: base,
    "Content-Type": "application/json",
    Cookie: cookie,
  };
  const current = await (
    await fetch(base + "/api/admin/music", { headers })
  ).json();
  const body = {
    action: "save",
    title: "Retry fixture " + crypto.randomUUID(),
    enabled: current.enabled,
    volume: 0.35,
    version: current.version,
  };
  const save = (body) =>
    fetch(base + "/api/admin/music", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
  const response = await save(body);
  assert.equal(response.status, 200);
  const saved = await response.json();
  const repeated = await save(body);
  assert.equal(
    repeated.status,
    200,
    "Retry after a lost success response must not become a conflict",
  );
  assert.equal((await repeated.json()).version, saved.version);
  const changed = await save({ ...body, title: body.title + " stale change" });
  assert.equal(
    changed.status,
    409,
    "A genuinely different stale save must remain protected",
  );
});
