import { Suspense, type ComponentProps, type ReactNode } from "react";
import { PublicPageSkeleton } from "./loading-skeletons";

export function PublicLoadingBoundary({
  children,
  variant,
  shape,
  header,
  footer,
}: ComponentProps<typeof PublicPageSkeleton> & {
  children: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <>
      {header}
      <Suspense
        fallback={<PublicPageSkeleton variant={variant} shape={shape} />}
      >
        {children}
      </Suspense>
      {footer}
    </>
  );
}
