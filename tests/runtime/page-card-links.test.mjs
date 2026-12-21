import "../helpers/source-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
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
