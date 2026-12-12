import test from "node:test";
import assert from "node:assert/strict";
import { startMusicAutoplay } from "../../src/lib/music-autoplay.ts";

function fixture(results = ["blocked", "playing"], initial = {}) {
  const listeners = new Map();
  const state = { calls: 0, paused: false, playing: false, ...initial };
  const target = {
    addEventListener(type, handler, options) {
      assert.ok(options === true || options.capture, "capture before links");
      listeners.set(type, handler);
    },
    removeEventListener(type, handler) {
      if (listeners.get(type) === handler) listeners.delete(type);
    },
  };
  const stop = startMusicAutoplay({
    target,
    play: async () => {
      state.calls++;
      const result = await results.shift();
      state.playing = result === "playing";
      return result;
    },
    isPaused: () => state.paused,
    isPlaying: () => state.playing,
  });
  return {
    state,
    stop,
    listeners,
    gesture(type = "click", props = {}) {
      listeners.get(type)?.({ type, isTrusted: true, ...props });
    },
  };
}
const settle = () => new Promise((resolve) => setImmediate(resolve));

test("blocked autoplay retries synchronously on a real tap and removes listeners after success", async () => {
  const player = fixture();
  assert.equal(player.state.calls, 1, "try immediately on opening");
  await settle();
  player.gesture("click", { isTrusted: false });
  assert.equal(player.state.calls, 1, "scripted clicks cannot unlock audio");
  player.gesture("touchend");
  assert.equal(player.state.calls, 2, "play inside the activation handler");
  player.gesture("click");
  assert.equal(
    player.state.calls,
    2,
    "touch-generated click cannot double play",
  );
  await settle();
  assert.equal(player.listeners.size, 0);
  player.gesture();
  assert.equal(player.state.calls, 2);
  player.stop();
});

test("keyboard activation retries, with no retries for typing, shortcuts or held keys", async () => {
  const player = fixture(["blocked", "blocked", "playing"]);
  await settle();
  for (const props of [
    { key: "a" },
    { key: "Enter", repeat: true },
    { key: "Enter", ctrlKey: true },
    { key: " ", metaKey: true },
    { key: "Enter", altKey: true },
  ])
    player.gesture("keydown", props);
  assert.equal(player.state.calls, 1);
  player.gesture("keydown", { key: "Enter" });
  assert.equal(player.state.calls, 2);
  await settle();
  player.gesture("keydown", { key: " " });
  assert.equal(player.state.calls, 3);
  await settle();
  assert.equal(player.listeners.size, 0);
  player.stop();
});

test("a saved pause wins over a pending gesture retry", async () => {
  const player = fixture();
  await settle();
  player.state.paused = true;
  player.gesture();
  assert.equal(player.state.calls, 1);
  assert.equal(player.listeners.size, 0);
  player.stop();
});

test("an initially paused visitor loads no music, and manual playback stops further retries", async () => {
  const paused = fixture([], { paused: true });
  assert.equal(paused.state.calls, 0);
  assert.equal(paused.listeners.size, 0);
  paused.stop();

  const player = fixture();
  await settle();
  player.state.playing = true;
  player.gesture();
  assert.equal(player.state.calls, 1, "manual playback is already running");
  assert.equal(player.listeners.size, 0);
  player.stop();
});

test("successful autoplay and media failure never retry on unrelated actions", async () => {
  for (const result of ["playing", "failed"]) {
    const player = fixture([result]);
    await settle();
    assert.equal(player.listeners.size, 0);
    player.gesture();
    assert.equal(player.state.calls, 1);
    player.stop();
  }
});

test("cleanup prevents retry and a late blocked result cannot restore listeners", async () => {
  let finish;
  const player = fixture([new Promise((resolve) => (finish = resolve))]);
  player.stop();
  assert.equal(player.listeners.size, 0);
  finish("blocked");
  await settle();
  player.gesture();
  assert.equal(player.state.calls, 1);
  assert.equal(player.listeners.size, 0);
});
