// Targeted display-only optimisation. Default: metadata dry run, no photo reads.
import postgres from "postgres";
import sharp from "sharp";
import { writeFile } from "node:fs/promises";
import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import {
  photoDisplayEdge,
  photoDisplayQuality,
  writePhotoVariants,
  photoVariantKey,
} from "../../src/lib/server/photo-variants.ts";

const apply = process.argv.includes("--apply");
const measure = apply || process.argv.includes("--measure");
const ids = process.argv
  .filter((arg) => arg.startsWith("--photo-id="))
  .map((arg) => arg.slice(11));
if (ids.length > 5 || ids.some((id) => !/^[0-9a-f-]{36}$/i.test(id)))
  throw Error("Choose at most five photo IDs.");
if (apply && ids.length === 0)
  throw Error("Apply requires the measured --photo-id values.");
const sql = postgres(process.env.DATABASE_URL, {
  max: 1,
  ssl:
    new URL(process.env.DATABASE_URL).hostname === "127.0.0.1"
      ? false
      : "require",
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
const widths = [320, 640, 1280];
const previews = [];
try {
  const rows = await sql`
    select p.id,p.display_key,p.display_bytes,p.width,p.height from media_photos p
    where p.status='ready' and p.display_bytes>200000 and p.display_key not like '%lean-v2%'
      and p.display_key not like '%/display-cards-v1.webp'
      and exists(select 1 from garden_media_usages u where u.photo_id=p.id and u.visibility='public' and not u.deleted and not u.history)
      ${ids.length ? sql`and p.id in ${sql(ids)}` : sql``}
    order by p.display_bytes desc,p.id limit 3`;
  for (const row of rows) {
    if (!measure) {
      console.log(
        JSON.stringify({
          id: row.id,
          displayBytes: row.display_bytes,
          width: row.width,
          height: row.height,
        }),
      );
      continue;
    }
    const source = await client.send(
      new GetObjectCommand({ Bucket: bucket, Key: row.display_key }),
    );
    if (
      !source.Body ||
      !source.ContentLength ||
      source.ContentLength > 15 * 1024 * 1024
    )
      throw Error("Unexpected display copy size.");
    const bytes = await source.Body.transformToByteArray();
    const { data, info } = await sharp(bytes)
      .rotate()
      .resize({
        width: photoDisplayEdge,
        height: photoDisplayEdge,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: photoDisplayQuality })
      .toBuffer({ resolveWithObject: true });
    const saving = 1 - data.length / bytes.length;
    if (process.argv.includes("--preview")) {
      for (const [column, buffer] of [bytes, data].entries())
        previews.push({
          input: await sharp(buffer)
            .resize(480, 340, { fit: "contain", background: "#faf9f3" })
            .webp()
            .toBuffer(),
          left: column * 480,
          top: Math.floor(previews.length / 2) * 340,
        });
    }
    const report = {
      id: row.id,
      before: bytes.length,
      after: data.length,
      savingPercent: Math.round(saving * 100),
      width: info.width,
      height: info.height,
      applied: false,
    };
    if (apply && saving >= 0.15) {
      const key = row.id + "/display-lean-v2.webp";
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: data,
          ContentType: "image/webp",
          CacheControl: "private, no-store",
        }),
      );
      await writePhotoVariants(client, bucket, key, bytes, info.width, widths);
      const updated =
        await sql`update media_photos set display_key=${key},display_bytes=${data.length},width=${info.width},height=${info.height},thumbnails_ready=true where id=${row.id} and status='ready' and display_key=${row.display_key} returning id`;
      report.applied = updated.length === 1;
      if (!report.applied)
        for (const obsolete of [
          key,
          ...widths
            .filter((w) => w < info.width)
            .map((w) => photoVariantKey(key, w)),
        ])
          await client.send(
            new DeleteObjectCommand({ Bucket: bucket, Key: obsolete }),
          );
    }
    console.log(JSON.stringify(report));
  }
  if (previews.length)
    await writeFile(
      "work/display-optimisation-preview.webp",
      await sharp({
        create: {
          width: 960,
          height: Math.ceil(previews.length / 2) * 340,
          channels: 3,
          background: "#faf9f3",
        },
      })
        .composite(previews)
        .webp({ quality: 90 })
        .toBuffer(),
    );
} finally {
  await sql.end();
  client.destroy();
}
