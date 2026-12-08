import { GardenContent } from "@/components/garden-content";
import { currentAdministrator } from "@/lib/server/auth";
import { getPageBySlug, getPublicPageMetadata } from "@/lib/server/addresses";
import { notFound } from "next/navigation";
import { publicMetadata } from "@/lib/server/discovery";
import { PublicLoadingBoundary } from "@/components/public-loading-boundary";
import { PublicPageMain } from "@/components/public-page-main";
import { pageLoadingShape } from "@/lib/page-loading";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return publicMetadata(await getPublicPageMetadata((await params).slug));
}
export const dynamic = "force-dynamic";
export default async function GardenPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const page = await getPageBySlug(
    (await params).slug,
    await currentAdministrator(),
  );
  if (!page) notFound();
  return (
    <PublicLoadingBoundary shape={pageLoadingShape(page.content)}>
      <PublicPageMain
        pageId={page.id}
        className="public-page public-visual-page"
      >
        <div
          className="page-content public-page-heading"
          style={{
            display:
              page.content.root.props.showTitle === false ? "none" : undefined,
          }}
        >
          <h1>{page.title}</h1>
        </div>
        <GardenContent
          data={page.content}
          pageId={page.id}
          pageDate={page.page_date}
        />
      </PublicPageMain>
    </PublicLoadingBoundary>
  );
}
