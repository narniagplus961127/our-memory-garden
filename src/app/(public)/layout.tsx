import type { ReactNode } from "react";
import { GardenHeader } from "@/components/garden-header";
import { GardenFooter } from "@/components/garden-footer";
import { PublicPageProvider } from "@/components/public-page-context";
import { PublicContentFrame } from "@/components/public-content-frame";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <PublicPageProvider>
      <GardenHeader />
      <PublicContentFrame>{children}</PublicContentFrame>
      <GardenFooter />
    </PublicPageProvider>
  );
}
