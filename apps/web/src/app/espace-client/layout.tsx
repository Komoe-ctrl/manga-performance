import type { Metadata } from "next";
import { ClientPortalClosed } from "@/components/client/portal-closed";
import { SessionProvider } from "@/lib/auth/session";
import { CLIENT_PORTAL_ENABLED } from "@/lib/client-portal";

export const metadata: Metadata = { title: { default: "Espace client", template: "%s | Espace client" } };

export default function ClientRootLayout({ children }: { children: React.ReactNode }) {
  if (!CLIENT_PORTAL_ENABLED) return <ClientPortalClosed />;
  return <SessionProvider>{children}</SessionProvider>;
}
