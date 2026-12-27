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
}) => {
  test.setTimeout(120000);
  const signedIn = await page.request.post("/api/auth/sign-in/email", {
    headers,
    data: { email: env.TEST_ADMIN_EMAIL, password: env.TEST_ADMIN_PASSWORD },
  });
  expect(signedIn.ok()).toBeTruthy();

  const prefix = crypto.randomUUID().slice(0, 8);
  const photos = [];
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

    if (label === "Photo grid") {
      const match = "**/api/pages/*/photo-grid/*";
      await page.route(match, (route) =>
        route.request().method() === "PATCH"
          ? route.fulfill({
              status: 503,
              json: { error: "Could not save the photos. Try again." },
            })
          : route.fallback(),
      );
      await saveNext.click();
      await expect(details.getByRole("alert")).toContainText("Could not save");
      await expect(altText).toHaveValue("Green test portrait");
      await page.unroute(match);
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
    await expect(rows).toHaveCount(2);
  }
});
