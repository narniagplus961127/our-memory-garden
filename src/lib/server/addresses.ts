import "server-only";
import { database } from "./db";
import { RequestError } from "./http";
import type { Administrator } from "./pages";
import type { GardenPage } from "../pages";
import { validSlug } from "../page-address";
import type { PublicPageMetadata } from "./discovery";
export { validSlug } from "../page-address";
export async function changeAddress(
  id: string,
  slug: unknown,
  expectedSlug: unknown,
  _admin: Administrator,
) {
  if (!validSlug(slug) || typeof expectedSlug !== "string")
    throw new RequestError(
      400,
      "Use lowercase letters, numbers and single hyphens for the page address.",
    );
  if (!/^[0-9a-f-]{36}$/i.test(id))
    throw new RequestError(404, "Page not found.");
  try {
    const rows = await database()<
      GardenPage[]
    >`update pages set slug=${slug} where id=${id} and slug=${expectedSlug} and deleted_at is null returning *`;
    if (!rows[0])
      throw new RequestError(
        409,
        "The page address changed elsewhere. Reload before changing it again.",
      );
    return JSON.parse(JSON.stringify(rows[0]));
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "23505"
    )
      throw new RequestError(
        409,
        "This page address is already in use. Choose another.",
      );
    throw error;
  }
}
export async function getPageBySlug(slug: string, admin: Administrator | null) {
  if (!validSlug(slug)) return null;
  const rows = await database()<
    GardenPage[]
  >`select pages.*, exists(select 1 from garden_settings where homepage_id=pages.id) as is_homepage from pages where slug=${slug} and deleted_at is null and (${Boolean(admin)} or visibility='public') limit 1`;
  return rows[0] ? (JSON.parse(JSON.stringify(rows[0])) as GardenPage) : null;
}

export async function getPublicPageMetadata(slug: string) {
  if (!validSlug(slug)) return null;
  const [page] = await database()<PublicPageMetadata[]>`
    select id,slug,title,visibility,deleted_at,sharing_title,sharing_description,
      sharing_cover_photo_id,cover_photo_id,allow_indexing,
      exists(select 1 from garden_settings where homepage_id=pages.id) as is_homepage
    from pages where slug=${slug} and visibility='public' and deleted_at is null limit 1`;
  return page ?? null;
}

export async function getVisiblePageAddress(
  id: string,
  admin: Administrator | null,
) {
  if (!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(id))
    return null;
  const [page] = await database()<{ slug: string }[]>`
    select slug from pages where id=${id} and deleted_at is null
      and (${Boolean(admin)} or visibility='public') limit 1`;
  return page ?? null;
}
