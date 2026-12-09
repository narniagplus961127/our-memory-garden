import "../helpers/source-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { makeCardPreview } from "../../src/lib/server/photo-variants.ts";

test("card previews crop portraits, landscapes and small panoramas to 4:3 without enlargement", async () => {
  for (const [width, height] of [
    [640, 960],
    [480, 720],
    [640, 200],
    [120, 80],
    [640, 480],
    [320, 240],
  ]) {
    const input = await sharp({
      create: { width, height, channels: 3, background: "#355641" },
    })
      .webp()
      .toBuffer();
    for (const target of [320, 480, 640]) {
      const result = await makeCardPreview(input, target);
      const meta = await sharp(result).metadata();
      assert.equal(meta.width / meta.height, 4 / 3);
      assert.ok(meta.width <= width && meta.width <= target);
      assert.ok(meta.height <= height);
      assert.equal(meta.exif, undefined);
      if (width === target && height === (width * 3) / 4)
        assert.deepEqual(result, input);
      if (width === 640 && height === 960 && target === 640)
        assert.ok(result.length < input.length);
    }
  }
});
