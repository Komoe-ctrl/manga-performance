import { Suspense, cache } from "react";
import { connection } from "next/server";
import { fallbackProfile, type PublicProfile } from "@/lib/content/public-profile";
import { getPublicProfile, listPublicReferences, publishedPosts } from "@/lib/services";

/*
 * Contenu édité dans l'admin, lu à chaque visite et écrit dans le HTML envoyé par le serveur : les moteurs de recherche
 * le lisent sans exécuter de script. Le build, lui, n'a pas de base de données. Une seule lecture par visite.
 */

export const readPublicProfile = cache(async (): Promise<PublicProfile> => {
  await connection();
  return getPublicProfile().catch(fallbackProfile);
});

/** `null` si la lecture échoue : on ne sait alors rien de la rubrique. */
export const readPublishedPosts = cache(async () => {
  await connection();
  return publishedPosts().catch(() => null);
});

/** `null` si la lecture échoue. */
export const readPublicReferences = cache(async () => {
  await connection();
  return listPublicReferences().catch(() => null);
});

type Render = (profile: PublicProfile) => React.ReactNode;

async function Content({ render }: { render: Render }) {
  return <>{render(await readPublicProfile())}</>;
}

export const FromProfile = ({ children, fallback = null }: { children: Render; fallback?: React.ReactNode }) => (
  <Suspense fallback={fallback}>
    <Content render={children} />
  </Suspense>
);
