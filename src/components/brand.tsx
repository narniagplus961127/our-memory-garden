import Link from "next/link";
import { PublicMenu } from "./public-menu";
import { AdminShortcuts } from "./admin-shortcuts";
import { WebsiteNavigation } from "./website-navigation";
import { MusicSlot } from "./music-slot";
export function Brand({ newTab = false }: { newTab?: boolean }) {
  return (
    <Link
      className="brand"
      href="/"
      target={newTab ? "_blank" : undefined}
      rel={newTab ? "noopener noreferrer" : undefined}
      prefetch={newTab ? false : undefined}
      aria-label={newTab ? "Our Memory Garden (opens in a new tab)" : undefined}
    >
      <img src="/brand/seedlings.svg" alt="" width={36} height={36} />
      <span>Our Memory Garden</span>
    </Link>
  );
}
export function PublicHeader({
  items = [],
  editPageId,
  administrator = false,
  accountId,
}: {
  items?: import("@/lib/destinations").PublicMenuItem[];
  editPageId?: string;
  administrator?: boolean;
  accountId?: string;
}) {
  return (
    <>
      <header className="public-header">
        <Brand />
        <div className="public-header-actions">
          <MusicSlot />
          {administrator && <AdminShortcuts editPageId={editPageId} />}
          <PublicMenu>
            <WebsiteNavigation
              items={items}
              administrator={administrator}
              accountId={accountId}
            />
          </PublicMenu>
        </div>
      </header>
    </>
  );
}
export function GardenCat() {
  return (
    <svg
      className="garden-cat"
      viewBox="0 0 64 78"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 48C4 33 10 25 20 24L17 10 30 18 41 10 43 27C53 35 54 47 48 54 42 61 24 61 16 57 5 57 0 63 4 69 9 77 28 73 37 69M23 34h4m9 0h4m-12 8q4 5 8 0" />
    </svg>
  );
}
