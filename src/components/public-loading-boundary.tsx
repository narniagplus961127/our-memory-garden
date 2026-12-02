import { Suspense, type ComponentProps, type ReactNode } from "react";
import { PublicPageSkeleton } from "./loading-skeletons";

export function PublicLoadingBoundary({
  children,
  variant,
}: ComponentProps<typeof PublicPageSkeleton> & { children: ReactNode }) {
  return (
    <Suspense fallback={<PublicPageSkeleton variant={variant} />}>
      {children}
    </Suspense>
  );
}
