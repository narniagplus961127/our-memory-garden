import { Button } from "@/components/ui/button";
import Link from "next/link";
import { requireAdministrator } from "@/lib/server/auth";
import { listPageCards } from "@/lib/server/pages";
import { AdminPageCards } from "@/components/admin-page-cards";
export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const pages = await listPageCards(await requireAdministrator(), 5);
  return (
    <>
      <section
        className="garden-welcome"
        aria-labelledby="garden-welcome-title"
      >
        <div className="garden-welcome-copy">
          <h1 id="garden-welcome-title">Hello, gardeners</h1>
          <div className="admin-overview-actions">
            <Button asChild variant="primary">
              <Link href="/admin/pages/new">Create a page</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/admin/media">Media library</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/admin/templates">Templates</Link>
            </Button>
          </div>
        </div>
      </section>
      <section className="overview-pages" aria-labelledby="your-pages">
        <div className="section-heading">
          <h2 id="your-pages">Recently edited</h2>
          <Link href="/admin/pages">Manage pages</Link>
        </div>
        {pages.length ? (
          <AdminPageCards pages={pages} />
        ) : (
          <div className="empty-state">
            <h3>Your first page starts here</h3>
            <p className="muted">
              Create a private page and give a memory a place to grow.
            </p>
          </div>
        )}
      </section>
    </>
  );
}
