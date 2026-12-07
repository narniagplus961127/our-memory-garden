import test from "node:test";
import assert from "node:assert/strict";
import { readByteRange } from "../../src/lib/byte-range.ts";

test("bounded original ranges handle resume, suffixes, oversized ends and invalid inputs", () => {
  assert.deepEqual(readByteRange("bytes=0-31", 100), { start: 0, end: 31 });
  assert.deepEqual(readByteRange("bytes=60-", 100), { start: 60, end: 99 });
  assert.deepEqual(readByteRange("bytes=-10", 100), { start: 90, end: 99 });
  assert.deepEqual(readByteRange("bytes=20-999999999999999999999999", 100), {
    start: 20,
    end: 99,
  });
  assert.deepEqual(readByteRange("bytes=-999999999999999999999999", 100), {
    start: 0,
    end: 99,
  });
  for (const value of [
    "bytes=100-",
    "bytes=8-7",
    "bytes=-0",
    "bytes=-",
    "bytes=NaN-4",
    "bytes=0-Infinity",
    "bytes=999999999999999999999999-",
  ])
    assert.equal(readByteRange(value, 100), "unsatisfiable", value);
  for (const value of [null, "items=0-4", "bytes=0-1,4-5"])
    assert.equal(readByteRange(value, 100), null);
});
