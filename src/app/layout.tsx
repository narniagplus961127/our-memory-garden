import type { Metadata } from "next";
import "./globals.css";
import "./modern-garden.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PhotoUploadProvider } from "@/components/photo-uploads";
import { gardenColourVariables } from "@/lib/garden-colours";
import { GardenMusic } from "@/components/garden-music";
import { MusicUploadProvider } from "@/components/music-uploads";
export const metadata: Metadata = {
  title: { default: "Our Memory Garden", template: "%s · Our Memory Garden" },
  description: "A little place for the moments we share.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="modern-garden" style={gardenColourVariables}>
      <head>
        <link
          rel="preload"
          href="/fonts/modern-garden/dm-sans-latin-normal-v1.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/modern-garden/lora-latin-normal-v1.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <a href="#main-content" className="skip-to-content">
          Skip to content
        </a>
        <TooltipProvider>
          <MusicUploadProvider>
            <PhotoUploadProvider>{children}</PhotoUploadProvider>
          </MusicUploadProvider>
          <GardenMusic />
        </TooltipProvider>
      </body>
    </html>
  );
}
