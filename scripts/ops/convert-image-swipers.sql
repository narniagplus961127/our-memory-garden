-- Session-local conversion helpers. Run inside a transaction, create the audit
-- table first, and verify counts/versions/metadata/History before committing.
-- This installs no persistent function and does not convert mixed-content slides.
create temporary table image_swiper_conversion_audit (
  page_id uuid not null,
  block_id text not null,
  grid_id uuid not null,
  old_block jsonb not null,
  new_block jsonb not null,
  photos integer not null,
  primary key (page_id, block_id)
) on commit drop;

create or replace function pg_temp.convert_image_swipers(node jsonb, page uuid, reverse_change boolean default false)
returns jsonb language plpgsql as $$
declare
  result jsonb;
  child jsonb;
  setting jsonb;
  slides jsonb;
  old jsonb;
  replacement jsonb;
  grid uuid;
  key text;
  found_photos integer;
begin
  if jsonb_typeof(node) = 'array' then
    result := '[]'::jsonb;
    for child in select value from jsonb_array_elements(node) loop
      result := result || jsonb_build_array(pg_temp.convert_image_swipers(child,page,reverse_change));
    end loop;
    return result;
  end if;
  if jsonb_typeof(node) <> 'object' then return node; end if;
  if reverse_change and node->>'type' = 'PhotoSwiper' then
    select old_block,new_block into old,replacement from image_swiper_conversion_audit
      where page_id=page and block_id=node->'props'->>'id';
    if found then
      if node <> replacement then raise exception 'Converted block changed unexpectedly'; end if;
      return old;
    end if;
  end if;
  if not reverse_change and node->>'type' = 'Swiper' then
    setting := node->'props';
    slides := coalesce(setting->'content','[]'::jsonb);
    if jsonb_array_length(slides)>0 and not exists (
      select 1 from jsonb_array_elements(slides) image where image->>'type' is distinct from 'Image'
    ) then
      if coalesce((setting->>'slidesPerView')::int,3)>4
        or coalesce((setting->>'mobileSlidesPerView')::int,1)>2
        or exists (select 1 from jsonb_array_elements(slides) image where
          coalesce(image->'props'->>'fit','cover') <> 'cover'
          or coalesce(image->'props'->>'width','inset') <> 'inset'
          or regexp_replace(coalesce(image->'props'->>'captionRich',''),'<[^>]*>|\s|&nbsp;','','g')<>''
          or exists(select 1 from jsonb_object_keys(image->'props') k
            where k not in ('id','photoId','alt','caption','captionRich','fit','width')))
      then raise exception 'Unsupported image-specific settings; no changes committed'; end if;
      perform p.id from media_photos p where p.status='ready' and p.id in
        (select (image->'props'->>'photoId')::uuid from jsonb_array_elements(slides) image)
        order by p.id for share;
      get diagnostics found_photos = row_count;
      if found_photos <> (select count(distinct image->'props'->>'photoId') from jsonb_array_elements(slides) image)
      then raise exception 'Photo unavailable; no changes committed'; end if;
      grid := gen_random_uuid();
      insert into photo_grids(id,page_id,block_id) values(grid,page,setting->>'id');
      insert into photo_grid_entries(grid_id,entry_id,photo_id,position,alt,caption,first_revision)
        select grid,gen_random_uuid(),(image->'props'->>'photoId')::uuid,position,
          coalesce(image->'props'->>'alt',''),coalesce(image->'props'->>'caption',''),1
        from jsonb_array_elements(slides) with ordinality item(image,position);
      replacement := jsonb_build_object('type','PhotoSwiper','props',
        (setting - array['content','slidesPerView','mobileSlidesPerView','gap']) || jsonb_build_object(
          'gridId',grid,'gridRevision',1,
          'swiperDesktop',coalesce((setting->>'slidesPerView')::int,3),
          'swiperMobile',coalesce((setting->>'mobileSlidesPerView')::int,1),
          'photoGap',case setting->>'gap' when 'compact' then 8 when 'spacious' then 28 else 16 end,
          'photoRadius',0,'photoAnimation','fade-in','swiperShape','photo',
          'swiperArrows',true,'swiperDots',true,'swiperAutoplay',false,
          'swiperInterval',5,'swiperLoop',false,'swiperZoom',true));
      insert into image_swiper_conversion_audit values(page,setting->>'id',grid,node,replacement,jsonb_array_length(slides));
      return replacement;
    end if;
  end if;
  result := '{}'::jsonb;
  for key,child in select * from jsonb_each(node) loop
    result := result || jsonb_build_object(key,pg_temp.convert_image_swipers(child,page,reverse_change));
  end loop;
  return result;
end $$;
