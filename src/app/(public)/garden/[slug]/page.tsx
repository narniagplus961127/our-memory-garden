import { PublicGardenPage } from "@/components/public-garden-page";
import { getPublicPageMetadata } from "@/lib/server/addresses";
import { publicMetadata } from "@/lib/server/discovery";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return publicMetadata(await getPublicPageMetadata((await params).slug));
}
export const dynamic = "force-dynamic";
export default function GardenPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return <PublicGardenPage params={params} />;
}
