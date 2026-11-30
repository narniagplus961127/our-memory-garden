create table garden_music_tracks (
  id uuid primary key,
  name text not null check (length(name) between 1 and 200),
  bytes integer not null check (bytes between 1 and 15728640),
  status text not null default 'uploading' check (status in ('uploading','ready')),
  expected_version integer not null,
  created_by text not null references garden_administrators(user_id),
  created_at timestamptz not null default now()
);

create table garden_music_settings (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default false,
  title text not null default '告白氣球 — 周杰倫' check (length(title) between 1 and 200),
  volume real not null default 0.2 check (volume between 0 and 1),
  track_id uuid references garden_music_tracks(id),
  version integer not null default 0,
  check (not enabled or track_id is not null)
);
insert into garden_music_settings(singleton) values (true);
revoke all on garden_music_tracks, garden_music_settings from public;
