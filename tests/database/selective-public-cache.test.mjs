// Requires the isolated local database and --conditions=react-server.
import "../helpers/source-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import postgres from "postgres";
const { savePhotoGridRefs } =
  await import("../../src/lib/server/photo-grids.ts");
const { publicRevision } = await import("../../src/lib/server/public-cache.ts");
const { database } = await import("../../src/lib/server/db.ts");

test(
  "public cache ignores private/media metadata edits and grid restore cannot invert revision/media locks",
  { timeout: 15000 },
  async () => {
    assert.equal(new URL(process.env.DATABASE_URL).hostname, "127.0.0.1");
    const sql = postgres(process.env.DATABASE_URL, {
      max: 4,
      onnotice: () => {},
    });
    const id = crypto.randomUUID(),
      photoId = crypto.randomUUID();
    const slug = "cache-lock-" + id;
    const [{ user_id: admin }] =
      await sql`select user_id from garden_administrators limit 1`;
    const content = { root: { props: {} }, content: [] };
    let grid;
    try {
      await sql`insert into pages(id,title,slug,content,created_by,updated_by) values(${id},'Cache lock fixture',${slug},${sql.json(content)},${admin},${admin})`;
      const before = await publicRevision("/garden");
      await sql`update pages set title='Private draft change' where id=${id}`;
      await sql`insert into media_photos(id,name,status,expected_bytes,width,height,staging_key,original_key,display_key,created_by)
      values(${photoId},'Fixture','ready',1,640,480,${photoId + "/staging"},${photoId + "/original"},${photoId + "/display"},${admin})`;
      await sql`update media_photos set name='Renamed fixture',labels=array['test'] where id=${photoId}`;
      assert.equal(
        await publicRevision("/garden"),
        before,
        "private drafts, unused uploads and labels keep public cache warm",
      );
      [grid] =
        await sql`insert into photo_grids(page_id,block_id) values(${id},'fixture-grid') returning id`;
      await sql`insert into photo_grid_entries(grid_id,entry_id,photo_id,position,first_revision) values(${grid.id},gen_random_uuid(),${photoId},1,1)`;
      const withGrid = {
        ...content,
        content: [
          {
            type: "PhotoGrid",
            props: { id: "fixture-grid", gridId: grid.id, gridRevision: 1 },
          },
        ],
      };
      await sql`update pages set content=${sql.json(withGrid)},visibility='public' where id=${id}`;
      const listing = await publicRevision("/garden"),
        own = await publicRevision("/garden/" + slug);
      await sql`update pages set content=jsonb_set(content,'{root,props,review}', 'true') where id=${id}`;
      assert.equal(
        await publicRevision("/garden"),
        listing,
        "body-only edit does not invalidate other pages/listings",
      );
      assert.notEqual(await publicRevision("/garden/" + slug), own);
      const ready = Promise.withResolvers(),
        release = Promise.withResolvers();
      const writer = sql.begin(async (tx) => {
        await tx`select id from media_photos where id=${photoId} for update`;
        ready.resolve();
        await release.promise;
        await tx`update media_photos set name='Concurrent name' where id=${photoId}`;
      });
      await ready.promise;
      let pid;
      const restoring = sql.begin(async (tx) => {
        await tx`set local statement_timeout='5s'`;
        [{ pid }] = await tx`select pg_backend_pid() as pid`;
        await tx`select id from pages where id=${id} for update`;
        return savePhotoGridRefs(tx, id, withGrid, withGrid, true);
      });
      // Wait until the actual restore is blocked on the media row, then complete
      // the other actual metadata write. Previously this produces SQLSTATE 40P01.
      let blocked = false;
      for (let n = 0; n < 100; n++) {
        if (pid) {
          const [activity] =
            await sql`select wait_event from pg_stat_activity where pid=${pid}`;
          if (activity?.wait_event === "transactionid") {
            blocked = true;
            break;
          }
        }
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      release.resolve();
      const outcomes = await Promise.allSettled([writer, restoring]);
      assert.equal(blocked, true, "exercise the contested media lock");
      for (const outcome of outcomes)
        assert.equal(outcome.status, "fulfilled", outcome.reason?.message);
      const prior = await publicRevision("/garden/" + slug);
      await sql`update pages set visibility='private' where id=${id}`;
      assert.notEqual(
        await publicRevision("/garden/" + slug),
        prior,
        "privacy revocation changes the key immediately",
      );
    } finally {
      try {
        await sql`delete from pages where id=${id}`;
        await sql`delete from media_photos where id=${photoId}`;
      } finally {
        await Promise.all([sql.end(), database().end()]);
      }
    }
  },
);
