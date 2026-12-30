import { GardenContent } from "@/components/garden-content";
import { GardenCat } from "@/components/brand";
import { getHomepage } from "@/lib/server/homepage";
import { isConfigured } from "@/lib/config";
import { PublicLoadingBoundary } from "@/components/public-loading-boundary";
import { PublicPageMain } from "@/components/public-page-main";
import { pageLoadingShape } from "@/lib/page-loading";
import { slotContent, type PageBlock } from "@/lib/blocks";
import { gardenIndexHref } from "@/lib/destinations";
import { ArrowRight } from "lucide-react";

function firstIntroEnd(blocks: PageBlock[]): string | undefined {
  for (const [index, block] of blocks.entries()) {
    const { type, props } = block;
    if (type === "Banner") return props.id;
    if (
      type === "Text" &&
      (typeof props.textRich === "string"
        ? /<h[1-6][\s>]/i.test(props.textRich)
        : /^h[1-6]$/.test(String(props.style)))
    ) {
      const next = blocks[index + 1];
      if (
        next?.type === "Text" &&
        next.props.style === "p" &&
        !/<h[1-6][\s>]/i.test(String(next.props.textRich ?? ""))
      )
        return next.props.id;
      return props.id;
    }
    if (type === "Section") {
      const nested = firstIntroEnd(slotContent(block, "content"));
      if (nested) return nested;
    }
  }
}

export async function PublicHomePage({
  anonymous = false,
}: { anonymous?: boolean } = {}) {
  const page = isConfigured() ? await getHomepage() : null;
  const showTitle = page?.content.root.props.showTitle !== false;
  const intro =
    page && !showTitle ? firstIntroEnd(page.content.content) : undefined;
  const browse = (
    <div className="home-browse-action">
      <a className="memory-route-link" href={gardenIndexHref}>
        Browse memories
        <ArrowRight aria-hidden="true" size={16} />
      </a>
    </div>
  );
  return (
    <PublicLoadingBoundary
      homepage
      shape={page ? pageLoadingShape(page.content) : undefined}
    >
      <PublicPageMain
        pageId={page?.id}
        className={
          page
            ? "public-page public-homepage public-visual-page"
            : "public-page public-homepage"
        }
      >
        {showTitle && (
          <div className="page-content public-page-heading">
            <h1>{page?.title ?? "Our Memory Garden"}</h1>
            {browse}
          </div>
        )}
        {page ? (
          <GardenContent
            data={page.content}
            pageId={page.id}
            pageDate={page.page_date}
            anonymous={anonymous}
            introAction={
              intro ? { blockId: intro, content: browse } : undefined
            }
          />
        ) : (
          <div className="page-content">
            <p className="muted">A little place for the moments we share.</p>
            <GardenCat />
          </div>
        )}
        {!showTitle && !intro && browse}
      </PublicPageMain>
    </PublicLoadingBoundary>
  );
}
