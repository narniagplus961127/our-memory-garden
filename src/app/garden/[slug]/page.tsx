import { GardenContent } from "@/components/garden-content";
import { GardenHeader } from "@/components/garden-header";
import { GardenFooter } from "@/components/garden-footer";
import { currentAdministrator } from "@/lib/server/auth";
import { getPageBySlug, getPublicPageMetadata } from "@/lib/server/addresses";
import { notFound } from "next/navigation";
import { publicMetadata } from "@/lib/server/discovery";
import { PublicLoadingBoundary } from "@/components/public-loading-boundary";
import { PublicPageMain } from "@/components/public-page-main";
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
    <PublicLoadingBoundary
      header={<GardenHeader pageId={page.id} />}
      footer={<GardenFooter />}
    >
      <PublicPageMain className="public-page public-visual-page">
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
