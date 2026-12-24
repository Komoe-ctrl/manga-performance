import { AUDIT_ROLE, isClientRole, type SessionRole } from "@manga/core/roles";
import { twoFactorClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { REQUIRE_ADMIN_TWO_FACTOR } from "./two-factor-policy";

/** Browser-side Better Auth client (same origin, `/api/auth/*`). Only used when `DATA_SOURCE=db`. */
export const authClient = createAuthClient({ plugins: [twoFactorClient()] });

export interface CurrentUser {
  id: string;
  email: string;
  role: SessionRole;
  clientId: string | null;
  twoFactorEnabled: boolean;
}

/** The signed-in user, or null. */
export async function fetchCurrentUser(): Promise<CurrentUser | null> {
  const { data } = await authClient.getSession();
  if (!data?.user) return null;
  const user = data.user as typeof data.user & {
    role?: string;
    clientId?: string | null;
    twoFactorEnabled?: boolean | null;
  };
  return {
    id: user.id,
    email: user.email,
    role: user.role === "ADMIN" || user.role === AUDIT_ROLE ? user.role : isClientRole(user.role) ? user.role : "CLIENT_DIRECTION",
    clientId: user.clientId ?? null,
    twoFactorEnabled: user.twoFactorEnabled === true,
  };
}

/** Who may open the back-office: the consultant, or an external auditor (read-only). */
export const opensBackOffice = (user: CurrentUser | null): user is CurrentUser => user?.role === "ADMIN" || user?.role === AUDIT_ROLE;

/** Two-factor authentication can be made optional for the consultant, never for an auditor. */
export const needsTwoFactor = (user: Pick<CurrentUser, "role">): boolean => REQUIRE_ADMIN_TWO_FACTOR || user.role === AUDIT_ROLE;

/** The interface session of someone who may open the back-office now, or null. */
export function backOfficeSession(user: CurrentUser | null): { role: "consultant"; readOnly?: boolean } | null {
  if (!opensBackOffice(user) || (needsTwoFactor(user) && !user.twoFactorEnabled)) return null;
  return user.role === AUDIT_ROLE ? { role: "consultant", readOnly: true } : { role: "consultant" };
}
