import type { Metadata } from "next";
import { ActivityLog } from "@/components/settings/activity-log";
import { PageHeader } from "@/components/shared";

export const metadata: Metadata = { title: "Journal d'activité" };

export default function Page() {
  return (
    <>
      <PageHeader title="Journal d'activité" description="Connexions, comptes, fichiers, exports et suppressions. Lecture seule : aucune ligne ne peut être modifiée." />
      <ActivityLog />
    </>
  );
}
