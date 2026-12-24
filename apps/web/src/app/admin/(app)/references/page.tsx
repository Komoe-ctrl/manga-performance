import { PageHeader } from "@/components/shared";
import { CaseStudiesAdmin } from "@/components/references/admin-case-studies";
import { ReferencesAdmin } from "@/components/references/admin-references";

export default function Page() {
  return (
    <>
      <PageHeader title="Références" description="Les clients cités sur le site public et leurs témoignages et les études de cas, avec leurs autorisations." />
      <ReferencesAdmin />
      <CaseStudiesAdmin />
    </>
  );
}
