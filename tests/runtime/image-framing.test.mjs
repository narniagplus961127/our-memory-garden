import test from "node:test";
import assert from "node:assert/strict";
import {
  imageFramingStyle,
  validImageFocalPoint,
  validImageMaxHeight,
} from "../../src/lib/image-framing.ts";

test("legacy image framing stays centered and mobile overrides are explicit", () => {
  assert.equal(validImageFocalPoint(undefined), true);
  assert.deepEqual(imageFramingStyle(), {});
  assert.deepEqual(imageFramingStyle({ x: 30, y: 20 }), {
    "--image-position": "30% 20%",
    "--image-mobile-position": "30% 20%",
  });
  const point = { x: 50, y: 30, mobile: { x: 45, y: 60 } };
  assert.equal(validImageFocalPoint(point), true);
  assert.deepEqual(imageFramingStyle(point), {
    "--image-position": "50% 30%",
    "--image-mobile-position": "45% 60%",
  });
});

test("optional image height keeps the legacy limit and accepts only bounded pixel values", () => {
  assert.equal(validImageMaxHeight(undefined), true);
  assert.deepEqual(imageFramingStyle(undefined, 1000), {
    "--image-max-height": "1000px",
  });
  for (const value of [120, 800, 1000, 2000])
    assert.equal(validImageMaxHeight(value), true);
  for (const value of [null, "1000", 119, 2001, 800.5, NaN, Infinity])
    assert.equal(validImageMaxHeight(value), false);
});

test("image framing rejects invalid percentages, injected styles and unexpected nested fields", () => {
  for (const value of [
    null,
    [],
    {},
    { x: 50 },
    { x: "50", y: 50 },
    { x: NaN, y: 50 },
    { x: 50, y: Infinity },
    { x: -1, y: 50 },
    { x: 50, y: 101 },
    { x: 50, y: "50%; background:red" },
    { x: 50, y: 50, css: "color:red" },
    { x: 50, y: 50, mobile: null },
    { x: 50, y: 50, mobile: { x: 50 } },
    { x: 50, y: 50, mobile: { x: 50, y: 50, url: "https://example.com" } },
  ]) {
    assert.equal(validImageFocalPoint(value), false, JSON.stringify(value));
  }
  assert.equal(
    validImageFocalPoint({ x: 0, y: 100, mobile: { x: 100, y: 0 } }),
    true,
  );
});
