-- Transactional revision: changes become visible with their content, including
-- SQL-console edits. A sequence would expose the new key before COMMIT.
create table garden_public_revision (
  singleton boolean primary key default true check (singleton),
  revision bigint not null default 1
);
insert into garden_public_revision(singleton) values (true);
revoke all on garden_public_revision from public;

create function garden_bump_public_revision() returns trigger language plpgsql as $$
begin
  update garden_public_revision set revision=revision+1 where singleton;
  return null;
end;
$$;

do $$
declare relation text;
begin
  foreach relation in array array[
    'pages','garden_settings','page_categories','garden_navigation',
    'garden_admin_list_order','photo_grids','photo_grid_entries','media_photos'
  ] loop
    execute format('create trigger garden_public_cache_changed after insert or update or delete or truncate on %I for each statement execute function garden_bump_public_revision()',relation);
  end loop;
end;
$$;
