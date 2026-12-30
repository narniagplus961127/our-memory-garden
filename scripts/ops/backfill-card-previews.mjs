import postgres from "postgres";
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import {
  hasStoredCardPreviews,
  legacyCardThumbnailWidth,
  photoCardKey,
  photoCardWidths,
} from "../../src/lib/media.ts";
import {
  makeCardPreview,
  photoVariantKey,
} from "../../src/lib/server/photo-variants.ts";

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const ids = [
  ...new Set(
    args
      .filter((arg) => arg.startsWith("--photo-id="))
      .map((arg) => arg.slice(11)),
  ),
];
if (
  args.some((arg) => arg !== "--apply" && !arg.startsWith("--photo-id=")) ||
  ids.length < 1 ||
  ids.length > 12 ||
  ids.some((id) => !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id))
)
  throw new Error(
    "Specify one to twelve cover photos with --photo-id; add --apply to write.",
  );

const connection = process.env.DATABASE_URL;
if (!connection) throw new Error("DATABASE_URL is required.");
const sql = postgres(connection, {
  max: 1,
  ssl: new URL(connection).hostname === "127.0.0.1" ? false : "require",
});
const client = new S3Client({
  forcePathStyle: true,
  requestChecksumCalculation: "WHEN_REQUIRED",
  region: process.env.AWS_REGION || "ap-southeast-1",
  endpoint: process.env.AWS_ENDPOINT_URL_S3,
});
const bucket =
  process.env.MEDIA_DISPLAY_BUCKET ||
  process.env.GARDEN_DISPLAY_BUCKET ||
  "garden-display";

try {
  for (const id of ids) {
    const result = await sql.begin(async (tx) => {
      // Hold the row while writing so photo deletion cannot race the backfill.
      if (apply) await tx`set local lock_timeout = '3s'`;
      const [photo] = await tx`
        select p.display_key, p.width, p.thumbnails_ready, p.card_preview_display_key
        from media_photos p
        where p.id = ${id} and p.status = 'ready'
          and exists (select 1 from pages where cover_photo_id = p.id
            and visibility = 'public' and deleted_at is null)
        ${apply ? tx`for update of p` : tx``}`;
      if (!photo) return { status: "not-current-public-cover" };
      const displayKey = photo.display_key;
      if (
        hasStoredCardPreviews(displayKey) ||
        photo.card_preview_display_key === displayKey
      )
        return { status: "already-stored" };
      if (!apply) return { status: "eligible" };

      let outputBytes = 0;
      const inputs = new Map();
      for (const width of photoCardWidths) {
        const thumbnailWidth = legacyCardThumbnailWidth(photo, width);
        const key = thumbnailWidth
          ? photoVariantKey(displayKey, thumbnailWidth)
          : displayKey;
        if (!inputs.has(key)) {
          const object = await client.send(
            new GetObjectCommand({ Bucket: bucket, Key: key }),
            { abortSignal: AbortSignal.timeout(15000) },
          );
          if (
            !object.Body ||
            !object.ContentLength ||
            object.ContentLength > 16 * 1024 * 1024
          ) {
            object.Body?.destroy();
            throw new Error("Unexpected optimized photo size.");
          }
          inputs.set(key, await object.Body.transformToByteArray());
        }
        const preview = await makeCardPreview(inputs.get(key), width);
        await client.send(
          new PutObjectCommand({
            Bucket: bucket,
            Key: photoCardKey(displayKey, width),
            Body: preview,
            ContentType: "image/webp",
            CacheControl: "private, no-store",
          }),
          { abortSignal: AbortSignal.timeout(15000) },
        );
        outputBytes += preview.length;
      }
      await tx`update media_photos set card_preview_display_key = ${displayKey}
        where id = ${id}`;
      return { status: "stored", outputBytes };
    });
    console.log(JSON.stringify({ id, ...result }));
  }
} finally {
  await sql.end();
  client.destroy();
}
