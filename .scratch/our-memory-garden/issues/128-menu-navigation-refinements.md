# 128 — Improve menu navigation clarity and balance

Status: resolved

Implement all five approved refinements: a leaf marking the current page, lighter and indented child signs, a compact mobile title, a subtle whole-sign hover lift, and vertical balance for short menus with accessible scrolling for long menus. Preserve link/disclosure behaviour and reduced-motion support. Verify and deploy.

## Answer

Internal menu links matching the current pathname now carry `aria-current="page"` and a small pixel leaf. The comparison ignores query/hash and trailing slashes without treating external links as local pages. Child signs use a slightly lighter wood finish, extra indentation and the existing smaller text/height. Mobile uses a 32px seedling, 12px garden name and 26px title.

The title and signs share a single scroll area: automatic vertical margins centre short content, while overflow starts at the top and scrolls naturally. Close remains outside this area and visible. Fine-pointer hover lifts the wood, label and disclosure icon 3px together while leaving their clickable areas stationary. Reduced-motion mode disables the lift.

## Verification

Four existing desktop/mobile browser checks passed, covering active-page semantics, external child links, disclosure-first parent navigation, smaller child signs, long-menu scrolling, visible close control, Escape and focus return. The new child assertion was moved after disclosure so the test waits for an accessible visible link. Visually checked desktop and 320px mobile. Browser motion assertions confirmed sign/label translate `0px -3px`, stable link hit area and no translation under reduced motion. Prettier, production build and TypeScript passed. React review confirmed derived route state, unchanged hook ordering and no new fetching or listeners. No stored navigation or database changes.
