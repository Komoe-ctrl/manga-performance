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

/** La rubrique Blog n'existe pour le public que si un article est publié. */
export const publicNavFor = (hasBlog: boolean): NavItem[] => publicNav.filter((item) => hasBlog || item.href !== "/blog");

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
  { label: "Paramètres", href: "/admin/parametres" },
];

export const clientNav: NavItem[] = [
  { label: "Livrables", href: "/espace-client" },
  { label: "Collecte", href: "/espace-client/collecte" },
  { label: "Messages", href: "/espace-client/messages" },
  { label: "Notifications", href: "/espace-client/notifications" },
];

