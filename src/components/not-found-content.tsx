import Link from "next/link";
import { Button } from "./ui/button";

export function NotFoundContent() {
  return (
    <main id="main-content" tabIndex={-1} className="page-content">
      <h1>Page not found</h1>
      <p>This page is not available.</p>
      <Button asChild className="button">
        <Link href="/">Back to our garden</Link>
      </Button>
    </main>
  );
}
