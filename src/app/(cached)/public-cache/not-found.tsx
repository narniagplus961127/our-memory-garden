import { NotFoundContent } from "@/components/not-found-content";

// The public root's 404 includes a per-request account header. ISR must use
// this static boundary instead, including when preparing a fallback tree.
export default function CachedNotFound() {
  return <NotFoundContent />;
}
