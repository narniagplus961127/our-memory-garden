import { GardenHeader } from "@/components/garden-header";
import { AuthForm } from "@/components/auth-form";
import { isConfigured } from "@/lib/config";
import { PublicLoadingBoundary } from "@/components/public-loading-boundary";
export const metadata = {
  title: "Reset Password",
  robots: { index: false, follow: false },
};
export default async function ResetPasswordPage() {
  return (
    <PublicLoadingBoundary variant="auth" header={<GardenHeader />}>
      <main id="main-content" tabIndex={-1} className="auth-main">
        <h1>A fresh start</h1>
        <p className="muted">Choose a new password for your garden account.</p>
        <AuthForm mode="reset" configured={isConfigured()} />
      </main>
    </PublicLoadingBoundary>
  );
}
