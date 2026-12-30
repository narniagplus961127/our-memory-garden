import test from "node:test";
import assert from "node:assert/strict";
import { formatAdminDate } from "../../src/lib/page-list.ts";

test("admin date labels match server and browser timezones across Malaysia midnight", () => {
  const previous = process.env.TZ;
  try {
    const render = (zone) => {
      process.env.TZ = zone;
      return {
        created: formatAdminDate("2026-12-07T17:30:00Z"),
        trashed: formatAdminDate("2026-12-07T17:30:00Z", "timestamp"),
        recentlyEdited: formatAdminDate(
          "2026-12-07T17:30:06Z",
          "compact-timestamp",
        ),
        calendar: formatAdminDate("2024-11-27", "calendar"),
      };
    };
    const server = render("UTC"),
      browser = render("Asia/Kuala_Lumpur"),
      visitor = render("America/Los_Angeles");
    assert.deepEqual(
      server,
      browser,
      "The same server HTML must hydrate without changing its date text",
    );
    assert.deepEqual(server, visitor);
    assert.equal(server.created, "08/12/2026");
    assert.match(server.trashed, /08\/12\/2026.*01:30:00/);
    assert.equal(server.recentlyEdited, "8 Dec 2026, 01:30");
    assert.equal(server.calendar, "27/11/2024");
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});
