import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SettingsBackLink() {
  return (
    <Button asChild variant="outline" className="mb-4">
      <Link href="/admin/settings">
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to Settings
      </Link>
    </Button>
  );
}
