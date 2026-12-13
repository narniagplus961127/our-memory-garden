import type { ReactNode } from "react";
import { PublicPageProvider } from "@/components/public-page-context";
import { PublicContentFrame } from "@/components/public-content-frame";
import { PublicHeader } from "@/components/brand";
import { GardenFooter } from "@/components/garden-footer";
import { publicNavigation } from "@/lib/server/navigation";

export default async function CachedPublicLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <PublicPageProvider>
      <PublicHeader items={await publicNavigation()} />
      <PublicContentFrame>{children}</PublicContentFrame>
      <GardenFooter />
    </PublicPageProvider>
  );
}
