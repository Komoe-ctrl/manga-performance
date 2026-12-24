import type { ActivityEntry, ActivityFilters } from "@/lib/activity";
import { contentAlerts, type AdminAlert } from "@/lib/content/admin-alerts";
import { listActivityAction, listAdminAlertsAction } from "@/server/actions/activity";
import { USE_DB, unwrap } from "./data-source";
import { db, latency } from "./store";

/** Le journal n'existe qu'avec la base de données : vide en démonstration. */
export const listActivity = (filters: ActivityFilters): Promise<{ items: ActivityEntry[]; nextCursor: string | null }> =>
  USE_DB ? unwrap(listActivityAction(filters)) : Promise.resolve({ items: [], nextCursor: null });

/** Alertes du tableau de bord : contenus légaux manquants, emails non partis. */
export const listAdminAlerts = (): Promise<AdminAlert[]> => (USE_DB ? unwrap(listAdminAlertsAction()) : latency(() => contentAlerts(db.settings)));
