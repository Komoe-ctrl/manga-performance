import { NextResponse, type NextRequest } from "next/server";
import { gateRedirect } from "@/lib/auth/gate";

/** `/admin` et `/espace-client` sans session : redirection côté serveur vers la connexion (jamais de page blanche). */
export function proxy(request: NextRequest) {
  const cookies = new Map(request.cookies.getAll().map((c) => [c.name, c.value] as const));
  const target = gateRedirect(request.nextUrl.pathname, cookies, process.env.NEXT_PUBLIC_DATA_SOURCE === "db");
  return target ? NextResponse.redirect(new URL(target, request.url)) : NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/espace-client/:path*"] };
