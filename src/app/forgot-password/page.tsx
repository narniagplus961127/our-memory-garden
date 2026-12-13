import { GardenHeader } from "@/components/garden-header";
import { AuthForm } from "@/components/auth-form";
import { isConfigured } from "@/lib/config";
import { PublicLoadingBoundary } from "@/components/public-loading-boundary";
export const metadata = {
  title: "Forgot Password",
  robots: { index: false, follow: false },
};
export default async function ForgotPasswordPage() {
  return (
    <PublicLoadingBoundary variant="auth" header={<GardenHeader />}>
      <main id="main-content" tabIndex={-1} className="auth-main">
        <h1>Reset your password</h1>
        <p className="muted">
          Enter your account email to receive a reset link.
        </p>
        <AuthForm mode="forgot" configured={isConfigured()} />
      </main>
    </PublicLoadingBoundary>
  );
}
