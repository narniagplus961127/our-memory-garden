import type { CSSProperties } from "react";

// Shared by the site, editor iframe and saved-colour preset controls.
export const gardenColours = {
  page: "#faf9f3",
  surface: "#ffffff",
  panel: "#ffffff",
  parchment: "#f3f4ec",
  forest: "#304c40",
  text: "#2e4238",
  mutedText: "#5c6e61",
  sage: "#e8ede3",
  border: "#d7dfd3",
  input: "#8b9b88",
  focus: "#496b50",
  shadow: "#304c4014",
  destructive: "#a74435",
  errorText: "#8d3a2d",
  errorFill: "#f8eae5",
  clay: "#e5c7b7",
} as const;

export const gardenColourVariables = Object.fromEntries(
  Object.entries(gardenColours).map(([role, colour]) => [
    "--garden-" +
      role.replace(/[A-Z]/g, (letter) => "-" + letter.toLowerCase()),
    colour,
  ]),
) as CSSProperties & Record<`--garden-${string}`, string>;

// Puck copies stylesheets into a separate document; root inline styles are not copied.
export const gardenColourCss =
  ":root{" +
  Object.entries(gardenColourVariables)
    .map(([property, colour]) => `${property}:${colour}`)
    .join(";") +
  "}";
