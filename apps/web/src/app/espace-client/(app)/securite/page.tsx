import type { Metadata } from "next";
import { AccountSecurity } from "@/components/layout/account-security";
import { PageHeader } from "@/components/shared";

export const metadata: Metadata = { title: "Sécurité" };

export default function Page() {
  return (
    <div className="max-w-md">
      <PageHeader title="Sécurité" description="Double authentification et sessions ouvertes de votre compte." />
      <AccountSecurity space="client" />
    </div>
  );
}
