export const MAX_MUSIC_BYTES = 15 * 1024 * 1024;
export type MusicSettings = {
  enabled: boolean;
  title: string;
  volume: number;
  trackId: string | null;
  version: number;
  filename?: string | null;
};

export function isPublicMusicPath(path: string) {
  return path === "/" || /^\/(garden|category|c|p)(\/|$)/.test(path);
}

export function prepareMusicTrack(audio: HTMLAudioElement, trackId: string) {
  const source = "/api/music/audio?track=" + trackId;
  if (audio.getAttribute("src") !== source) audio.src = source;
}

export function isMp3Header(bytes: Uint8Array) {
  return (
    bytes.length >= 3 &&
    ((bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) ||
      (bytes[0] === 0xff &&
        (bytes[1] & 0xe0) === 0xe0 &&
        (bytes[1] & 0x06) !== 0 &&
        (bytes[2] & 0xf0) !== 0xf0))
  );
}
