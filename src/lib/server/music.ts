import "server-only";
import {
  CopyObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { database } from "./db";
import { originalsBucket, storage } from "./media";
import { RequestError } from "./http";
import { isMp3Header, MAX_MUSIC_BYTES, type MusicSettings } from "../music";

const validId = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
const stagingKey = (id: string) => `music/staging/${id}.mp3`;
const readyKey = (id: string) => `music/ready/${id}.mp3`;

export async function musicSettings(): Promise<MusicSettings> {
  const [row] = await database()<
    MusicSettings[]
  >`select s.enabled,s.title,s.volume,s.track_id as "trackId",s.version,t.name as filename from garden_music_settings s left join garden_music_tracks t on t.id=s.track_id where s.singleton`;
  return row;
}

export async function saveMusic(body: Record<string, unknown>) {
  if (
    typeof body.enabled !== "boolean" ||
    typeof body.title !== "string" ||
    !body.title.trim() ||
    body.title.trim().length > 200 ||
    typeof body.volume !== "number" ||
    !Number.isFinite(body.volume) ||
    body.volume < 0 ||
    body.volume > 1 ||
    !Number.isSafeInteger(body.version)
  )
    throw new RequestError(
      400,
      "Enter a song title, volume and playback choice.",
    );
  const enabled = body.enabled,
    title = body.title.trim(),
    volume = body.volume;
  await database().begin(async (sql) => {
    const [settings] = await sql`
      select version,track_id,
        (enabled=${enabled} and title=${title} and volume=${volume}::real) as unchanged
      from garden_music_settings where singleton for update`;
    // A successful response may be lost. Repeating that save must not conflict
    // or create a second revision; different stale changes remain protected.
    if (settings.unchanged) return;
    if (settings.version !== body.version || (enabled && !settings.track_id))
      throw new RequestError(
        409,
        "Upload a song first, or reload settings if they changed elsewhere.",
      );
    await sql`update garden_music_settings set enabled=${enabled},title=${title},volume=${volume},version=version+1 where singleton`;
  });
  return musicSettings();
}

export async function initiateMusic(
  adminId: string,
  body: Record<string, unknown>,
) {
  if (
    typeof body.name !== "string" ||
    !body.name.trim() ||
    body.name.length > 200 ||
    !/\.mp3$/i.test(body.name) ||
    !Number.isSafeInteger(body.size) ||
    Number(body.size) < 10 ||
    Number(body.size) > MAX_MUSIC_BYTES ||
    !Number.isSafeInteger(body.version)
  )
    throw new RequestError(400, "Choose an MP3 file up to 15 MB.");
  const id = crypto.randomUUID(),
    name = body.name.trim();
  await database().begin(async (sql) => {
    const [settings] =
      await sql`select version from garden_music_settings where singleton for update`;
    if (settings.version !== body.version)
      throw new RequestError(
        409,
        "Music settings changed. Reload before uploading.",
      );
    const [{ count }] =
      await sql`select count(*)::int as count from garden_music_tracks where status='uploading' and created_by=${adminId} and created_at > now()-interval '15 minutes'`;
    if (count >= 5)
      throw new RequestError(
        429,
        "Finish the current uploads or wait 15 minutes before trying again.",
      );
    await sql`insert into garden_music_tracks(id,name,bytes,expected_version,created_by) values(${id},${name},${Number(body.size)},${Number(body.version)},${adminId})`;
  });
  const uploadUrl = await getSignedUrl(
    storage(),
    new PutObjectCommand({
      Bucket: originalsBucket(),
      Key: stagingKey(id),
      ContentType: "audio/mpeg",
      ContentLength: Number(body.size),
    }),
    { expiresIn: 900 },
  );
  return { id, uploadUrl };
}

export async function completeMusic(
  adminId: string,
  body: Record<string, unknown>,
) {
  if (typeof body.id !== "string" || !validId.test(body.id))
    throw new RequestError(400, "Choose an uploaded song.");
  const id = body.id;
  await database().begin(async (sql) => {
    const [settings] =
      await sql`select version,track_id from garden_music_settings where singleton for update`;
    if (settings.track_id === id) return; // Safe retry after a lost response.
    const [track] =
      await sql`select * from garden_music_tracks where id=${id} and created_by=${adminId} for update`;
    if (
      !track ||
      track.status !== "uploading" ||
      Date.now() - new Date(track.created_at).getTime() > 900_000
    )
      throw new RequestError(
        409,
        "This upload expired. Choose the file again.",
      );
    if (settings.version !== track.expected_version)
      throw new RequestError(
        409,
        "Music settings changed while uploading. Reload before trying again.",
      );
    const head = await storage().send(
      new HeadObjectCommand({ Bucket: originalsBucket(), Key: stagingKey(id) }),
    );
    if (head.ContentLength !== track.bytes || head.ContentType !== "audio/mpeg")
      throw new RequestError(
        400,
        "The uploaded file is incomplete or has an invalid type.",
      );
    const start = await storage().send(
      new GetObjectCommand({
        Bucket: originalsBucket(),
        Key: stagingKey(id),
        Range: "bytes=0-9",
        IfMatch: head.ETag,
      }),
    );
    if (!start.Body || !isMp3Header(await start.Body.transformToByteArray()))
      throw new RequestError(400, "This file is not an MP3 recording.");
    // A signed upload can be reused until expiry. Publish a separate immutable copy.
    await storage().send(
      new CopyObjectCommand({
        Bucket: originalsBucket(),
        Key: readyKey(id),
        CopySource: `${originalsBucket()}/${stagingKey(id)}`,
        CopySourceIfMatch: head.ETag,
        ContentType: "audio/mpeg",
        CacheControl: "private, max-age=3600",
        MetadataDirective: "REPLACE",
      }),
    );
    await sql`update garden_music_tracks set status='ready' where id=${id}`;
    await sql`update garden_music_settings set track_id=${id},version=version+1 where singleton`;
  });
  await storage()
    .send(
      new DeleteObjectCommand({
        Bucket: originalsBucket(),
        Key: stagingKey(id),
      }),
    )
    .catch(() => {});
  await pruneMusic().catch(() => {});
  return musicSettings();
}

async function pruneMusic() {
  const tracks =
    await database()`select id,status from garden_music_tracks where id not in (select track_id from garden_music_settings where track_id is not null) and (status='ready' or created_at < now()-interval '24 hours') limit 10`;
  for (const track of tracks) {
    const id = String(track.id);
    await storage().send(
      new DeleteObjectCommand({
        Bucket: originalsBucket(),
        Key: track.status === "ready" ? readyKey(id) : stagingKey(id),
      }),
    );
    await database()`delete from garden_music_tracks where id=${id} and id not in (select track_id from garden_music_settings where track_id is not null)`;
  }
}

export async function musicAudioUrl(id: string | null, administrator = false) {
  if (!id || !validId.test(id)) throw new RequestError(404, "Song not found.");
  const rows =
    await database()`select t.id from garden_music_settings s join garden_music_tracks t on t.id=s.track_id where s.singleton and t.status='ready' and t.id=${id} and (${administrator} or s.enabled)`;
  if (!rows.length) throw new RequestError(404, "Song not found.");
  return getSignedUrl(
    storage(),
    new GetObjectCommand({
      Bucket: originalsBucket(),
      Key: readyKey(id),
      ResponseContentType: "audio/mpeg",
    }),
    { expiresIn: 3600 },
  );
}
