import "../helpers/source-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { parseFragment } from "parse5";
import { publicPageHref } from "../../src/lib/page-address.ts";
const { PageCards } = await import("../../src/components/page-cards.tsx");

test("page cards open known page addresses directly and retain a safe legacy fallback", () => {
  const page = {
    id: "941934ff-f072-4254-b2b9-ad24676f714d",
    slug: "his-birthday-2025",
    title: "His Birthday 2025",
    page_date: "2025-11-27",
    cover_photo_id: null,
    visibility: "public",
  };
  assert.equal(publicPageHref(page), "/garden/his-birthday-2025");
  assert.equal(publicPageHref({ ...page, is_homepage: true }), "/");
  assert.equal(publicPageHref({ id: page.id }), "/p/" + page.id);
  assert.equal(
    publicPageHref({ ...page, slug: "//outside.test" }),
    "/p/" + page.id,
  );
  const html = renderToStaticMarkup(h(PageCards, { cards: [page] }));
  assert.ok(html.includes('href="/garden/his-birthday-2025"'));
  assert.ok(!html.includes('href="/p/'));
  assert.ok(html.includes('aria-label="His Birthday 2025"'));
});

test("only the first cover on a prioritized listing loads eagerly", () => {
  const cards = ["first", "second"].map((id) => ({
    id,
    title: id,
    cover_photo_id: id + "-photo",
    visibility: "public",
  }));
  const covers = (props) =>
    renderToStaticMarkup(h(PageCards, { cards, ...props })).match(
      /<img [^>]+>/g,
    );
  const [first, second] = covers({ prioritizeFirstCover: true });
  assert.match(first, /loading="eager" fetchPriority="high"/i);
  assert.doesNotMatch(first, /sizes="auto,/);
  assert.match(second, /loading="lazy"/);
  assert.match(second, /sizes="auto,/);
  assert.ok(covers({}).every((cover) => cover.includes('loading="lazy"')));
});

test("public cards expose titles and dimensions while reserving lower covers", () => {
  const cards = [null, "first-photo", "second-photo"].map((cover, i) => ({
    id: "page-" + i,
    title: "Memory " + i,
    slug: "memory-" + i,
    cover_photo_id: cover,
    visibility: "public",
  }));
  const html = renderToStaticMarkup(
    h(PageCards, { cards, prioritizeFirstCover: true, deferCovers: true }),
  );
  assert.match(html, /href="\/garden\/memory-2"/);
  assert.match(html, /first-photo\/card-320[^>]*loading="eager"/);
  function images(node) {
    return [
      ...(node.tagName === "img"
        ? [node.attrs.find(({ name }) => name === "src")?.value]
        : []),
      ...(node.childNodes ?? []).flatMap(images),
    ];
  }
  assert.ok(
    !images(parseFragment(html)).includes("/api/media/second-photo/card-320"),
  );
  assert.ok(
    images(parseFragment(html, { scriptingEnabled: false })).includes(
      "/api/media/second-photo/card-320",
    ),
  );
});
