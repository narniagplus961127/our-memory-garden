import type { ComponentProps } from "react";
import { PublicPageIdentity } from "./public-page-context";

export function PublicPageMain({
  pageId,
  ...props
}: ComponentProps<"main"> & { pageId?: string }) {
  return (
    <>
      <PublicPageIdentity pageId={pageId} />
      <main id="main-content" tabIndex={-1} {...props} />
    </>
  );
}
