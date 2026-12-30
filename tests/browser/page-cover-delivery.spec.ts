import { test, expect } from "@playwright/test";
import postgres from "postgres";
import sharp from "sharp";

test("Garden reserves offscreen covers, then loads them near view or on focus", async ({
  page,
}) => {
  const connection = process.env.DATABASE_URL;
  if (!connection || new URL(connection).hostname !== "127.0.0.1")
    throw new Error("Page cover fixtures require a local database.");
  const sql = postgres(connection, { max: 1, ssl: false });
  const category = crypto.randomUUID();
  const photos = Array.from({ length: 12 }, () => crypto.randomUUID());
  const cover = await sharp({
    create: { width: 320, height: 240, channels: 3, background: "#789977" },
  })
    .webp()
    .toBuffer();
  const requests = new Set<string>();

  try {
    const [administrator] =
      await sql`select user_id from garden_administrators order by created_at limit 1`;
    await sql`insert into page_categories (id,name,slug,created_by)
      values (${category},${"Cover test " + category},${"cover-" + category},${administrator.user_id})`;
    for (const [index, id] of photos.entries()) {
      await sql`insert into media_photos (id,name,status,expected_bytes,original_bytes,display_bytes,width,height,original_type,staging_key,original_key,display_key,created_by)
        values (${id},'Cover test','ready',${cover.length},${cover.length},${cover.length},320,240,'image/webp',${id + "/staged"},${id + "/original"},${id + "/display.webp"},${administrator.user_id})`;
      await sql`insert into pages (title,slug,visibility,page_date,category_ids,cover_photo_id,created_by,updated_by)
        values (${"Cover " + index},${"cover-" + id},'public',${"2025-01-" + (20 - index)},${sql.array([category], 2950)}::uuid[],${id},${administrator.user_id},${administrator.user_id})`;
    }
    await page.route("**/api/music/audio*", (route) => route.abort());
    await page.route("**/api/media/*/card-*", (route) => {
      requests.add(new URL(route.request().url()).pathname.split("/")[3]);
      return route.fulfill({ contentType: "image/webp", body: cover });
    });
    await page.goto("/garden?category=" + category);
    const cards = page.locator(".garden-page-card");
    await expect(cards).toHaveCount(12);
    await expect(cards.first().locator("img")).toHaveAttribute(
      "fetchpriority",
      "high",
    );
    await expect.poll(() => requests.has(photos[0])).toBe(true);
    const lastCover = cards.last().locator(".garden-card-image");
    await expect(
      lastCover.locator(".garden-card-image-placeholder"),
    ).toHaveCount(1);
    const size = await lastCover.boundingBox();
    expect(size?.height).toBeGreaterThan(0);
    expect(requests.has(photos[11])).toBe(false);

    // Focus without scrolling exercises the keyboard path independently.
    await cards
      .last()
      .getByRole("link")
      .evaluate((link) =>
        (link as HTMLAnchorElement).focus({ preventScroll: true }),
      );
    await expect.poll(() => requests.has(photos[11])).toBe(true);
    await expect(lastCover.locator("img")).toBeAttached();
    expect((await lastCover.boundingBox())?.height).toBe(size?.height);

    const previous = cards.nth(10).locator(".garden-card-image");
    expect(requests.has(photos[10])).toBe(false);
    await previous.scrollIntoViewIfNeeded();
    await expect.poll(() => requests.has(photos[10])).toBe(true);
  } finally {
    await sql`delete from pages where cover_photo_id=any(${sql.array(photos, 2950)}::uuid[])`;
    await sql`delete from media_photos where id=any(${sql.array(photos, 2950)}::uuid[])`;
    await sql`delete from page_categories where id=${category}`;
    await sql.end();
  }
});
