import Link from "next/link";
import type { PublicProfile } from "@/lib/content/public-profile";
import { formatDate } from "@/lib/utils/format";
import { ManageCookiesButton } from "./analytics";
import { EmailLink, PhoneLink } from "./contact-links";

/** Mentions légales et confidentialité : seuls les champs renseignés dans l'admin s'affichent, jamais un texte provisoire. */

const Heading = ({ children }: { children: React.ReactNode }) => <h2 className="text-lg font-bold text-primary">{children}</h2>;

function Rows({ title, rows }: { title: string; rows: [label: string, value: React.ReactNode][] }) {
  const filled = rows.filter(([, value]) => value);
  if (filled.length === 0) return null;
  return (
    <section className="space-y-2">
      <Heading>{title}</Heading>
      {filled.map(([label, value]) => <p key={label}><strong>{label} :</strong> {value}</p>)}
    </section>
  );
}

function Text({ title, children, after }: { title: string; children?: string; after?: React.ReactNode }) {
  if (!children) return null;
  return (
    <section className="space-y-2">
      <Heading>{title}</Heading>
      <p className="whitespace-pre-line">{children}</p>
      {after}
    </section>
  );
}

export function LegalNotice({ profile: { legal, identity } }: { profile: PublicProfile }) {
  return (
    <>
      <Rows
        title="Éditeur du site"
        rows={[
          ["Dénomination", legal.legalName ?? identity.name],
          ["Forme juridique", legal.legalForm],
          ["Capital", legal.capital],
          ["Adresse", legal.legalAddress ?? identity.address],
          ["RCCM", legal.rccm],
          ["Compte contribuable (NCC)", legal.taxAccount],
          ["Téléphone", identity.phone && <PhoneLink identity={identity} className="underline" />],
          ["Email", identity.email && <EmailLink identity={identity} className="underline" />],
        ]}
      />
      <Rows title="Responsable de la publication" rows={[["Nom", legal.publicationDirector]]} />
      <Rows title="Hébergeur" rows={[["Nom", legal.host], ["Adresse", legal.hostAddress], ["Contact", legal.hostContact]]} />
      <Text title="Propriété intellectuelle">{legal.intellectualProperty}</Text>
      <section className="space-y-2">
        <Heading>Données personnelles</Heading>
        <p>Voir la <Link href="/confidentialite" className="underline">politique de confidentialité</Link>.</p>
      </section>
    </>
  );
}

export function PrivacyPolicy({ profile: { privacy, identity } }: { profile: PublicProfile }) {
  return (
    <>
      {privacy.sections.map((s) => <Text key={s.key} title={s.title} after={s.key === "cookies" && <ManageCookiesButton className="underline" />}>{s.text}</Text>)}
      {privacy.extra && <p className="whitespace-pre-line">{privacy.extra}</p>}
      {identity.email && (
        <section className="space-y-2">
          <Heading>Nous contacter au sujet de vos données</Heading>
          <p>Vous pouvez demander l&apos;accès, la rectification ou la suppression de vos données, ou vous opposer à leur utilisation, à tout moment en écrivant à <EmailLink identity={identity} className="underline" />.</p>
        </section>
      )}
      {privacy.updatedAt && <p className="text-muted-foreground">Dernière mise à jour : {formatDate(privacy.updatedAt)}.</p>}
    </>
  );
}
