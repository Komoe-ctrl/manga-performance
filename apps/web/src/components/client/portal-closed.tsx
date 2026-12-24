import Link from "next/link";
import { AuthShell } from "@/components/layout/auth-shell";
import { buttonVariants } from "@/components/ui/button";

/** Toutes les pages de l'espace client tant qu'il est fermé (`CLIENT_PORTAL_ENABLED=false`). */
export const ClientPortalClosed = () => (
  <AuthShell badge="Espace client" headline="Vos rapports de gestion, au même endroit, à jour." title="Bientôt disponible" subtitle="L'espace client n'est pas encore ouvert.">
    <div className="flex flex-col gap-3">
      <Link href="/contact" className={buttonVariants({ size: "lg" })}>Nous contacter</Link>
      <Link href="/" className={buttonVariants({ size: "lg", variant: "outline" })}>Retour à l&apos;accueil</Link>
    </div>
  </AuthShell>
);
