import { PublicHomePage } from "@/components/public-home-page";
import { getHomepage } from "@/lib/server/homepage";
import { isConfigured } from "@/lib/config";
import { publicMetadata } from "@/lib/server/discovery";
export async function generateMetadata() {
  return publicMetadata(isConfigured() ? await getHomepage() : null);
}
export const dynamic = "force-dynamic";
export default function HomePage() {
  return <PublicHomePage />;
}
