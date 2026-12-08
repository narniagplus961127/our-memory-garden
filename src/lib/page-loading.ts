import type { PageData } from "./pages";

export type PageLoadingShape = {
  showTitle: boolean;
  cover?: { fullWidth: boolean; maxHeight: number };
};

export function pageLoadingShape(data: PageData): PageLoadingShape {
  let first: PageData["content"][number] | undefined = data.content[0];
  let fullWidth = true;
  while (first?.type === "Section") {
    fullWidth = fullWidth && first.props.width === "full";
    first = (first.props.content as PageData["content"] | undefined)?.[0];
  }
  const maxHeight = first?.props.imageMaxHeight;
  return {
    showTitle: data.root.props.showTitle !== false,
    ...(first?.type === "Image" && first.props.fit !== "contain"
      ? {
          cover: {
            fullWidth: fullWidth && first.props.width === "full",
            maxHeight:
              typeof maxHeight === "number" &&
              maxHeight >= 120 &&
              maxHeight <= 2000
                ? maxHeight
                : 800,
          },
        }
      : {}),
  };
}
