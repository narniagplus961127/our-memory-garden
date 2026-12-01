import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { prepareMusicTrack } from "../../src/lib/music.ts";

test("returning to the garden plays the newly selected song without restarting an unchanged track", async () => {
  const window = new Window({ url: "https://garden.test/" });
  try {
    const audio = window.document.createElement("audio");
    assert.equal(audio.getAttribute("src"), null);
    prepareMusicTrack(audio, "original-song");
    assert.equal(
      audio.getAttribute("src"),
      "/api/music/audio?track=original-song",
    );
    audio.currentTime = 42;
    let sourceChanges = 0;
    const observer = new window.MutationObserver((records) => {
      sourceChanges += records.length;
    });
    observer.observe(audio, { attributes: true, attributeFilter: ["src"] });
    prepareMusicTrack(audio, "original-song");
    await window.happyDOM.waitUntilComplete();
    assert.equal(sourceChanges, 0, "Unchanged song must not reload");
    assert.equal(audio.currentTime, 42);
    prepareMusicTrack(audio, "replacement-song");
    await window.happyDOM.waitUntilComplete();
    assert.equal(
      audio.getAttribute("src"),
      "/api/music/audio?track=replacement-song",
    );
    assert.equal(sourceChanges, 1);
    observer.disconnect();
  } finally {
    await window.happyDOM.close();
  }
});
