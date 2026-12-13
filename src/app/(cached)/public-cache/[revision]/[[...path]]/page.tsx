import { notFound } from "next/navigation";
import { generateMetadata as homeMetadata } from "@/app/(public)/page";
import { PublicHomePage } from "@/components/public-home-page";
import { PublicGardenPage } from "@/components/public-garden-page";
import GardenIndex, {
  metadata as gardenMetadata,
} from "@/app/(public)/garden/page";
import { generateMetadata as pageMetadata } from "@/app/(public)/garden/[slug]/page";
import CategoryPage, {
  generateMetadata as categoryMetadata,
} from "@/app/(public)/category/[slug]/page";
import { cacheablePublicPath } from "@/lib/public-cache-path";

export const revalidate = 3600;
export async function generateStaticParams() {
  return [];
}
type Params = { revision: string; path?: string[] };

async function route(params: Promise<Params>) {
  const value = await params;
  const path = "/" + (value.path ?? []).join("/");
  // Proxy verifies the live revision before both cached hits and fresh renders.
  // Every reader below separately filters public, non-deleted content. Repeating
  // revision equality during a render can race with a harmless concurrent edit.
  if (!cacheablePublicPath(path)) notFound();
  return { path, slug: Promise.resolve({ slug: value.path?.[1] ?? "" }) };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}) {
  const { path, slug } = await route(params);
  if (path === "/") return homeMetadata();
  if (path === "/garden") return gardenMetadata;
  if (path.startsWith("/category/")) return categoryMetadata({ params: slug });
  return pageMetadata({ params: slug });
}

export default async function CachedPublicPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { path, slug } = await route(params);
  const searchParams = Promise.resolve({});
  if (path === "/") return <PublicHomePage anonymous />;
  if (path === "/garden") return <GardenIndex searchParams={searchParams} />;
  if (path.startsWith("/category/"))
    return <CategoryPage params={slug} searchParams={searchParams} />;
  return <PublicGardenPage params={slug} anonymous />;
}
