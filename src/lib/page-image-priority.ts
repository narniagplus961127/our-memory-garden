import type { PageData } from "./pages";
import { responsivePhotoSources } from "./media";

export function leadingPagePhoto(data: PageData) {
  let first: PageData["content"][number] | undefined = data.content[0];
  const sectionIds: string[] = [];
  while (first?.type === "Section") {
    const background = first.props.backgroundImage as
      { photoId?: string } | undefined;
    if (background?.photoId)
      return {
        blockId: first.props.id,
        photoId: background.photoId,
        sectionIds,
      };
    sectionIds.push(first.props.id);
    first = (first.props.content as PageData["content"] | undefined)?.[0];
  }
  return first?.type === "Image" &&
    typeof first.props.photoId === "string" &&
    first.props.photoId
    ? { blockId: first.props.id, photoId: first.props.photoId, sectionIds }
    : undefined;
}

export function leadingPhotoSources(photoId: string) {
  return { ...responsivePhotoSources(photoId, "100vw"), sizes: "100vw" };
}
