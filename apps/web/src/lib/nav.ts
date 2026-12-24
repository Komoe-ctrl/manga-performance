export interface NavItem {
  label: string;
  href: string;
  children?: NavItem[];
}

export const publicNav: NavItem[] = [
  { label: "Accueil", href: "/" },
  { label: "À propos", href: "/a-propos" },
  { label: "Services", href: "/services" },
  { label: "Références", href: "/references" },
  { label: "Blog", href: "/blog" },
  { label: "Contact", href: "/contact" },
];

/** Ce qui est publié décide du menu. */
export interface PublicContent {
  hasBlog: boolean;
  hasReferences: boolean;
}
export const NOTHING_PUBLISHED: PublicContent = { hasBlog: false, hasReferences: false };

/** La rubrique Blog n'existe que si un article est publié ; sans référence publiée, le menu n'en annonce pas. */
export const publicNavFor = ({ hasBlog, hasReferences }: PublicContent): NavItem[] =>
  publicNav.filter((item) => hasBlog || item.href !== "/blog").map((item) => (item.href === "/references" && !hasReferences ? { ...item, label: "Secteurs" } : item));

export const adminNav: NavItem[] = [
  { label: "Tableau de bord", href: "/admin" },
  {
    label: "Commercial",
    href: "/admin/prospects",
    children: [
      { label: "Prospects", href: "/admin/prospects" },
      { label: "Relances", href: "/admin/relances" },
      { label: "Clients", href: "/admin/clients" },
    ],
  },
  { label: "Collecte", href: "/admin/collecte" },
  { label: "Facturation", href: "/admin/factures" },
  {
    label: "Marketing",
    href: "/admin/sequences",
    children: [
      { label: "Séquences", href: "/admin/sequences" },
      { label: "Newsletter", href: "/admin/newsletter" },
      { label: "Blog", href: "/admin/blog" },
      { label: "Références", href: "/admin/references" },
    ],
  },
  { label: "Scraper", href: "/admin/scraper" },
  {
    label: "Administration",
    href: "/admin/parametres",
    children: [
      { label: "Paramètres", href: "/admin/parametres" },
      { label: "Sécurité du compte", href: "/admin/securite" },
      { label: "Journal d'activité", href: "/admin/journal" },
    ],
  },
];

export const clientNav: NavItem[] = [
  { label: "Livrables", href: "/espace-client" },
  { label: "Collecte", href: "/espace-client/collecte" },
  { label: "Messages", href: "/espace-client/messages" },
  { label: "Notifications", href: "/espace-client/notifications" },
  { label: "Sécurité", href: "/espace-client/securite" },
];

/** Livrables et messages sont réservés à la direction du client (avenant n°1, §3) ; le serveur les refuse aux autres rôles. */
const DIRECTION_ONLY = ["/espace-client", "/espace-client/messages"];
export const isDirectionOnly = (href: string) => DIRECTION_ONLY.includes(href);
export const clientNavFor = (direction: boolean): NavItem[] => clientNav.filter((item) => direction || !isDirectionOnly(item.href));

