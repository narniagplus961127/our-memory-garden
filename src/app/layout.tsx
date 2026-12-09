import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./pixel-theme.css";
import "./fonts/subsets.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PhotoUploadProvider } from "@/components/photo-uploads";
import { gardenColourVariables } from "@/lib/garden-colours";
import { GardenMusic } from "@/components/garden-music";
import { MusicUploadProvider } from "@/components/music-uploads";
const pixelFont = localFont({
  src: "./fonts/fusion-pixel-latin.woff2",
  variable: "--font-pixel",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Garden Pixel Extras", "Arial", "sans-serif"],
});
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
    <html
      lang="en"
      className={pixelFont.variable}
      data-theme="pixel-garden"
      style={gardenColourVariables}
    >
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
