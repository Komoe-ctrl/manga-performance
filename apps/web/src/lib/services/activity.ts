import type { ActivityEntry, ActivityFilters } from "@/lib/activity";
import { listActivityAction } from "@/server/actions/activity";
import { USE_DB, unwrap } from "./data-source";

/** Le journal n'existe qu'avec la base de données : vide en démonstration. */
export const listActivity = (filters: ActivityFilters): Promise<{ items: ActivityEntry[]; nextCursor: string | null }> =>
  USE_DB ? unwrap(listActivityAction(filters)) : Promise.resolve({ items: [], nextCursor: null });
