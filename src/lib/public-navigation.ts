import { isPublicMusicPath } from "./music";

export function publicLinkDestination(
  link: HTMLAnchorElement,
  event: Pick<
    MouseEvent,
    | "button"
    | "metaKey"
    | "ctrlKey"
    | "shiftKey"
    | "altKey"
    | "defaultPrevented"
  >,
  currentUrl: string,
) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    link.hasAttribute("download") ||
    (link.target && link.target !== "_self") ||
    !link.getAttribute("href") ||
    link.getAttribute("href")?.startsWith("#")
  )
    return;
  const current = new URL(currentUrl);
  const destination = new URL(link.href, current);
  if (
    destination.origin !== current.origin ||
    !isPublicMusicPath(destination.pathname)
  )
    return;
  return destination.pathname + destination.search + destination.hash;
}
