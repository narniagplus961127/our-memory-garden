import { ViewTransition, type ComponentProps } from "react";

// Native route entrance only: ordinary content/filter updates do not animate,
// and this boundary adds no DOM wrapper or client state to the page.
export function PublicPageMain(props: ComponentProps<"main">) {
  return (
    <ViewTransition
      enter="garden-page-enter"
      exit="garden-page-exit"
      default="none"
    >
      <main {...props} />
    </ViewTransition>
  );
}
