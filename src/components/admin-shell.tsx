"use client";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Brand } from "./brand";
import { UsageWarning } from "./usage-settings";
import { AdminMobileMenu } from "./admin-mobile-menu";
import { useAdministratorSignOut } from "./use-administrator-sign-out";
import { SignOutConfirmation } from "./sign-out-confirmation";
const navigation = [
  ["Overview", "/admin"],
  ["Pages", "/admin/pages"],
  ["Templates", "/admin/templates"],
  ["Categories", "/admin/categories"],
  ["Media library", "/admin/media"],
  ["Navigation", "/admin/navigation"],
  ["Settings", "/admin/settings"],
];
export function AdminShell({
  children,
  accountId,
}: {
  children: React.ReactNode;
  accountId: string;
}) {
  const pathname = usePathname();
  const signOut = useAdministratorSignOut(accountId);
  if (/^\/admin\/(pages|templates)\/[0-9a-f-]{36}$/i.test(pathname))
    return (
      <main id="main-content" tabIndex={-1} className="editor-admin-main">
        {children}
      </main>
    );
  const links = navigation.map(([label, path]) => (
    <Link
      href={path}
      key={path}
      aria-current={
        (path === "/admin" ? pathname === path : pathname.startsWith(path))
          ? "page"
          : undefined
      }
    >
      {label}
    </Link>
  ));
  const signOutAction = (
    <>
      <form
        className="admin-sign-out-form"
        action="/api/auth/logout"
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          signOut.request();
        }}
      >
        <Button
          type="submit"
          variant="ghost"
          className="admin-sign-out"
          disabled={!signOut.ready || signOut.busy}
        >
          {signOut.busy ? "Signing out…" : "Sign out"}
        </Button>
        {signOut.error && <p role="alert">{signOut.error}</p>}
      </form>
    </>
  );
  return (
    <div className="admin-shell">
      <SignOutConfirmation action={signOut} />
      <aside className="admin-sidebar">
        <div
          className="sidebar-scroll"
          role="region"
          aria-label="Sidebar navigation"
          tabIndex={0}
        >
          <Brand newTab />
          <div>
            <p className="eyebrow">Your garden</p>
            <nav aria-label="Administration">
              {links}
              {signOutAction}
            </nav>
          </div>
        </div>
      </aside>
      <header className="admin-mobile-bar">
        <Brand newTab />
        <AdminMobileMenu pathname={pathname}>
          {links}
          {signOutAction}
        </AdminMobileMenu>
      </header>
      <main id="main-content" tabIndex={-1} className="admin-main">
        <UsageWarning />
        {children}
      </main>
    </div>
  );
}
