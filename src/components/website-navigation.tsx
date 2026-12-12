"use client";
import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  LayoutDashboard,
  LogIn,
} from "lucide-react";
import type { PublicMenuItem } from "@/lib/destinations";
import { PublicSignOut } from "./public-sign-out";

function isCurrentLink(href: string, pathname: string) {
  return (
    href.startsWith("/") &&
    !href.startsWith("//") &&
    href.split(/[?#]/, 1)[0].replace(/\/+$/, "") ===
      pathname.replace(/\/+$/, "")
  );
}

function NavigationItem({
  item,
  items,
  pathname,
  currentAncestors,
}: {
  item: PublicMenuItem;
  items: PublicMenuItem[];
  pathname: string;
  currentAncestors: Set<string>;
}) {
  const [open, setOpen] = useState(currentAncestors.has(item.id)),
    id = useId();
  const row = useRef<HTMLLIElement>(null),
    toggle = useRef<HTMLButtonElement>(null);
  const children = items.filter((child) => child.parentId === item.id);
  const current = isCurrentLink(item.href, pathname);
  const sectionPath = item.href.split(/[?#]/, 1)[0].replace(/\/+$/, "");
  const inSection =
    !current &&
    sectionPath.startsWith("/") &&
    !sectionPath.startsWith("//") &&
    sectionPath.length > 0 &&
    pathname.startsWith(sectionPath + "/");
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!row.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  return (
    <li
      ref={row}
      className={children.length ? "has-submenu" : undefined}
      data-current-ancestor={currentAncestors.has(item.id) || undefined}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.defaultPrevented) return;
        if (event.key === "Escape" && open) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <a
        className="public-menu-action"
        href={item.href}
        aria-current={current ? "page" : undefined}
        data-active-section={inSection || undefined}
        target={item.openInNewTab ? "_blank" : undefined}
        rel={item.openInNewTab ? "noopener" : undefined}
        aria-description={item.openInNewTab ? "Opens in a new tab" : undefined}
        aria-expanded={children.length ? open : undefined}
        aria-controls={children.length ? id : undefined}
        onClick={(event) => {
          if (
            open ||
            !children.length ||
            event.metaKey ||
            event.ctrlKey ||
            event.altKey ||
            event.shiftKey
          )
            return;
          event.preventDefault();
          setOpen(true);
        }}
      >
        <span className="public-menu-label">{item.label}</span>
        {!children.length && (
          <ChevronRight className="public-menu-arrow" aria-hidden="true" />
        )}
      </a>
      {children.length > 0 && (
        <>
          <button
            ref={toggle}
            type="button"
            className="submenu-toggle"
            aria-label={"Submenu for " + item.label}
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen(!open)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setOpen(true);
                requestAnimationFrame(() =>
                  row.current
                    ?.querySelector<HTMLAnchorElement>(".public-submenu a")
                    ?.focus(),
                );
              }
            }}
          >
            <ChevronDown aria-hidden="true" />
          </button>
          <div
            id={id}
            className="public-submenu"
            data-open={open}
            inert={!open}
          >
            <div className="public-submenu-inner">
              <ul className="public-menu-items">
                {children.map((child) => (
                  <NavigationItem
                    key={child.id}
                    item={child}
                    items={items}
                    pathname={pathname}
                    currentAncestors={currentAncestors}
                  />
                ))}
              </ul>
            </div>
          </div>
        </>
      )}
    </li>
  );
}
export function WebsiteNavigation({
  items,
  administrator = false,
  accountId,
}: {
  items: PublicMenuItem[];
  administrator?: boolean;
  accountId?: string;
}) {
  const pathname = usePathname();
  const list = useRef<HTMLUListElement>(null);
  const byId = new Map(items.map((item) => [item.id, item]));
  const currentAncestors = new Set<string>();
  for (const item of items) {
    if (!isCurrentLink(item.href, pathname)) continue;
    let parentId = item.parentId;
    while (parentId && !currentAncestors.has(parentId)) {
      currentAncestors.add(parentId);
      parentId = byId.get(parentId)?.parentId ?? null;
    }
  }
  useEffect(() => {
    list.current
      ?.querySelector<HTMLElement>('[aria-current="page"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [pathname]);
  return (
    <>
      <ul key={pathname} ref={list} className="public-menu-items">
        {items
          .filter((item) => !item.parentId)
          .map((item) => (
            <NavigationItem
              key={item.id}
              item={item}
              items={items}
              pathname={pathname}
              currentAncestors={currentAncestors}
            />
          ))}
      </ul>
      <ul className="public-menu-account" aria-label="Account">
        <li>
          <a
            className="public-menu-action"
            href={administrator ? "/admin" : "/login"}
          >
            {administrator ? (
              <LayoutDashboard aria-hidden="true" />
            ) : (
              <LogIn aria-hidden="true" />
            )}
            <span>{administrator ? "Dashboard" : "Admin Sign In"}</span>
          </a>
        </li>
        {administrator && accountId && <PublicSignOut accountId={accountId} />}
      </ul>
    </>
  );
}
