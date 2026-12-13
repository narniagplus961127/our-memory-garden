-- Keep the legacy revision valid while the previous deployment is still live.
-- New render keys use page identity/version plus the shared revisions below.
alter table garden_public_revision
  add column catalog_revision bigint not null default 1,
  add column navigation_revision bigint not null default 1,
  add column categories_revision bigint not null default 1;

-- Intermediate collection writes are not visible until their page's final
-- content update commits. Taking the global lock here inverted media lock order.
drop trigger garden_public_cache_changed on photo_grids;
drop trigger garden_public_cache_changed on photo_grid_entries;
drop trigger garden_public_cache_changed on garden_admin_list_order;
drop trigger garden_public_cache_changed on media_photos;
drop trigger garden_public_cache_changed on pages;

create function garden_public_page_changed() returns trigger language plpgsql as $$
declare changed boolean; listing_changed boolean; address_changed boolean;
begin
  -- Statement-level transition tables defer shared locks until ALL page/media
  -- row locks are acquired, including multi-page category cleanup statements.
  select bool_or(
      (to_jsonb(o)-array['updated_at','updated_by','version','metadata_version','edit_group_id','editor_session_id','edit_reason'])
      is distinct from
      (to_jsonb(n)-array['updated_at','updated_by','version','metadata_version','edit_group_id','editor_session_id','edit_reason'])),
    bool_or((o.title,o.slug,o.page_date,o.category_ids,o.cover_photo_id,o.sharing_description,o.created_at,o.visibility,o.deleted_at)
      is distinct from
      (n.title,n.slug,n.page_date,n.category_ids,n.cover_photo_id,n.sharing_description,n.created_at,n.visibility,n.deleted_at)),
    bool_or(coalesce(o.visibility='public' and o.deleted_at is null,false)
      is distinct from coalesce(n.visibility='public' and n.deleted_at is null,false)
      or o.slug is distinct from n.slug)
    into changed,listing_changed,address_changed
    from old_public_rows o full join new_public_rows n using(id)
    where (o.visibility='public' and o.deleted_at is null) or (n.visibility='public' and n.deleted_at is null);
  if not coalesce(changed,false) then return null; end if;
  update garden_public_revision set revision=revision+1,
    catalog_revision=catalog_revision+listing_changed::int,
    navigation_revision=navigation_revision+address_changed::int where singleton;
  return null;
end;
$$;
create trigger garden_public_page_changed after update on pages
referencing old table as old_public_rows new table as new_public_rows
for each statement execute function garden_public_page_changed();

create function garden_public_page_membership_changed() returns trigger language plpgsql as $$
declare changed boolean;
begin
  if TG_OP='INSERT' then
    select exists(select 1 from new_public_rows where visibility='public' and deleted_at is null) into changed;
  else
    select exists(select 1 from old_public_rows where visibility='public' and deleted_at is null) into changed;
  end if;
  if changed then
    update garden_public_revision set revision=revision+1,catalog_revision=catalog_revision+1,
      navigation_revision=navigation_revision+1 where singleton;
  end if;
  return null;
end;
$$;
create trigger garden_public_pages_created after insert on pages
referencing new table as new_public_rows for each statement execute function garden_public_page_membership_changed();
create trigger garden_public_pages_removed after delete on pages
referencing old table as old_public_rows for each statement execute function garden_public_page_membership_changed();

create or replace function garden_bump_public_revision() returns trigger language plpgsql as $$
begin
  update garden_public_revision set revision=revision+1,
    catalog_revision=catalog_revision+1,
    navigation_revision=navigation_revision+1,
    categories_revision=categories_revision+case when TG_TABLE_NAME='page_categories' then 1 else 0 end
    where singleton;
  return null;
end;
$$;

create function garden_public_media_changed() returns trigger language plpgsql as $$
declare changed boolean;
begin
  if TG_OP='UPDATE' then
    select exists(select 1 from old_public_media o join new_public_media n using(id)
      where (o.status,o.display_key,o.width,o.height) is distinct from (n.status,n.display_key,n.width,n.height)
      and exists(select 1 from garden_media_usages u where u.photo_id=o.id
        and u.visibility='public' and not u.deleted and not u.history)) into changed;
  else
    select exists(select 1 from old_public_media o join garden_media_usages u on u.photo_id=o.id
      where u.visibility='public' and not u.deleted and not u.history) into changed;
  end if;
  if changed then
    update garden_public_revision set revision=revision+1,catalog_revision=catalog_revision+1 where singleton;
  end if;
  return null;
end;
$$;
create trigger garden_public_media_changed after update on media_photos
referencing old table as old_public_media new table as new_public_media
for each statement execute function garden_public_media_changed();
create trigger garden_public_media_removed after delete on media_photos
referencing old table as old_public_media
for each statement execute function garden_public_media_changed();

-- Raw TRUNCATE remains an invalidation boundary, including admin SQL operations.
create trigger garden_public_pages_truncated after truncate on pages
for each statement execute function garden_bump_public_revision();
create trigger garden_public_media_truncated after truncate on media_photos
for each statement execute function garden_bump_public_revision();
create trigger garden_public_grids_truncated after truncate on photo_grids
for each statement execute function garden_bump_public_revision();
create trigger garden_public_entries_truncated after truncate on photo_grid_entries
for each statement execute function garden_bump_public_revision();
revoke all on function garden_public_page_changed(),garden_public_page_membership_changed(),garden_public_media_changed() from public;
