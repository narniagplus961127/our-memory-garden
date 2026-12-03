-- Saved-template content operation; does not modify existing pages or schema.
-- Target: Our Memory Garden / production / garden.
-- Review the version/hash guard and retain the original template snapshot first.
-- Image placeholders become empty Photo Swiper collections, ready for batch selection.
do $conversion$
declare
  original page_templates%rowtype;
  saved page_templates%rowtype;
  replacement jsonb;
  restored jsonb;
begin
  select * into strict original from page_templates
    where id='36e7f634-b18b-406e-b8fe-6473b0c2fdc4' for update;
  if original.version <> 25 or md5(original.content::text) <> 'cc8cb49f4052954a7349c51c5a30f9ee'
  then raise exception 'Template changed; inspect the current template before converting'; end if;
  replacement := original.content;
  replacement := jsonb_set(replacement,'{content,3,props,content,0,props,right,0}','{"type":"PhotoSwiper","props":{"id":"Swiper-1edc4ce7-a65e-41d3-a8c0-b2db3a90564f","swiperDesktop":1,"swiperMobile":1,"photoGap":16,"photoRadius":0,"photoAnimation":"fade-in","swiperShape":"photo","swiperArrows":true,"swiperDots":true,"swiperAutoplay":false,"swiperInterval":5,"swiperLoop":false,"swiperZoom":true}}'::jsonb);
  replacement := jsonb_set(replacement,'{content,5,props,content,0,props,left,0}','{"type":"PhotoSwiper","props":{"id":"Swiper-4e619664-e4f5-43dd-88ca-998db03032ad","swiperDesktop":1,"swiperMobile":1,"photoGap":16,"photoRadius":0,"photoAnimation":"fade-in","swiperShape":"photo","swiperArrows":true,"swiperDots":true,"swiperAutoplay":false,"swiperInterval":5,"swiperLoop":false,"swiperZoom":true}}'::jsonb);
  restored := replacement;
  restored := jsonb_set(restored,'{content,3,props,content,0,props,right,0}',original.content #> '{content,3,props,content,0,props,right,0}');
  restored := jsonb_set(restored,'{content,5,props,content,0,props,left,0}',original.content #> '{content,5,props,content,0,props,left,0}');
  if restored is distinct from original.content
    or jsonb_array_length(jsonb_path_query_array(replacement,'strict $.** ? (@.type == "Swiper")')) <> 0
    or jsonb_array_length(jsonb_path_query_array(replacement,'strict $.** ? (@.type == "PhotoSwiper")')) <> 2
  then raise exception 'Unexpected conversion scope'; end if;
  update page_templates set content=replacement,version=version+1,updated_at=now()
    where id=original.id and version=original.version returning * into strict saved;
  if saved.version <> 26 or saved.content is distinct from replacement
    or (to_jsonb(saved)-array['content','version','updated_at'])
       is distinct from (to_jsonb(original)-array['content','version','updated_at'])
  then raise exception 'Template preservation check failed'; end if;
end
$conversion$;
