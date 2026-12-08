"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { publicLinkDestination } from "@/lib/public-navigation";

type Identity = { pathname: string; pageId: string } | null;
const PageContext = createContext<{
  identity: Identity;
  setIdentity: (identity: Identity) => void;
} | null>(null);

export function PublicPageProvider({ children }: { children: ReactNode }) {
  const [identity, setIdentity] = useState<Identity>(null);
  const router = useRouter();
  return (
    <PageContext value={{ identity, setIdentity }}>
      <div
        className="public-site"
        onClick={(event) => {
          if (!(event.target instanceof Element)) return;
          const link = event.target.closest<HTMLAnchorElement>("a[href]");
          if (!link) return;
          const destination = publicLinkDestination(
            link,
            event,
            window.location.href,
          );
          if (destination) {
            event.preventDefault();
            router.push(destination);
          }
        }}
      >
        {children}
      </div>
    </PageContext>
  );
}

export function PublicPageIdentity({ pageId }: { pageId?: string }) {
  const context = useContext(PageContext);
  const pathname = usePathname();
  const setIdentity = context?.setIdentity;
  useEffect(() => {
    if (!setIdentity) return;
    setIdentity(pageId ? { pathname, pageId } : null);
  }, [pageId, pathname, setIdentity]);
  return null;
}

export function usePublicPageId() {
  const context = useContext(PageContext);
  const pathname = usePathname();
  return context?.identity?.pathname === pathname
    ? context.identity.pageId
    : undefined;
}
