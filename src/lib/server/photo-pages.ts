import "server-only";
import { validPageData, type PageBlock } from "../blocks";
import {
  categoryPath,
  uuid,
  validCategoryIds,
  sortedCategoryIds,
} from "../organization";
import { addressFromTitle } from "../page-address";
import type { PageTemplate } from "../page-templates";
import {
  photoPageTargets,
  preparePhotoPage,
  type PhotoPageChoices,
} from "../photo-page";
import { photoPageLimit } from "../media";
import { findPhotoGrid, photoGridRef } from "../photo-grid";
import { categories } from "./categories";
import { database } from "./db";
import { RequestError, pageTitle } from "./http";
import { savePhotoGridRefs } from "./photo-grids";
import type { Administrator } from "./pages";
import { applyAdminListOrder } from "../admin-list-order";
import { readAdminListOrder } from "./admin-list-order";

export async function photoPageChoices(): Promise<PhotoPageChoices> {
  const [templates, items, order] = await Promise.all([
    // The chooser needs collection IDs, not every template's editor document.
    database()<
      (Pick<PageTemplate, "id" | "name" | "version"> & {
        targets: PageBlock[];
      })[]
    >`
      select id,name,version,coalesce((select jsonb_agg(jsonb_build_object(
        'type',block->>'type','props',jsonb_build_object('id',block->'props'->>'id')))
        from jsonb_path_query(content,'strict $.** ? (@.type == "PhotoGrid" || @.type == "PhotoSwiper")') block),'[]'::jsonb) as targets
      from page_templates order by lower(name),id`,
    categories(),
    readAdminListOrder("templates"),
  ]);
  return {
    templates: [
      { id: "memory", name: "Memory page", version: 0, targets: [] },
      ...applyAdminListOrder(templates, order?.ids ?? []).map(
        ({ id, name, version, targets }) => ({
          id,
          name,
          version,
          targets: photoPageTargets({ root: { props: {} }, content: targets }),
        }),
      ),
    ],
    categories: items,
  };
}

export async function createPhotoPage(
  admin: Administrator,
  body: Record<string, unknown>,
) {
  const title = pageTitle(body.title);
  const {
    requestId: suppliedRequestId,
    templateId,
    templateVersion,
    targetBlockId,
    coverPhotoId,
  } = body;
  if (
    typeof suppliedRequestId !== "string" ||
    !uuid.test(suppliedRequestId) ||
    typeof templateId !== "string" ||
    (templateId !== "memory" && !uuid.test(templateId)) ||
    !Number.isSafeInteger(templateVersion) ||
    Number(templateVersion) < 0 ||
    typeof targetBlockId !== "string" ||
    typeof coverPhotoId !== "string" ||
    !uuid.test(coverPhotoId)
  )
    throw new RequestError(400, "Choose a template and banner photo.");
  const requestId = suppliedRequestId.toLowerCase();
  if (
    !Array.isArray(body.photoIds) ||
    !body.photoIds.length ||
    body.photoIds.length > photoPageLimit ||
    !body.photoIds.every((id) => typeof id === "string" && uuid.test(id))
  )
    throw new RequestError(
      400,
      `Select between 1 and ${photoPageLimit.toLocaleString("en")} photos.`,
    );
  const photoIds = body.photoIds.map((id: string) => id.toLowerCase());
  if (
    new Set(photoIds).size !== photoIds.length ||
    !photoIds.includes(coverPhotoId.toLowerCase())
  )
    throw new RequestError(
      400,
      "Choose a banner from the selected photos, without duplicates.",
    );
  if (!validCategoryIds(body.categoryIds))
    throw new RequestError(400, "Choose existing categories.");
  const categoryIds = sortedCategoryIds(body.categoryIds);
  const date = body.date;
  if (
    date !== null &&
    (typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      date < "0001-01-01" ||
      !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date)
  )
    throw new RequestError(400, "Choose a valid event date.");
  return database().begin(async (sql) => {
    await sql`select pg_advisory_xact_lock(hashtext(${"garden:photo-page:" + requestId}))`;
    const [existing] = await sql<
      { id: string; created_by: string; deleted_at: string | null }[]
    >`select id,created_by,deleted_at from pages where id=${requestId}`;
    if (existing) {
      if (existing.created_by !== admin.id || existing.deleted_at)
        throw new RequestError(
          409,
          "This creation request is no longer available. Close this window and try again.",
        );
      return { id: existing.id };
    }
    await sql`select pg_advisory_xact_lock(hashtext('garden:category-tree'))`;
    const items = await categories(sql);
    if (categoryIds.some((id) => !items.some((item) => item.id === id)))
      throw new RequestError(400, "Choose existing categories.");
    const assigned = sortedCategoryIds(
      categoryIds.flatMap((id) =>
        categoryPath(
          items.find((item) => item.id === id)!,
          items,
        ).map((item) => item.id),
      ),
    );
    const ready = await sql<
      { id: string }[]
    >`select id from media_photos where id=any(${photoIds}::uuid[]) and status='ready' order by id for share`;
    if (ready.length !== photoIds.length)
      throw new RequestError(
        409,
        "Some selected photos are no longer available. Close this window and review your selection.",
      );
    const template =
      templateId === "memory"
        ? { content: { root: { props: {} }, content: [] }, version: 0 }
        : (
            await sql<
              PageTemplate[]
            >`select content,version from page_templates where id=${templateId} for share`
          )[0];
    if (!template || template.version !== templateVersion)
      throw new RequestError(
        409,
        "This template changed or was removed. Reload choices and review the template again.",
      );
    if (
      ![
        "@new-grid",
        "@new-swiper",
        ...photoPageTargets(template.content).map(({ id }) => id),
      ].includes(targetBlockId)
    )
      throw new RequestError(
        400,
        "Choose where the selected photos should go.",
      );
    const prepared = preparePhotoPage(template.content, {
      title,
      hasDate: date !== null,
      coverPhotoId: coverPhotoId.toLowerCase(),
      targetBlockId,
    });
    if (!validPageData(prepared.content))
      throw new RequestError(
        400,
        "This template cannot be used for a photo page. Review it in the template editor.",
      );
    const base =
      addressFromTitle(title).slice(0, 88).replace(/-+$/, "") || "memory";
    // A short unique suffix avoids global slug locks and works with Chinese titles.
    const slug = `${base}-${requestId.replaceAll("-", "").slice(0, 10)}`;
    await sql`insert into pages(id,title,slug,visibility,content,page_date,category_ids,cover_photo_id,created_by,updated_by)
      values(${requestId},${title},${slug},'private',${sql.json(prepared.content)},${date},${assigned}::uuid[],${coverPhotoId},${admin.id},${admin.id})`;
    const content = await savePhotoGridRefs(
      sql,
      requestId,
      null,
      prepared.content,
    );
    const block = findPhotoGrid(content, prepared.targetId);
    const ref = block && photoGridRef(block);
    if (!ref) throw new Error("Missing initial photo collection");
    await sql`insert into photo_grid_entries(grid_id,entry_id,photo_id,position,first_revision)
      select ${ref.gridId},gen_random_uuid(),photo_id,position,1 from unnest(${photoIds}::uuid[]) with ordinality selected(photo_id,position)`;
    await sql`update pages set content=${sql.json(content)} where id=${requestId}`;
    return { id: requestId };
  });
}
