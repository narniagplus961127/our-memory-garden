-- Both independent photo blocks use the existing versioned collection store.
-- Preserve grid handling while including swiper photos in usage/access checks.
create or replace function garden_grid_refs(document jsonb)
returns table(grid_id uuid, revision integer)
language sql immutable parallel safe as $$
  select (item->>'gridId')::uuid, (item->>'gridRevision')::integer
  from jsonb_path_query(document, 'strict $.** ? (@.type == "PhotoGrid" || @.type == "PhotoSwiper").props') item
  where item->>'gridId' ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and item->>'gridRevision' ~ '^[1-9][0-9]{0,8}$'
$$;
revoke all on function garden_grid_refs(jsonb) from public;
