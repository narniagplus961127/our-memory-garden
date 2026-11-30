import test from "node:test";
import assert from "node:assert/strict";
import {
  validPhotoSwiperOptions,
  photoSwiperDots,
  photoSwiperStart,
  photoSwiperDefaults,
} from "../../src/lib/photo-swiper.ts";

test("legacy grid properties need no swiper settings; new settings reject invalid input", () => {
  assert.equal(
    validPhotoSwiperOptions({
      maxColumns: 2,
      photoGap: 7,
      photoRadius: 9,
      photoAnimation: "none",
    }),
    true,
  );
  assert.equal(
    validPhotoSwiperOptions({ photoLayout: "swiper", ...photoSwiperDefaults }),
    true,
  );
  assert.equal(validPhotoSwiperOptions({ swiperShape: "photo" }), true);
  for (const invalid of [
    { photoLayout: "carousel" },
    { swiperDesktop: 0 },
    { swiperDesktop: 5 },
    { swiperMobile: 3 },
    { swiperInterval: 1 },
    { swiperInterval: Infinity },
    { swiperLoop: "true" },
    { swiperAutoplay: 1 },
    { swiperShape: "script" },
  ])
    assert.equal(
      validPhotoSwiperOptions(invalid),
      false,
      JSON.stringify(invalid),
    );
});

test("navigation and dot windows stay bounded for empty, short and very large collections", () => {
  assert.equal(photoSwiperStart(20, 0, 1), 0);
  assert.equal(photoSwiperStart(-1, 5, 1), 0);
  assert.equal(photoSwiperStart(99, 5, 3), 2);
  assert.equal(photoSwiperStart(1, 1, 4), 0);
  for (const total of [1, 5, 24, 1003, 100000])
    for (const visible of [1, 2, 4]) {
      const last = Math.max(0, total - visible);
      for (const position of [0, Math.floor(last / 2), last]) {
        const dots = photoSwiperDots(position, last);
        assert.ok(dots.includes(position));
        assert.ok(dots.length <= 7);
        assert.ok(dots.every((index) => index >= 0 && index <= last));
        assert.equal(new Set(dots).size, dots.length);
      }
    }
});
