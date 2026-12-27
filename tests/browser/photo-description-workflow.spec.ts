import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import sharp from "sharp";
import {
  findPhotoGrid,
  gridPhotosUrl,
  photoGridRef,
} from "../../src/lib/photo-grid";
import { selectBlock } from "./editor-controls";

const env = parseEnv(readFileSync(".env.test", "utf8"));
const headers = { Origin: env.NEXT_PUBLIC_APP_URL! };

test("filter and describe photos in a grid and a swiper without reopening the dialog", async ({
  page,
  browser,
  isMobile,
}) => {
  test.setTimeout(120000);
  const signedIn = await page.request.post("/api/auth/sign-in/email", {
    headers,
    data: { email: env.TEST_ADMIN_EMAIL, password: env.TEST_ADMIN_PASSWORD },
  });
  expect(signedIn.ok()).toBeTruthy();

  const prefix = crypto.randomUUID().slice(0, 8);
  const photos: { name: string; photoId: string; entryId: string }[] = [];
  for (const [index, background] of ["#0d7244", "#ca713b"].entries()) {
    const name = prefix + "-photo-" + (index + 1) + ".png";
    const bytes = await sharp({
      create: { width: 80, height: 80, channels: 3, background },
    })
      .png()
      .toBuffer();
    const response = await page.request.post("/api/media/uploads", {
      headers,
      data: { name, type: "image/png", size: bytes.length },
    });
    expect(response.status()).toBe(201);
    const upload = await response.json();
    expect(
      (
        await page.request.put(upload.uploadUrl, {
          headers: { "Content-Type": "image/png" },
          data: bytes,
        })
      ).ok(),
    ).toBeTruthy();
    expect(
      (
        await page.request.post("/api/media/" + upload.id + "/complete", {
          headers,
          data: {},
        })
      ).ok(),
    ).toBeTruthy();
    photos.push({ name, photoId: upload.id, entryId: crypto.randomUUID() });
  }

  const created = await page.request.post("/api/pages", {
    headers,
    data: { title: "Photo description workflow " + prefix },
  });
  expect(created.status()).toBe(201);
  const garden = await created.json();
  const blocks = [
    { type: "PhotoGrid", props: { id: "grid" } },
    { type: "PhotoSwiper", props: { id: "swiper" } },
  ];
  const saved = await page.request.patch("/api/pages/" + garden.id, {
    headers,
    data: {
      version: garden.version,
      content: {
        root: { props: {} },
        content: [
          { type: "Section", props: { id: "section", content: blocks } },
        ],
      },
    },
  });
  expect(saved.ok()).toBeTruthy();
  const document = await saved.json();
  for (const block of blocks) {
    const id = block.props.id;
    const reference = photoGridRef(findPhotoGrid(document.content, id))!;
    const added = await page.request.patch(
      gridPhotosUrl(garden.id, id, reference),
      {
        headers,
        data: {
          ...reference,
          action: "add",
          photos,
          requestId: crypto.randomUUID(),
        },
      },
    );
    expect(added.ok()).toBeTruthy();
  }

  for (const label of ["Photo grid", "Photo swiper"]) {
    const gridPager = "**/api/pages/*/photo-grid/grid?*";
    // Model multiple loaded batches without adding an upload per fixture row.
    const extraPhotos = Array.from({ length: 24 }, (_, index) => ({
      ...photos[0],
      entryId: crypto.randomUUID(),
      alt: "Already described photo " + index,
      caption: "",
      height: 80,
      width: 80,
    }));
    if (label === "Photo grid")
      await page.route(gridPager, async (route) => {
        if (route.request().method() !== "GET") return route.fallback();
        if (new URL(route.request().url()).searchParams.get("offset") === "24")
          return route.fulfill({
            json: { photos: extraPhotos.slice(22), total: 26, next: null },
          });
        const response = await route.fetch();
        const batch = await response.json();
        return route.fulfill({
          response,
          json: {
            photos: [...batch.photos, ...extraPhotos.slice(0, 22)],
            total: 26,
            next: 24,
          },
        });
      });
    await page.goto("/admin/pages/" + garden.id);
    await selectBlock(page, "Select " + label + " 1");
    const filter = page.getByRole("button", {
      name: "Needs description",
      exact: true,
    });
    const settings = page.getByRole("button", {
      name: "Open settings panel",
      exact: true,
    });
    if (!(await filter.isVisible())) await settings.click();
    const rows = page
      .getByRole("list", { name: "Grid photos" })
      .getByRole("listitem");
    await filter.click();
    await expect(filter).toHaveAttribute("aria-pressed", "true");
    if (label === "Photo grid") {
      await page
        .getByRole("button", { name: "Show more photos", exact: true })
        .click();
      await expect(
        page.getByText("2 of 26 loaded need descriptions"),
      ).toBeVisible();
    }
    await expect(rows).toHaveCount(2);
    await expect(rows.getByRole("button", { name: /Drag / })).toHaveCount(0);
    await rows
      .getByRole("button", { name: "Describe " + photos[0].name })
      .click();

    const details = page.getByRole("dialog", { name: "Edit photo details" });
    const altText = details.getByLabel("Alt text", { exact: true });
    const saveNext = details.getByRole("button", {
      name: "Save and next",
      exact: true,
    });
    await expect(
      details.getByText(photos[0].name, { exact: true }),
    ).toBeVisible();
    await expect(saveNext).toBeDisabled();
    await altText.fill("Green test portrait");
    const reads: string[] = [];
    function countReads(request: import("@playwright/test").Request) {
      if (request.method() === "GET" && request.url().includes("/photo-grid/"))
        reads.push(request.url());
    }
    page.on("request", countReads);

    if (label === "Photo grid") {
      const match = "**/api/pages/*/photo-grid/*";
      const failSave = (route: import("@playwright/test").Route) =>
        route.request().method() === "PATCH"
          ? route.fulfill({
              status: 503,
              json: { error: "Could not save the photos. Try again." },
            })
          : route.fallback();
      await page.route(match, failSave);
      await saveNext.click();
      await expect(details.getByRole("alert")).toContainText("Could not save");
      await expect(altText).toHaveValue("Green test portrait");
      await page.unroute(match, failSave);
      await details.getByRole("button", { name: "Retry", exact: true }).click();
    } else {
      await saveNext.click();
    }

    await expect(
      details.getByText(photos[1].name, { exact: true }),
    ).toBeVisible();
    await expect(altText).toHaveValue("");
    await expect(altText).toBeFocused();
    await expect(saveNext).toHaveCount(0);
    // The canvas can refresh its first page. The settings panel reuses its rows.
    expect(
      reads.every((url) => new URL(url).searchParams.get("offset") === "0"),
    ).toBeTruthy();
    page.off("request", countReads);
    await details
      .getByLabel("Caption", { exact: true })
      .fill("Orange test portrait");
    await details
      .getByRole("button", { name: "Save photo details", exact: true })
      .click();
    await expect(details).toHaveCount(0);
    await expect(filter).toBeFocused();
    await expect(page.getByText("All photos have descriptions.")).toBeVisible();
    await filter.click();
    await expect(rows).toHaveCount(label === "Photo grid" ? 26 : 2);
    if (label === "Photo grid") await page.unroute(gridPager);
  }

  const current = await (
    await page.request.get("/api/pages/" + garden.id)
  ).json();
  const introduction = Array.from({ length: 26 }, (_, index) => ({
    type: "Text",
    props: {
      id: "intro-" + index,
      text: "Album introduction " + index,
      style: "h2",
    },
  }));
  current.content.content[0].props.content.unshift(...introduction);
  const published = await page.request.patch("/api/pages/" + garden.id, {
    headers,
    data: {
      version: current.version,
      visibility: "public",
      content: current.content,
    },
  });
  expect(published.ok()).toBeTruthy();

  const visitor = await browser.newContext({
    viewport: isMobile
      ? { width: 390, height: 844 }
      : { width: 1280, height: 800 },
  });
  try {
    const album = await visitor.newPage();
    const photoRequests: string[] = [];
    album.on("request", (request) => {
      if (
        request.url().includes("/api/media/") &&
        photos.some((photo) => request.url().includes(photo.photoId))
      )
        photoRequests.push(request.url());
    });
    await album.goto(new URL("/p/" + garden.id, env.NEXT_PUBLIC_APP_URL).href);
    await expect(
      album.getByRole("heading", { name: "Album introduction 0" }),
    ).toBeVisible();
    const tile = album
      .locator(".garden-photo-grid")
      .getByRole("button", { name: "Open Green test portrait" });
    await expect(tile).toHaveAttribute(
      "data-deferred-photo",
      photos[0].entryId,
    );
    expect(photoRequests).toHaveLength(0);
    await tile.scrollIntoViewIfNeeded();
    await expect(
      tile.getByRole("img", { name: "Green test portrait" }),
    ).toBeVisible();
    await expect
      .poll(() => photoRequests.some((url) => url.includes(photos[0].photoId)))
      .toBeTruthy();
  } finally {
    await visitor.close();
  }
});
