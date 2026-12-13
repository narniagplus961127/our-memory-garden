import { GardenHeader } from "@/components/garden-header";
import { AuthForm } from "@/components/auth-form";
import { isConfigured } from "@/lib/config";
import { currentAdministrator } from "@/lib/server/auth";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { PublicLoadingBoundary } from "@/components/public-loading-boundary";
export const metadata = {
  title: "Sign In",
  robots: { index: false, follow: false },
};
export default async function LoginPage() {
  await connection();
  if (await currentAdministrator()) redirect("/admin");
  return (
    <PublicLoadingBoundary variant="auth" header={<GardenHeader />}>
      <main id="main-content" tabIndex={-1} className="auth-main">
        <p className="eyebrow">Your garden</p>
        <h1>Welcome back</h1>
        <p className="muted">A little space for the two of you.</p>
        <AuthForm mode="login" configured={isConfigured()} />
      </main>
    </PublicLoadingBoundary>
  );
}
