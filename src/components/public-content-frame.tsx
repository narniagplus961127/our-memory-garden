import type { ReactNode } from "react";

export function PublicContentFrame({ children }: { children: ReactNode }) {
  return (
    <div className="public-route-content">
      <div className="public-route-loading" role="status">
        Loading page…
      </div>
      {children}
    </div>
  );
}
