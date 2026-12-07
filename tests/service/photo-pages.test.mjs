import test from "node:test";
import assert from "node:assert/strict";
import postgres from "postgres";
import { call, login } from "../helpers/service.mjs";

test("selected photos create one private page atomically, preserve templates and keep collection order", async () => {
  const url = new URL(process.env.DATABASE_URL);
  assert.equal(
    url.hostname,
    "127.0.0.1",
    "Synthetic fixtures require local Postgres",
  );
  assert.equal(process.env.AUTH_MODE, "local");
  const sql = postgres(url.href, { ssl: false, max: 1 });
  await sql`set jit=off`;
  const cookie = await login();
  async function request(path, method = "GET", data, status = 200) {
    const response = await call(path, method, data, cookie);
    const result = await response.json();
    assert.equal(response.status, status, JSON.stringify(result).slice(0, 500));
    return result;
  }
  const endpoint = "/api/pages/from-photos";
  const stamp = crypto.randomUUID();
  const pageIds = [],
    photoIds = [],
    categories = [];
  let template;
  try {
    assert.equal((await call(endpoint)).status, 401);
    assert.equal((await call(endpoint, "POST", {})).status, 401);
    assert.equal(
      (await call(endpoint, "POST", {}, cookie, "https://example.com")).status,
      403,
    );
    const choicesResponse = await call(endpoint, "GET", undefined, cookie);
    assert.match(
      choicesResponse.headers.get("cache-control"),
      /private, no-store/,
    );
    const choices = await choicesResponse.json();
    assert.ok(choices.templates.some(({ id }) => id === "memory"));
    assert.ok(
      choices.templates.every((item) => !Object.hasOwn(item, "content")),
    );
    const parent = await request(
      "/api/categories",
      "POST",
      { name: "Photo event " + stamp },
      201,
    );
    categories.push(parent.id);
    const child = await request(
      "/api/categories",
      "POST",
      { name: "Photo trip " + stamp, parentId: parent.id },
      201,
    );
    categories.unshift(child.id);
    const [admin] =
      await sql`select user_id from garden_administrators where email=${process.env.TEST_ADMIN_EMAIL}`;
    // Metadata fixtures deliberately avoid transferring originals. Initial creation
    // should support >100 and >1000 photos without touching object storage.
    const ids = Array.from({ length: 1001 }, () => crypto.randomUUID());
    photoIds.push(...ids);
    await sql`insert into media_photos(id,name,status,expected_bytes,original_bytes,display_bytes,width,height,original_type,staging_key,original_key,display_key,created_by)
      select id,'Photo '||ordinality,'ready',100,100,100,640,480,'image/jpeg',id||'/stage',id||'/original',id||'/display',${admin.user_id}
      from unnest(${ids}::uuid[]) with ordinality fixtures(id,ordinality)`;
    const input = {
      requestId: crypto.randomUUID(),
      title: "我们的 Melaka 小旅行",
      date: "2024-11-27",
      photoIds: ids,
      coverPhotoId: ids[5],
      categoryIds: [child.id],
      templateId: "memory",
      templateVersion: 0,
      targetBlockId: "@new-grid",
    };
    const before = (await sql`select count(*)::int as total from pages`)[0]
      .total;
    await request(endpoint, "POST", { ...input, date: "2024-02-30" }, 400);
    await request(
      endpoint,
      "POST",
      { ...input, coverPhotoId: crypto.randomUUID() },
      400,
    );
    await request(
      endpoint,
      "POST",
      { ...input, photoIds: [ids[0], ids[0]], coverPhotoId: ids[0] },
      400,
    );
    await request(
      endpoint,
      "POST",
      { ...input, categoryIds: [crypto.randomUUID()] },
      400,
    );
    await request(
      endpoint,
      "POST",
      { ...input, photoIds: [...ids, crypto.randomUUID()] },
      409,
    );
    assert.equal(
      (await sql`select count(*)::int as total from pages`)[0].total,
      before,
    );
    const [a, b] = await Promise.all([
      request(endpoint, "POST", input, 201),
      request(endpoint, "POST", input, 201),
    ]);
    assert.equal(a.id, b.id);
    assert.equal(
      (
        await request(
          endpoint,
          "POST",
          { ...input, requestId: input.requestId.toUpperCase() },
          201,
        )
      ).id,
      a.id,
    );
    pageIds.push(a.id);
    assert.equal(
      (await sql`select count(*)::int as total from pages`)[0].total,
      before + 1,
    );
    const page = await request("/api/pages/" + a.id);
    assert.equal(page.visibility, "private");
    assert.equal(page.title, input.title);
    assert.equal(String(page.page_date).slice(0, 10), input.date);
    assert.deepEqual(page.category_ids.sort(), [parent.id, child.id].sort());
    assert.equal(page.cover_photo_id, ids[5]);
    assert.equal(
      page.content.content[0].props.content[0].props.photoId,
      ids[5],
    );
    assert.equal(
      page.content.content[1].props.content[0].props.text,
      input.title,
    );
    assert.match(
      page.content.content[1].props.content[1].props.textRich,
      /data-garden-page-date/,
    );
    assert.equal((await call("/api/pages/" + a.id)).status, 404);
    const grid = page.content.content[1].props.content.find(
      ({ type }) => type === "PhotoGrid",
    );
    const entries =
      await sql`select photo_id from photo_grid_entries where grid_id=${grid.props.gridId} order by position`;
    assert.deepEqual(
      entries.map(({ photo_id }) => photo_id),
      ids,
    );
    const firstBatch = await request(
      `/api/pages/${a.id}/photo-grid/${grid.props.id}?grid=${grid.props.gridId}&revision=1&offset=0`,
    );
    assert.equal(firstBatch.total, 1001);
    assert.equal(firstBatch.photos.length, 24);
    assert.deepEqual(
      firstBatch.photos.map(({ photoId }) => photoId),
      ids.slice(0, 24),
    );
    template = await request(
      "/api/templates",
      "POST",
      { id: crypto.randomUUID(), name: "Photo page fixture " + stamp },
      201,
    );
    const content = {
      root: { props: {} },
      content: [
        {
          type: "Section",
          props: {
            id: "section",
            width: "full",
            background: "transparent",
            content: [
              {
                type: "Image",
                props: { id: "banner", width: "full", alt: "", fit: "contain" },
              },
              {
                type: "Text",
                props: {
                  id: "title",
                  text: "Old heading",
                  style: "p",
                  textRich:
                    '<h1><span style="font-size: 30px">Old <em>heading</em></span></h1><p><span data-garden-page-date="chinese"></span></p>',
                  align: "right",
                },
              },
              { type: "PhotoGrid", props: { id: "other-grid", maxColumns: 2 } },
              {
                type: "PhotoSwiper",
                props: { id: "swiper", swiperDesktop: 3, swiperMobile: 1 },
              },
            ],
          },
        },
      ],
    };
    template = await request("/api/templates/" + template.id, "PATCH", {
      name: template.name,
      version: template.version,
      content,
    });
    const freshChoices = await request(endpoint);
    const selected = freshChoices.templates.find(
      ({ id }) => id === template.id,
    );
    assert.deepEqual(
      selected.targets.map(({ id }) => id),
      ["other-grid", "swiper"],
    );
    const next = {
      ...input,
      requestId: crypto.randomUUID(),
      templateId: template.id,
      templateVersion: template.version,
      photoIds: ids.slice(0, 3),
      coverPhotoId: ids[1],
      targetBlockId: "swiper",
    };
    await request(
      endpoint,
      "POST",
      { ...next, templateVersion: template.version - 1 },
      409,
    );
    assert.equal(
      (await sql`select id from pages where id=${next.requestId}`).length,
      0,
    );
    const result = await request(endpoint, "POST", next, 201);
    pageIds.push(result.id);
    const fromTemplate = await request("/api/pages/" + result.id);
    const nested = fromTemplate.content.content[0].props.content;
    assert.equal(
      fromTemplate.content.content.length,
      1,
      "Existing template banner/title/date reused",
    );
    assert.equal(nested[0].props.fit, "contain");
    assert.equal(nested[0].props.photoId, ids[1]);
    assert.match(nested[1].props.textRich, /font-size: 30px/);
    assert.match(nested[1].props.textRich, /我们的 Melaka 小旅行/);
    assert.match(nested[1].props.textRich, /data-garden-page-date="chinese"/);
    assert.equal(nested[1].props.align, "right");
    assert.equal(nested[3].props.swiperDesktop, 3);
    assert.equal(
      (
        await sql`select count(*)::int as total from photo_grid_entries where grid_id=${nested[2].props.gridId}`
      )[0].total,
      0,
    );
    assert.deepEqual(
      (
        await sql`select photo_id from photo_grid_entries where grid_id=${nested[3].props.gridId} order by position`
      ).map(({ photo_id }) => photo_id),
      ids.slice(0, 3),
    );
    assert.deepEqual(
      (await sql`select content from page_templates where id=${template.id}`)[0]
        .content,
      template.content,
      "Saved template unchanged",
    );
    const plain = await request(
      endpoint,
      "POST",
      {
        ...input,
        requestId: crypto.randomUUID(),
        title: "纯中文回忆",
        date: null,
        categoryIds: [],
        photoIds: [ids[0]],
        coverPhotoId: ids[0],
        targetBlockId: "@new-swiper",
      },
      201,
    );
    pageIds.push(plain.id);
    const simple = await request("/api/pages/" + plain.id);
    assert.ok(simple.slug.startsWith("memory-"));
    assert.deepEqual(
      simple.content.content.flatMap(({ props }) =>
        props.content.map(({ type }) => type),
      ),
      ["Image", "Text", "PhotoSwiper"],
    );
  } finally {
    if (pageIds.length)
      await sql`delete from pages where id=any(${pageIds}::uuid[])`;
    if (template) await sql`delete from page_templates where id=${template.id}`;
    for (const id of categories)
      await sql`delete from page_categories where id=${id}`;
    if (photoIds.length) {
      // These synthetic rows have no storage objects. Check the entire batch
      // once before local fixture cleanup, rather than rescanning every saved
      // document separately for each of 1,001 rows. Never used against Neon.
      const used =
        await sql`select 1 from garden_media_usages where photo_id=any(${photoIds}::uuid[]) and not history limit 1`;
      assert.equal(used.length, 0, "Fixture photos must be detached first");
      await sql.begin(async (cleanup) => {
        await cleanup`set local session_replication_role=replica`;
        await cleanup`delete from media_photos where id=any(${photoIds}::uuid[])`;
      });
    }
    await sql.end();
  }
});
