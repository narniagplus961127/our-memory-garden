import "server-only";
import { createHash } from "node:crypto";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
  type GetObjectCommandOutput,
} from "@aws-sdk/client-s3";
import sharp, { type OutputInfo } from "sharp";
import type { Photo, PhotoUsage } from "../media";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { database } from "./db";
import { publicPhotoReference } from "./media-cdn";
import { RequestError } from "./http";
import {
  MAX_PHOTO_BYTES,
  photoLibraryPageSize,
  photoVariantWidths,
  photoCardWidths,
  newPhotoDisplayKey,
  hasStoredCardPreviews,
  legacyCardThumbnailWidth,
  photoCardKey,
  type PhotoLibraryPage,
  type PhotoListItem,
  type PhotoVariantWidth,
  type PhotoCardKind,
} from "../media";
import {
  photoVariantKey,
  writePhotoVariants,
  photoDisplayEdge,
  photoDisplayQuality,
  makeCardPreview,
} from "./photo-variants";
import type { Administrator } from "./pages";
import { PhotoByteCache } from "./photo-byte-cache";
import { emptyMediaFilters, type MediaFilters } from "../media-filters";
import { photoMetadata } from "../photo-metadata";
import { readByteRange } from "../byte-range";
export const originalsBucket = () =>
  process.env.MEDIA_ORIGINALS_BUCKET ||
  process.env.GARDEN_ORIGINALS_BUCKET ||
  "garden-originals";
export const displayBucket = () =>
  process.env.MEDIA_DISPLAY_BUCKET ||
  process.env.GARDEN_DISPLAY_BUCKET ||
  "garden-display";
let client: S3Client | undefined;
export const storage = () =>
  (client ??= new S3Client({
    forcePathStyle: true,
    requestChecksumCalculation: "WHEN_REQUIRED",
    region: process.env.AWS_REGION || "ap-southeast-1",
    endpoint: process.env.AWS_ENDPOINT_URL_S3,
  }));
export async function initiatePhoto(
  admin: Administrator,
  body: Record<string, unknown>,
) {
  if (
    body.sha256 !== undefined &&
    (typeof body.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(body.sha256))
  )
    throw new RequestError(400, "Invalid photo fingerprint.");
  if (
    body.forceDuplicate !== undefined &&
    typeof body.forceDuplicate !== "boolean"
  )
    throw new RequestError(400, "Invalid duplicate choice.");
  if (body.reuseId !== undefined) {
    if (
      typeof body.reuseId !== "string" ||
      !validId.test(body.reuseId) ||
      !body.sha256 ||
      !Number.isSafeInteger(body.size)
    )
      throw new RequestError(400, "Choose an identical existing photo.");
    const [photo] =
      await database()`select id from media_photos where id=${body.reuseId} and status='ready' and original_sha256=${body.sha256 as string} and original_bytes=${Number(body.size)}`;
    if (!photo)
      throw new RequestError(
        409,
        "The existing photo is no longer available. Retry to check or upload the file.",
      );
    return { id: String(photo.id), reused: true as const };
  }
  if (
    typeof body.name !== "string" ||
    !body.name.trim() ||
    body.name.length > 200 ||
    !Number.isSafeInteger(body.size) ||
    Number(body.size) < 1
  )
    throw new RequestError(400, "Choose a photo with a name and size.");
  if (Number(body.size) > MAX_PHOTO_BYTES)
    throw new RequestError(413, "Photos must be 25 MB or smaller.");
  if (!["image/jpeg", "image/png", "image/webp"].includes(String(body.type)))
    throw new RequestError(400, "Choose a JPEG, PNG or WebP photo.");
  if (body.sha256 && !body.forceDuplicate) {
    const [duplicate] =
      await database()`select id,name from media_photos where status='ready' and original_sha256=${body.sha256 as string} and original_bytes=${Number(body.size)} order by created_at,id limit 1`;
    if (duplicate)
      return {
        duplicate: { id: String(duplicate.id), name: String(duplicate.name) },
      };
  }
  const id = crypto.randomUUID(),
    staging = "staging/" + crypto.randomUUID();
  const uploadUrl = await getSignedUrl(
    storage(),
    new PutObjectCommand({
      Bucket: originalsBucket(),
      Key: staging,
      ContentType: String(body.type),
      ContentLength: Number(body.size),
    }),
    { expiresIn: 900 },
  );
  await database()`insert into media_photos(id,name,expected_bytes,staging_key,original_key,display_key,created_by) values(${id},${body.name.trim()},${Number(body.size)},${staging},${id + "/original"},${newPhotoDisplayKey(id)},${admin.id})`;
  return { id, uploadUrl, expiresIn: 900 };
}
const validId = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
function pageUsages(rows: PhotoUsage[]): PhotoUsage[] {
  const pages = new Map<string, PhotoUsage>();
  for (const usage of rows) {
    const current = pages.get(usage.id);
    if (!current) pages.set(usage.id, usage);
    else if (current.history && !usage.history) pages.set(usage.id, usage);
  }
  return [...pages.values()];
}
export async function photoUsages(id: string): Promise<PhotoUsage[]> {
  const rows =
    await database()`select page_id as id,title,visibility,deleted,history from garden_media_usages where photo_id=${id} and not history order by title`;
  return pageUsages(rows as unknown as PhotoUsage[]);
}
export async function getPhoto(id: string): Promise<Photo | null> {
  if (!validId.test(id)) return null;
  const rows =
    await database()`select id,name,labels,metadata_version as "metadataVersion",width,height,original_bytes,display_bytes,(status='deleting') as "deletionPending",deletion_error as "deletionError" from media_photos where id=${id} and status in ('ready','deleting')`;
  if (!rows[0]) return null;
  const usages = await photoUsages(id);
  return {
    ...rows[0],
    usages,
    publiclyAccessible: usages.some(
      (u) => u.visibility === "public" && !u.deleted && !u.history,
    ),
  } as Photo;
}
export async function updatePhotoMetadata(
  id: string,
  body: Record<string, unknown>,
) {
  if (!validId.test(id)) throw new RequestError(404, "Photo not found.");
  const next = photoMetadata(body.name, body.labels);
  if (
    !next ||
    !Number.isSafeInteger(body.metadataVersion) ||
    Number(body.metadataVersion) < 0 ||
    Object.keys(body).some(
      (key) => !["name", "labels", "metadataVersion"].includes(key),
    )
  )
    throw new RequestError(
      400,
      "Enter a photo name up to 200 characters and up to 20 labels of 40 characters each.",
    );
  await database().begin(async (sql) => {
    const [current] =
      await sql`select name,labels,metadata_version,status from media_photos where id=${id} for update`;
    if (!current) throw new RequestError(404, "Photo not found.");
    if (current.status !== "ready")
      throw new RequestError(
        409,
        "This photo is not ready for editing. Finish or review its deletion first.",
      );
    // A retry after a lost response must not repeat a write or create a conflict.
    if (
      current.name === next.name &&
      JSON.stringify(current.labels) === JSON.stringify(next.labels)
    )
      return;
    if (current.metadata_version !== body.metadataVersion)
      throw new RequestError(
        409,
        "Photo details changed elsewhere. Your entries are kept. Reload the saved details before editing again.",
      );
    await sql`update media_photos set name=${next.name},labels=${sql.array(next.labels)},metadata_version=metadata_version+1 where id=${id}`;
  });
  const saved = await getPhoto(id);
  if (!saved) throw new RequestError(404, "Photo no longer available.");
  return saved;
}
export async function listPhotos(): Promise<Photo[]> {
  const [photos, usages] = await Promise.all([
    database()<
      Omit<Photo, "usages" | "publiclyAccessible">[]
    >`select id,name,labels,metadata_version as "metadataVersion",width,height,original_bytes,display_bytes,(status='deleting') as "deletionPending",deletion_error as "deletionError" from media_photos where status in ('ready','deleting') order by created_at desc`,
    database()<
      (PhotoUsage & { photo_id: string })[]
    >`select page_id as id,title,visibility,deleted,history,photo_id from garden_media_usages where not history order by title`,
  ]);
  const byPhoto = new Map<string, PhotoUsage[]>();
  for (const { photo_id, ...usage } of usages) {
    const group = byPhoto.get(photo_id) ?? [];
    group.push(usage);
    byPhoto.set(photo_id, group);
  }
  return photos.map((photo) => {
    const references = pageUsages(byPhoto.get(photo.id) ?? []);
    return {
      ...photo,
      usages: references,
      publiclyAccessible: references.some(
        (u) => u.visibility === "public" && !u.deleted && !u.history,
      ),
    };
  });
}
function readLibraryCursor(cursor: string | null) {
  if (cursor === null) return null;
  const [timestamp, id, extra] = cursor.split("/");
  const date = new Date(timestamp);
  if (
    extra !== undefined ||
    !/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z$/.test(
      timestamp,
    ) ||
    !validId.test(id ?? "") ||
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 19) !== timestamp.slice(0, 19)
  )
    throw new RequestError(400, "Invalid photo page.");
  return { timestamp, id };
}

export async function listPhotoLibraryPage(
  search: string,
  after: string | null,
  filters: MediaFilters = emptyMediaFilters,
): Promise<PhotoLibraryPage> {
  const cursor = readLibraryCursor(after);
  const sql = database();
  // Bind timestamps as text so the driver does not round PostgreSQL microseconds.
  const rows = await sql<(PhotoListItem & { cursorTime: string })[]>`
    with batch as materialized (
      select p.id, p.name, p.labels, p.width, p.status, p.created_at
      from media_photos p
      where p.status in ('ready','deleting')
        ${photoFilterSql(filters)}
        ${cursor ? sql`and (p.created_at, p.id) < (${cursor.timestamp}::text::timestamptz, ${cursor.id}::uuid)` : sql``}
        ${
          search
            ? sql`and (
          ${photoSearchSql(search)} or p.id in (
            select photo_id from garden_media_usages
            where not history and strpos(lower(title), lower(${search})) > 0
          )
        )`
            : sql``
        }
      order by p.created_at desc, p.id desc
      limit ${photoLibraryPageSize + 1}
    ), usages as (
      select photo_id, count(distinct page_id)::int as page_count,
        bool_or(visibility='public' and not deleted) as is_public
      from garden_media_usages
      where not history and photo_id in (select id from batch)
      group by photo_id
    )
    select b.id, b.name, b.labels, b.width, b.status='deleting' as "deletionPending",
      b.created_at as "uploadedAt",
      coalesce(u.page_count, 0) as "usageCount",
      coalesce(u.is_public, false) as "publiclyAccessible",
      to_char(b.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "cursorTime"
    from batch b left join usages u on u.photo_id=b.id
    order by b.created_at desc, b.id desc
  `;
  const page = rows.slice(0, photoLibraryPageSize);
  const last = page.at(-1);
  return {
    photos: page.map(({ cursorTime, ...photo }) => photo),
    nextCursor:
      rows.length > photoLibraryPageSize && last
        ? last.cursorTime + "/" + last.id
        : null,
  };
}
export async function listGridPickerPhotos(
  query: string,
  offset: number,
  limit: number,
  filters: MediaFilters = emptyMediaFilters,
) {
  const sql = database();
  return database()<
    import("../photo-grid").GridPickerPhoto[]
  >`select p.id as "photoId",p.name,p.width,p.height from media_photos p where p.status='ready'
    ${photoFilterSql(filters)}
    and ${photoSearchSql(query)}
    order by created_at desc,id limit ${limit} offset ${offset}`;
}
function photoSearchSql(query: string) {
  const sql = database();
  return query
    ? sql`(strpos(lower(p.name),lower(${query}))>0 or exists(select 1 from unnest(p.labels) label where strpos(lower(label),lower(${query}))>0))`
    : sql`true`;
}
function photoFilterSql(filters: MediaFilters) {
  const sql = database();
  const used = sql`exists(select 1 from garden_media_usages m where m.photo_id=p.id and not m.history)`;
  const isPublic = sql`exists(select 1 from garden_media_usages m where m.photo_id=p.id and not m.history and not m.deleted and m.visibility='public')`;
  return sql`
    ${filters.from ? sql`and p.created_at >= ${filters.from}::date::timestamp at time zone 'UTC'` : sql``}
    ${filters.to ? sql`and p.created_at < (${filters.to}::date + 1)::timestamp at time zone 'UTC'` : sql``}
    ${filters.pageId ? sql`and exists(select 1 from garden_media_usages m where m.photo_id=p.id and m.page_id=${filters.pageId}::uuid and not m.history)` : sql``}
    ${filters.usage === "unused" ? sql`and not ${used}` : filters.usage === "used" ? sql`and ${used}` : filters.usage === "public" ? sql`and ${isPublic}` : filters.usage === "private" ? sql`and not ${isPublic}` : sql``}`;
}
export async function mediaPageOptions(search: string) {
  return database()`select p.id,p.title from pages p where p.deleted_at is null
    and strpos(lower(p.title),lower(${search}))>0
    and exists(select 1 from garden_media_usages u where u.page_id=p.id and not u.history)
    order by lower(p.title),p.id limit 25`;
}
async function boundedOriginal(key: string, expected: number) {
  const object = await storage().send(
    new GetObjectCommand({ Bucket: originalsBucket(), Key: key }),
  );
  if (
    !object.Body ||
    !object.ContentLength ||
    object.ContentLength > MAX_PHOTO_BYTES ||
    object.ContentLength !== expected
  ) {
    await object.Body?.transformToWebStream().cancel();
    throw new RequestError(
      400,
      "The uploaded size does not match. Please upload the photo again.",
    );
  }
  const chunks: Uint8Array[] = [];
  let length = 0;
  for await (const chunk of object.Body as AsyncIterable<Uint8Array>) {
    length += chunk.length;
    if (length > MAX_PHOTO_BYTES)
      throw new RequestError(413, "Photos must be 25 MB or smaller.");
    chunks.push(chunk);
  }
  if (length !== expected)
    throw new RequestError(400, "The upload is incomplete. Please try again.");
  return Buffer.concat(chunks);
}
export async function completePhoto(id: string): Promise<Photo> {
  if (!validId.test(id)) throw new RequestError(404, "Photo not found.");
  const stagingKey = await database().begin(async (sql) => {
    const rows =
      await sql`select * from media_photos where id=${id} for update`;
    const photo = rows[0];
    if (!photo) throw new RequestError(404, "Photo not found.");
    if (photo.status === "ready") return String(photo.staging_key);
    if (photo.status === "deleting")
      throw new RequestError(
        409,
        "This photo has an unfinished deletion. Retry deletion from its details.",
      );
    if (new Date(photo.expires_at).getTime() < Date.now())
      throw new RequestError(
        410,
        "This upload expired. Choose the photo again.",
      );
    let bytes: Buffer;
    try {
      bytes = await boundedOriginal(photo.staging_key, photo.expected_bytes);
    } catch (error) {
      if (error instanceof RequestError) throw error;
      throw new RequestError(
        409,
        "The upload is not available yet. Please try again.",
      );
    }
    let display: { data: Buffer; info: OutputInfo };
    let format: string;
    try {
      const image = sharp(bytes, {
        limitInputPixels: 40000000,
        failOn: "warning",
      });
      const meta = await image.metadata();
      if (
        !meta.format ||
        !["jpeg", "png", "webp"].includes(meta.format) ||
        (meta.pages ?? 1) > 1
      )
        throw new Error("Unsupported image");
      format = meta.format;
      display = await image
        .rotate()
        .resize({
          width: photoDisplayEdge,
          height: photoDisplayEdge,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: photoDisplayQuality })
        .toBuffer({ resolveWithObject: true });
    } catch {
      throw new RequestError(
        400,
        "Use a valid, still JPEG, PNG or WebP photo up to 40 megapixels.",
      );
    }
    await storage().send(
      new PutObjectCommand({
        Bucket: originalsBucket(),
        Key: photo.original_key,
        Body: bytes,
        ContentType: "image/" + format,
        CacheControl: "private, no-store",
      }),
    );
    await storage().send(
      new PutObjectCommand({
        Bucket: displayBucket(),
        Key: photo.display_key,
        Body: display.data,
        ContentType: "image/webp",
        CacheControl: "private, no-store",
      }),
    );
    await writePhotoVariants(
      storage(),
      displayBucket(),
      photo.display_key,
      bytes,
      display.info.width,
      photoVariantWidths,
    );
    if (hasStoredCardPreviews(photo.display_key)) {
      for (const width of photoCardWidths) {
        const preview = await makeCardPreview(display.data, width);
        await storage().send(
          new PutObjectCommand({
            Bucket: displayBucket(),
            Key: photoCardKey(photo.display_key, width),
            Body: preview,
            ContentType: "image/webp",
            CacheControl: "private, no-store",
          }),
        );
      }
    }
    const fingerprint = createHash("sha256").update(bytes).digest("hex");
    await sql`update media_photos set status='ready',thumbnails_ready=true,original_sha256=${fingerprint},original_bytes=${bytes.length},display_bytes=${display.data.length},width=${display.info.width},height=${display.info.height},original_type=${"image/" + format} where id=${id}`;
    return String(photo.staging_key);
  });
  // A replay can only change the disposable staging key, never these server-written keys.
  await storage()
    .send(
      new DeleteObjectCommand({
        Bucket: originalsBucket(),
        Key: stagingKey,
      }),
    )
    .catch(() => {});
  const photo = await getPhoto(id);
  if (!photo) throw new RequestError(404, "Photo not found.");
  return photo;
}
const optimizedPhotoBytes = new PhotoByteCache();
export async function photoResponse(
  id: string,
  kind: "display" | "original" | PhotoVariantWidth | PhotoCardKind,
  administrator: () => Promise<Administrator | null>,
  ifNoneMatch: string | null,
  headOnly = false,
  resume: { range?: string | null; ifRange?: string | null } = {},
): Promise<Response> {
  if (!validId.test(id)) throw new RequestError(404, "Photo not found.");
  // Public display requests never need a managed-session round trip. Originals
  // and private copies still validate the administrator on every request.
  const originalAdmin = kind === "original" ? await administrator() : null;
  if (kind === "original" && !originalAdmin)
    throw new RequestError(404, "Photo not found.");
  const sql = database();
  const [photo] = await sql<
    {
      id: string;
      original_key: string;
      display_key: string;
      original_type: string;
      original_bytes: number;
      width: number;
      thumbnails_ready: boolean;
      card_preview_display_key: string | null;
      publicly_accessible: boolean;
    }[]
  >`
    select p.id, p.original_key, p.display_key, p.original_type, p.original_bytes, p.width, p.thumbnails_ready, p.card_preview_display_key,
      ${kind === "original" ? sql`false` : publicPhotoReference(sql, id)} as publicly_accessible
    from media_photos p where p.id=${id} and p.status='ready'`;
  if (!photo) throw new RequestError(404, "Photo not found.");
  if (!photo.publicly_accessible && !originalAdmin && !(await administrator()))
    throw new RequestError(404, "Photo not found.");

  const cardWidth =
    kind === "card-320"
      ? 320
      : kind === "card-480"
        ? 480
        : kind === "card-640"
          ? 640
          : null;
  const uploadedWithCards = hasStoredCardPreviews(photo.display_key);
  const storedCard =
    cardWidth &&
    (uploadedWithCards || photo.card_preview_display_key === photo.display_key)
      ? photoCardKey(photo.display_key, cardWidth)
      : undefined;
  const variantWidth =
    cardWidth && !uploadedWithCards
      ? legacyCardThumbnailWidth(photo, cardWidth)
      : typeof kind === "number" && photo.thumbnails_ready && photo.width > kind
        ? kind
        : undefined;
  const headers = new Headers({
    "Content-Type": kind === "original" ? photo.original_type : "image/webp",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  });
  if (kind !== "original") {
    // Display bytes are immutable for a ready photo. Check live access
    // before validating the browser copy, including administrator-only thumbnails.
    // Preserve existing browser tags for untouched copies. Only replacement
    // display keys get a revision, avoiding a library-wide re-download.
    const revision =
      photo.display_key === photo.id + "/display.webp"
        ? ""
        : "-" +
          createHash("sha256")
            .update(photo.display_key)
            .digest("hex")
            .slice(0, 12);
    // Legacy backfills use the same source as on-demand crops.
    const cardVersion = uploadedWithCards ? "-v2" : "-v1";
    const etag = `"garden-display-v1-${photo.id}${revision}${cardWidth ? "-card-" + cardWidth + cardVersion : variantWidth ? "-w" + variantWidth : ""}"`;
    headers.set("ETag", etag);
    headers.set("Cache-Control", "private, no-cache");
    if (!photo.publicly_accessible) headers.set("Vary", "Cookie");
    if (
      ifNoneMatch?.split(",").some((entry) => {
        const tag = entry.trim();
        return tag === "*" || tag.replace(/^W\//, "") === etag;
      })
    )
      return new Response(null, { status: 304, headers });
  }
  if (kind === "original")
    headers.set(
      "Content-Disposition",
      `attachment; filename="original-${photo.id}.${photo.original_type.split("/")[1]}"`,
    );
  const bucket = kind === "original" ? originalsBucket() : displayBucket();
  const key =
    kind === "original"
      ? photo.original_key
      : variantWidth
        ? photoVariantKey(photo.display_key, variantWidth)
        : photo.display_key;
  if (kind === "original") {
    const etag = `"garden-original-v1-${photo.id}"`;
    headers.set("ETag", etag);
    headers.set("Accept-Ranges", "bytes");
    headers.set("Vary", "Cookie");
    const range =
      !headOnly && (!resume.ifRange || resume.ifRange.trim() === etag)
        ? readByteRange(resume.range ?? null, photo.original_bytes)
        : null;
    if (range === "unsatisfiable") {
      headers.set("Content-Range", `bytes */${photo.original_bytes}`);
      headers.set("Content-Length", "0");
      return new Response(null, { status: 416, headers });
    }
    if (range) {
      const length = range.end - range.start + 1;
      const contentRange = `bytes ${range.start}-${range.end}/${photo.original_bytes}`;
      const partial = await storage().send(
        new GetObjectCommand({
          Bucket: bucket,
          Key: key,
          Range: `bytes=${range.start}-${range.end}`,
        }),
      );
      if (
        !partial.Body ||
        partial.ContentLength !== length ||
        partial.ContentRange !== contentRange
      ) {
        await partial.Body?.transformToWebStream().cancel();
        throw new RequestError(
          502,
          "Could not resume the photo download. Retry downloading the original.",
        );
      }
      headers.set("Content-Range", contentRange);
      headers.set("Content-Length", String(length));
      return new Response(partial.Body.transformToWebStream(), {
        status: 206,
        headers,
      });
    }
  }
  const sourceKey = bucket + "/" + key;
  const cacheKey = storedCard
    ? bucket + "/" + storedCard
    : sourceKey + (cardWidth ? ".card-" + cardWidth + ".v1" : "");
  const cached =
    kind !== "original" ? optimizedPhotoBytes.get(cacheKey) : undefined;
  if (cached) {
    headers.set("Content-Length", String(cached.byteLength));
    return new Response(headOnly ? null : new Uint8Array(cached), { headers });
  }
  if (headOnly) {
    // A crop's size is unknown until requested; HEAD must not transform/read it.
    if (cardWidth) return new Response(null, { headers });
    try {
      const object = await storage().send(
        new HeadObjectCommand({ Bucket: bucket, Key: key }),
      );
      if (object.ContentLength !== undefined)
        headers.set("Content-Length", String(object.ContentLength));
      return new Response(null, { headers });
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "$metadata" in error &&
        (error.$metadata as { httpStatusCode?: number })?.httpStatusCode === 404
      )
        throw new RequestError(404, "Photo not found.");
      throw error;
    }
  }
  if (cardWidth) {
    const bytes = await optimizedPhotoBytes.getOrLoad(cacheKey, async () => {
      if (storedCard) {
        try {
          const object = await storage().send(
            new GetObjectCommand({ Bucket: bucket, Key: storedCard }),
          );
          if (object.Body) return object.Body.transformToByteArray();
        } catch (error) {
          // Recover from a missing derivative using its existing source.
          if (
            (error as { $metadata?: { httpStatusCode?: number } })?.$metadata
              ?.httpStatusCode !== 404
          )
            throw error;
        }
      }
      const source = await optimizedPhotoBytes.getOrLoad(
        sourceKey,
        async () => {
          const object = await storage().send(
            new GetObjectCommand({ Bucket: bucket, Key: key }),
          );
          if (!object.Body) throw new RequestError(404, "Photo not found.");
          return object.Body.transformToByteArray();
        },
      );
      if (!source) throw new RequestError(502, "Could not load photo preview.");
      return makeCardPreview(source, cardWidth);
    });
    if (!bytes) throw new RequestError(502, "Could not load photo preview.");
    headers.set("Content-Length", String(bytes.byteLength));
    return new Response(new Uint8Array(bytes), { headers });
  }
  let object: GetObjectCommandOutput | undefined;
  if (kind !== "original") {
    const bytes = await optimizedPhotoBytes.getOrLoad(cacheKey, async () => {
      object = await storage().send(
        new GetObjectCommand({ Bucket: bucket, Key: key }),
      );
      if (!object.Body) throw new RequestError(404, "Photo not found.");
      if (
        object.ContentLength !== undefined &&
        object.ContentLength > 0 &&
        object.ContentLength <= optimizedPhotoBytes.maxEntryBytes
      )
        return object.Body.transformToByteArray();
      // Large/unknown-length bodies stay streamed. Only this request owns this
      // object; other waiters perform their own read instead of sharing a stream.
      return undefined;
    });
    if (bytes) {
      headers.set("Content-Length", String(bytes.byteLength));
      return new Response(new Uint8Array(bytes), { headers });
    }
  }
  object ??= await storage().send(
    new GetObjectCommand({ Bucket: bucket, Key: key }),
  );
  if (!object.Body) throw new RequestError(404, "Photo not found.");
  if (object.ContentLength !== undefined)
    headers.set("Content-Length", String(object.ContentLength));
  return new Response(object.Body.transformToWebStream(), { headers });
}
import type { PageData } from "../pages";
export async function validatePhotoReferences(content: PageData) {
  const invalid =
    await database()`select reference.id from garden_photo_ids(${database().json(content)}) reference(id) left join media_photos photo on photo.id=reference.id and photo.status='ready' where photo.id is null limit 1`;
  if (invalid.length)
    throw new RequestError(
      400,
      "Choose a ready photo from the shared library.",
    );
}

export async function deletePhoto(id: string) {
  if (!validId.test(id)) throw new RequestError(404, "Photo not found.");
  const photo = await database().begin(async (sql) => {
    const rows =
      await sql`select * from media_photos where id=${id} and status in ('ready','deleting') for update`;
    if (!rows[0]) throw new RequestError(404, "Photo not found.");
    const usages =
      await sql`select page_id from garden_media_usages where photo_id=${id} and not history limit 1`;
    if (usages.length)
      throw new RequestError(
        409,
        "This photo is in use. Remove it from current pages and covers before deleting it.",
      );
    const pins =
      await sql`select i.source_photo_id from garden_export_items i join garden_exports e on e.id=i.export_id where i.photo_id=${id} and e.expires_at>now() limit 1`;
    if (pins.length)
      throw new RequestError(
        409,
        "A temporary archive still reserves this photo. Try again after the archive expires.",
      );
    await sql`update media_photos set status='deleting',deletion_error=null where id=${id}`;
    return rows[0];
  });
  try {
    // Each operation is idempotent; keep the tombstone if either object fails.
    for (const [Bucket, Key] of [
      [originalsBucket(), photo.original_key],
      [displayBucket(), photo.display_key],
      ...photoVariantWidths
        .filter((width) => width < photo.width)
        .map((width) => [
          displayBucket(),
          photoVariantKey(photo.display_key, width),
        ]),
      // Include partial legacy backfills after a failed write.
      ...photoCardWidths.map((width) => [
        displayBucket(),
        photoCardKey(photo.display_key, width),
      ]),
      [originalsBucket(), photo.staging_key],
    ]) {
      await storage().send(new DeleteObjectCommand({ Bucket, Key }));
    }
    await database()`delete from media_photos where id=${id} and status='deleting'`;
  } catch {
    await database()`update media_photos set deletion_error='Storage deletion was incomplete. Retry to finish removing this photo.' where id=${id}`;
    throw new RequestError(
      503,
      "Storage deletion was incomplete. Retry to finish removing this photo.",
    );
  }
  return { deleted: true };
}
