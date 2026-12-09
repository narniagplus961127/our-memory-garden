# Fusion Pixel

The source font is the 12 px proportional Simplified Chinese variant of [Fusion Pixel Font](https://github.com/TakWolf/fusion-pixel-font), official release **2026.11.10**, distributed under SIL Open Font License 1.1. The original `fusion-pixel.woff2` is retained unmodified as the reproducible source.

Source archive: `fusion-pixel-font-12px-proportional-otf.woff2-v2026.11.10.zip` from the project's GitHub release. `OFL.txt` and all upstream licence notices included in that archive are retained alongside the font.

## Character-based loading

`fusion-pixel-latin.woff2` contains the original Latin-1 characters and is the only font preloaded by `next/font/local`. All remaining characters use the locally hosted `Garden Pixel Extras` fallback, with non-overlapping Unicode ranges in `subsets.css`. The browser downloads only subsets used by actual text, including Chinese text entered in the editor. This is not a subset of current page content: all source characters remain available for future pages. Glyph advances and vertical metrics are unchanged; explicit editor font choices still take precedence.

Modified binaries use the family `Garden Pixel Subset`; copyright and upstream licence notices are retained. Files in `public/fonts/garden-pixel` have content hashes in their names and immutable cache headers. The source binary is not referenced by page CSS and is not shipped to browsers.

## Rebuild and verify

Use Python with `pip install -r scripts/font-requirements.txt`, then run `python scripts/build-pixel-font.py`. Generated binaries, CSS and `subsets.json` are committed; deployment does not need Python. `python scripts/build-pixel-font.py --check` verifies complete non-overlapping character coverage, advance widths, vertical metrics, source hash and output sizes. Remove obsolete hashed files only after confirming no CSS references them.
