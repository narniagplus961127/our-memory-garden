"use client";
import { type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { isPublicMusicPath } from "@/lib/music";
import { LayoutDashboard, LogIn, X } from "lucide-react";
import { Button } from "./ui/button";
import { useMenuHistory } from "./use-menu-history";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet";
export function PublicMenu({
  children,
  administrator = false,
}: {
  children: ReactNode;
  administrator?: boolean;
}) {
  const { open, onOpenChange, closeMenu } = useMenuHistory();
  const router = useRouter();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="website-menu-trigger"
          aria-label="Open website menu"
        >
          <span className="website-menu-icon" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className="website-menu-trigger-label" aria-hidden="true">
            Menu
          </span>
        </Button>
      </SheetTrigger>
      <SheetContent
        className="website-menu"
        overlayClassName="website-menu-overlay"
        showCloseButton={false}
        aria-describedby={undefined}
        onEscapeKeyDown={(event) => {
          if (!(event.target instanceof Element)) return;
          let item = event.target.closest(".has-submenu");
          while (item) {
            const trigger = item.querySelector<HTMLButtonElement>(
              ":scope > .submenu-toggle[aria-expanded='true']",
            );
            if (trigger) {
              event.preventDefault();
              trigger.focus({ preventScroll: true });
              trigger.click();
              return;
            }
            item = item.parentElement?.closest(".has-submenu") ?? null;
          }
        }}
      >
        <SheetClose className="website-menu-close" aria-label="Close menu">
          <X aria-hidden="true" />
        </SheetClose>
        <div className="website-menu-body">
          <div className="website-menu-content">
            <header className="website-menu-header">
              <div className="website-menu-heading">
                <img
                  className="website-menu-seedling"
                  src="/brand/seedlings.svg"
                  alt=""
                  width={40}
                  height={40}
                />
                <SheetTitle>Explore the garden</SheetTitle>
                <span className="website-menu-divider" aria-hidden="true" />
              </div>
            </header>
            <nav
              aria-label="Main navigation"
              onClick={(event) => {
                if (
                  event.defaultPrevented ||
                  !(event.target instanceof Element)
                )
                  return;
                const link = event.target.closest<HTMLAnchorElement>("a");
                if (!link) return;
                if (
                  !event.metaKey &&
                  !event.ctrlKey &&
                  !event.shiftKey &&
                  !event.altKey &&
                  (!link.target || link.target === "_self")
                ) {
                  event.preventDefault();
                  const destination = new URL(link.href);
                  closeMenu(() => {
                    if (
                      destination.origin === location.origin &&
                      isPublicMusicPath(destination.pathname)
                    )
                      router.push(
                        destination.pathname +
                          destination.search +
                          destination.hash,
                      );
                    else window.location.assign(link.href);
                  });
                } else closeMenu();
              }}
            >
              {children}
              <a
                className="website-menu-account-link"
                href={administrator ? "/admin" : "/login"}
              >
                {administrator ? (
                  <LayoutDashboard aria-hidden="true" size={18} />
                ) : (
                  <LogIn aria-hidden="true" size={18} />
                )}
                {administrator ? "Garden dashboard" : "Administrator sign in"}
              </a>
            </nav>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
