import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import postgres from "postgres";

test("image swiper conversion preserves nested layout, duplicate order, metadata and History", async () => {
  const url = new URL(process.env.DATABASE_URL);
  assert.equal(
    url.hostname,
    "127.0.0.1",
    "conversion test requires a local database",
  );
  const sql = postgres(url.href, { max: 1 });
  const rollback = new Error("rollback completed conversion fixture");
  try {
    await assert.rejects(
      sql.begin(async (tx) => {
        await tx.unsafe(
          await readFile("scripts/ops/convert-image-swipers.sql", "utf8"),
        );
        const [admin] =
          await tx`select user_id from garden_administrators limit 1`;
        const photos =
          await tx`select id from media_photos where status='ready' order by id limit 2`;
        assert.equal(photos.length, 2);
        const image = (id, photo) => ({
          type: "Image",
          props: {
            id,
            photoId: photo,
            fit: "cover",
            width: "inset",
            alt: id,
            caption: "Caption " + id,
            captionRich: "<p></p>",
          },
        });
        const first = {
          type: "Swiper",
          props: {
            id: "first",
            slidesPerView: 1,
            mobileSlidesPerView: 1,
            gap: "comfortable",
            paddingSides: { top: 4, bottom: 8 },
            backgroundColor: "#ffffff",
            content: [
              image("a", photos[0].id),
              image("b", photos[1].id),
              image("c", photos[0].id),
            ],
          },
        };
        const nested = {
          type: "Swiper",
          props: {
            id: "nested",
            slidesPerView: 2,
            mobileSlidesPerView: 1,
            gap: "compact",
            content: [image("d", photos[1].id), image("e", photos[0].id)],
          },
        };
        const mixed = {
          type: "Swiper",
          props: {
            id: "mixed",
            content: [
              {
                type: "Text",
                props: { id: "t", text: "Keep this text", style: "p" },
              },
              image("f", photos[0].id),
            ],
          },
        };
        const content = {
          root: { props: { showTitle: false } },
          content: [
            {
              type: "Section",
              props: {
                id: "section",
                content: [
                  first,
                  {
                    type: "Columns",
                    props: {
                      id: "columns",
                      count: 2,
                      left: [nested],
                      right: [],
                    },
                  },
                  mixed,
                ],
              },
            },
          ],
        };
        const id = crypto.randomUUID();
        const [before] =
          await tx`insert into pages(id,title,slug,visibility,content,created_by,updated_by)
        values(${id},'Conversion fixture',${"conversion-" + id},'private',${tx.json(content)},${admin.user_id},${admin.user_id}) returning *`;
        const [result] =
          await tx`select pg_temp.convert_image_swipers(${tx.json(content)},${id}::uuid) as content`;
        const audit =
          await tx`select * from image_swiper_conversion_audit order by block_id`;
        assert.equal(audit.length, 2);
        assert.equal(
          audit.reduce((n, row) => n + row.photos, 0),
          5,
        );
        assert.deepEqual(result.content.content[0].props.content[2], mixed);
        for (const entry of audit) {
          const rows =
            await tx`select photo_id,alt,caption from photo_grid_entries where grid_id=${entry.grid_id} order by position`;
          assert.deepEqual(
            rows.map((row) => ({
              photoId: row.photo_id,
              alt: row.alt,
              caption: row.caption,
            })),
            entry.old_block.props.content.map((block) => ({
              photoId: block.props.photoId,
              alt: block.props.alt,
              caption: block.props.caption,
            })),
          );
          assert.equal(entry.new_block.type, "PhotoSwiper");
          assert.equal(entry.new_block.props.swiperShape, "photo");
        }
        const [reversed] =
          await tx`select pg_temp.convert_image_swipers(${tx.json(result.content)},${id}::uuid,true) as content`;
        assert.deepEqual(reversed.content, content);
        const [after] =
          await tx`update pages set content=${tx.json(result.content)},updated_at=now(),edit_reason='edit',
        edit_group_id=gen_random_uuid(),editor_session_id=null where id=${id} returning *`;
        assert.equal(after.version, before.version + 1);
        const [history] =
          await tx`select snapshot from page_versions where page_id=${id} and version=${before.version}`;
        assert.deepEqual(history.snapshot.content, content);
        for (const key of [
          "title",
          "slug",
          "visibility",
          "page_date",
          "category_ids",
          "metadata_version",
          "created_by",
          "updated_by",
        ])
          assert.deepEqual(after[key], before[key]);
        throw rollback;
      }),
      (error) => error === rollback,
    );
  } finally {
    await sql.end();
  }
});
