import type { Metadata } from "next";
import { SessionProvider } from "@/lib/auth/session";

export const metadata: Metadata = { title: { default: "Back-office", template: "%s | Back-office" } };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>;
}
