import { toPublicProfile, type PublicProfile } from "@/lib/content/public-profile";
import * as actions from "@/server/actions/site-profile";
import { USE_DB, unwrap } from "./data-source";
import { db, latency } from "./store";

/** Contenu public édité dans l'admin (chiffres clés, informations légales, cas client et FAQ des services). */
/** Adresse des images du site ; en démonstration, la clé d'une image est déjà son adresse. */
export const getPublicFilesUrl = (): Promise<string> => (USE_DB ? unwrap(actions.publicFilesUrlAction()) : latency(() => ""));

export const getPublicProfile = (): Promise<PublicProfile> =>
  USE_DB ? unwrap(actions.getPublicProfileAction()) : latency(() => toPublicProfile(db.settings));
