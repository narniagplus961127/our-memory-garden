import type { ReactNode } from "react";
import { GardenHeader } from "@/components/garden-header";
import { GardenFooter } from "@/components/garden-footer";
import { PublicPageProvider } from "@/components/public-page-context";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <PublicPageProvider>
      <GardenHeader />
      {children}
      <GardenFooter />
    </PublicPageProvider>
  );
}
