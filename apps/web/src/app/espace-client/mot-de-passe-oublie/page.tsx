import { ForgotPasswordForm } from "@/components/layout/forgot-password-form";
import { PageHeader } from "@/components/shared";

export default function Page() {
  return (
    <div className="mx-auto w-full max-w-md p-6">
      <PageHeader title="Mot de passe oublié" description="Nous vous enverrons un lien valable une heure." />
      <ForgotPasswordForm loginHref="/espace-client/connexion" />
    </div>
  );
}
