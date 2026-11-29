# 129 — Open the current menu branch and close with Back

Status: resolved

Automatically expand the ancestors of the current internal page when opening the public menu, retaining manual disclosure control. Browser/phone Back should close the menu before leaving the page. Preserve explicit close, Escape, ordinary links, new-tab links and normal browser history without duplicate entries. Verify desktop/mobile and deploy under standing authorization.

## Answer

The menu opens every ancestor of the current internal link, including nested branches, and scrolls the current leaf into view. Manual collapse remains available; reopening the menu restores the current branch. A pathname change remounts the branch state.

Added a small menu history hook that owns a same-URL history entry while the dialog is open, preserving the router's existing state. Back closes the menu, Forward reopens it, and refresh restores an open menu. Explicit close and Escape consume that temporary entry. Ordinary same-tab links wait for consumption before navigating, so Back returns directly to the source page. New-tab and modified link clicks retain their native browser handling.

## Verification

Desktop/mobile navigation and long-menu checks passed. Expanded the existing navigation scenario to cover Back/Forward, close without duplicate stops, Escape/focus return, a new-tab destination, same-tab navigation with Back, two nested current ancestors and manual collapse/reopen. Reran both navigation projects with refresh-open/Back/Forward assertions; both passed. Prettier, production build and TypeScript passed. React review confirmed derived ancestor data, stable hook ordering, listener cleanup and no new network requests. No database or saved navigation changes.
