set local lock_timeout = '3s';

alter table media_photos add column card_preview_display_key text;
