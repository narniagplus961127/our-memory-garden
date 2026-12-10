"use client";
import { GardenErrorState } from "@/components/garden-error-state";
import "./globals.css";
import "./modern-garden.css";
import { gardenColourVariables } from "@/lib/garden-colours";
export default function GlobalError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="en" data-theme="modern-garden" style={gardenColourVariables}>
      <body>
        <title>Temporarily unavailable · Our Memory Garden</title>
        <GardenErrorState retry={retry} />
      </body>
    </html>
  );
}
