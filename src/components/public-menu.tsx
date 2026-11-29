"use client";
import { useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet";
export function PublicMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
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
                  width={48}
                  height={48}
                />
                <span className="website-menu-eyebrow">Our Memory Garden</span>
                <SheetTitle>Explore the garden</SheetTitle>
              </div>
            </header>
            <nav
              aria-label="Main navigation"
              onClick={(event) => {
                if (
                  !event.defaultPrevented &&
                  event.target instanceof Element &&
                  event.target.closest("a")
                )
                  setOpen(false);
              }}
            >
              {children}
            </nav>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
