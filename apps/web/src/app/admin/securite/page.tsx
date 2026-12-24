import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AccountSecurity } from "@/components/layout/account-security";
import { AuthShell } from "@/components/layout/auth-shell";

export const metadata: Metadata = { title: "Sécurité du compte" };

export default function Page() {
  return (
    <AuthShell
      badge="Sécurité"
      headline="Protégez l'accès à vos données clients."
      points={[{ icon: <ShieldCheck className="h-5 w-5" />, text: "Un code à chaque connexion, en plus du mot de passe" }]}
      title="Sécurité du compte"
      subtitle="Double authentification et sessions ouvertes."
    >
      <AccountSecurity space="admin" />
      <p className="mt-4 text-center text-sm"><Link href="/admin" className="underline">Aller au back-office</Link></p>
    </AuthShell>
  );
}
