import { PutObjectCommand, type S3Client } from "@aws-sdk/client-s3";
import sharp from "sharp";

export const photoDisplayEdge = 2048;
export const photoDisplayQuality = 80;
export const photoThumbnailQuality = 74;

export async function makeCardPreview(
  source: Uint8Array,
  requestedWidth: 320 | 480 | 640,
) {
  const meta = await sharp(source).metadata();
  if (!meta.width || !meta.height)
    throw new Error("Invalid preview dimensions");
  // Bound BOTH dimensions before cover-cropping. Sharp's withoutEnlargement
  // alone can otherwise change the output aspect ratio for smaller originals.
  const edge = Math.min(requestedWidth, meta.width, (meta.height * 4) / 3);
  const width =
    edge >= 4 ? Math.floor(edge / 4) * 4 : Math.max(1, Math.floor(edge));
  const height = Math.max(1, Math.round((width * 3) / 4));
  if (meta.width === width && meta.height === height)
    return Buffer.from(source);
  return sharp(source)
    .resize({
      width,
      height,
      fit: "cover",
      position: "centre",
      withoutEnlargement: true,
    })
    .webp({ quality: photoThumbnailQuality })
    .toBuffer();
}

export function photoVariantKey(displayKey: string, width: number) {
  return `${displayKey}.w${width}.v1.webp`;
}

export async function writePhotoVariants(
  storage: S3Client,
  bucket: string,
  displayKey: string,
  source: Uint8Array,
  displayWidth: number,
  widths: readonly number[],
) {
  for (const width of widths) {
    if (width >= displayWidth) break;
    const data = await sharp(source)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: photoThumbnailQuality })
      .toBuffer();
    await storage.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: photoVariantKey(displayKey, width),
        Body: data,
        ContentType: "image/webp",
        CacheControl: "private, no-store",
      }),
    );
  }
}
