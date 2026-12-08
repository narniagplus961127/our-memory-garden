# Improve homepage loading from Lighthouse report

Status: claimed
Type: task

## Scope

- Target the reported 88 performance score, 1.4s LCP and 210ms TBT: discover the leading image sooner, improve image sizing and defer unused viewer code.
- Preserve page layout, photo-grid settings, media privacy, upload persistence and the mounted music/header shell.
- Compare delivered assets and regression checks, build, deploy and verify public interactions. Report audit limitations honestly; Google PageSpeed API returned quota-exceeded on the baseline attempt.

## Answer

- Split editor field controls from the shared block markup. Public rendering retains the same rich-text extensions and slot definitions, without importing photo settings, framing controls, inline-editing bridges or Puck editor hooks. Editor and public markup come from one renderer factory.
- Identify only an actual leading image (or leading section background). Preload its responsive sources before content resolution, render it eagerly with high priority and async decoding, and bypass the hero/ancestor section fade. Other images remain lazy and other animation settings are retained. No saved content is changed.
- Load the zoom viewer only on demand, with an accessible loading dialog and existing close/focus-return controls. Custom embed drag registration imports editor code only inside editing mode.

## Evidence before deployment

- Public homepage baseline: 22 initial script files, 1,656,809 decoded bytes; locally gzip-estimated total 498,613 bytes. The largest 556,118-byte script contains Puck/Tiptap/ProseMirror editor code. Baseline JSON is in ignored `work/home-assets-before.json`.
- Banner already serves WebP variants: 320px 10,502 bytes; 640px 34,758 bytes; 1280px 115,716 bytes. Avoided generating or bulk rewriting stored photos.
- 16 focused public shell/loading/navigation/music/framing/rendering checks passed, plus 4 additional photo collection/client/swiper checks. Production build and changed-file formatting passed.
- Compared the optimized renderer against the pre-change implementation from merge 55b5a45: fixture markup matches apart from intended async image decoding. Permanent checks cover rich styles, resolved dates, image framing, nested slots, grid/swiper settings, and one responsive eager hero.
- Local browser: editor loads and Image settings retain framing, spacing, destination and photo controls. Photo viewer loads on first opening; zoom, close, focus return and gallery next-photo work. No captured console errors. Hero has eager/high/async attributes, matching responsive preload, opacity 1 and no hero/ancestor fade.

## Limitations

- PageSpeed API baseline was blocked by Google's shared quota. No new Lighthouse score is claimed until a completed audit is available.
- Gzip sizes are comparable estimates, not Vercel billing bytes or measured TBT. The failed local production-mode request returned an auth guard error and is excluded from comparisons; browser verification used the supported local development fixture.
- Kept browser compatibility polyfills and the pixel font; no synthetic speed delays or styling shortcuts to inflate the score. No new deployment gates, paid services, production data writes or bulk photo reads.
