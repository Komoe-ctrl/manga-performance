import { demoHotelReading } from "@/lib/demo/hotel-kpis";
import { COST_POSTS, DEMO_HOTELS, DEMO_MONTHS, demoDashboard } from "@/lib/mock/demo-dashboard";
import { formatFCFA } from "@/lib/utils/format";

/*
 * Exemples de livrables des pages de service. Tout y est fictif : l'hôtel de la démonstration, ou des montants inventés
 * pour l'exemple. La page les affiche toujours avec la mention `FICTITIOUS_LABEL`.
 */

export const FICTITIOUS_LABEL = "Exemple illustratif — données fictives";

export interface PreviewTable {
  caption: string;
  head: string[];
  rows: string[][];
  /** Colonnes de texte à gauche ; les suivantes sont des nombres, alignés à droite. */
  textColumns: number;
  /** Lignes à signaler (le texte de la ligne le dit aussi). */
  highlight?: number[];
}

export interface DeliverablePreview {
  title: string;
  tiles?: { label: string; value: string }[];
  bars?: { caption: string; items: { label: string; value: number; text: string }[] };
  outline?: { caption: string; items: string[] };
  table?: PreviewTable;
}

const number = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
const millions = (value: number) => `${number.format(value / 1_000_000)} M`;
const percent = (value: number | null) => (value === null ? "—" : `${number.format(value)} %`);
const signed = (value: number, text: string) => `${value > 0 ? "+" : value < 0 ? "−" : ""}${text}`;
const monthLabel = (month: string) => new Intl.DateTimeFormat("fr-FR", { month: "short", year: "2-digit", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));

const hotel = DEMO_HOTELS[0];

function kpiDashboard(): DeliverablePreview {
  const months = DEMO_MONTHS.slice(-6);
  const [previous, current] = months.slice(-2) as [string, string];
  const { kpis } = demoHotelReading(demoDashboard, hotel.id, [current], [previous]);
  const revenueOf = (month: string) => demoDashboard.records.filter((r) => r.hotelId === hotel.id && r.month === month).reduce((sum, r) => sum + r.revenue, 0);
  const money = (value: number | null) => (value === null ? "—" : formatFCFA(Math.round(value)));
  return {
    title: `Extrait d'un tableau de bord hôtelier (« ${hotel.name} », établissement fictif)`,
    tiles: [
      { label: "Taux d'occupation", value: percent(kpis.tauxOccupationPct) },
      { label: "Prix moyen par chambre (ADR)", value: money(kpis.adr) },
      { label: "Revenu par chambre (RevPAR)", value: money(kpis.revpar) },
      { label: "Marge brute d'exploitation", value: percent(kpis.gopMarginPct) },
    ],
    bars: {
      caption: "Chiffre d'affaires des six derniers mois (FCFA)",
      items: months.map((month) => ({ label: monthLabel(month), value: revenueOf(month), text: millions(revenueOf(month)) })),
    },
  };
}

/** Montants en milliers de FCFA. */
const CASH = {
  opening: 6500,
  threshold: 2000,
  inflows: [5200, 4800, 6100, 5500, 3900, 4600, 6400, 5800, 4100, 5300, 6000, 5600, 6200],
  outflows: [4600, 5200, 4900, 8900, 4300, 4700, 5100, 9300, 4400, 4600, 5200, 5000, 9100],
};

function cashPlan(): DeliverablePreview {
  const balances: number[] = [];
  CASH.inflows.forEach((inflow, i) => balances.push((balances[i - 1] ?? CASH.opening) + inflow - CASH.outflows[i]!));
  const low = balances.flatMap((balance, i) => (balance < CASH.threshold ? [i] : []));
  return {
    title: "Plan de trésorerie sur 13 semaines",
    table: {
      caption: `En milliers de FCFA. Solde de départ : ${number.format(CASH.opening)}. Seuil d'alerte : ${number.format(CASH.threshold)}.`,
      head: ["Semaine", "Lecture", "Encaissements", "Décaissements", "Solde de fin"],
      textColumns: 2,
      rows: balances.map((balance, i) => [`S${i + 1}`, low.includes(i) ? "Sous le seuil" : "Normal", number.format(CASH.inflows[i]!), number.format(CASH.outflows[i]!), number.format(balance)]),
      highlight: low,
    },
  };
}

function budgetVariance(): DeliverablePreview {
  const month = DEMO_MONTHS.at(-1)!;
  const records = demoDashboard.records.filter((r) => r.hotelId === hotel.id && r.month === month);
  const lines = COST_POSTS.map((post) => ({
    name: post.name as string,
    planned: records.reduce((sum, r) => sum + r.costs[post.id].planned, 0),
    actual: records.reduce((sum, r) => sum + r.costs[post.id].actual, 0),
  }));
  lines.push({ name: "Total", planned: lines.reduce((s, l) => s + l.planned, 0), actual: lines.reduce((s, l) => s + l.actual, 0) });
  const overrun = (line: (typeof lines)[number]) => (line.actual - line.planned) / line.planned;
  return {
    title: `Suivi budgétaire d'un mois (« ${hotel.name} », établissement fictif)`,
    table: {
      caption: "En FCFA. À surveiller : dépassement de plus de 5 %.",
      head: ["Poste de charge", "Lecture", "Budget", "Réalisé", "Écart", "Écart en %"],
      textColumns: 2,
      rows: lines.map((line) => {
        const gap = line.actual - line.planned;
        return [line.name, overrun(line) > 0.05 ? "À surveiller" : "Maîtrisé", number.format(line.planned), number.format(line.actual), signed(gap, number.format(Math.abs(gap))), signed(gap, percent(Math.abs(overrun(line) * 100)))];
      }),
      highlight: lines.flatMap((line, i) => (overrun(line) > 0.05 ? [i] : [])),
    },
  };
}

const businessPlan = (): DeliverablePreview => ({
  title: "Sommaire type et synthèse financière d'un business plan",
  outline: {
    caption: "Sommaire type",
    items: ["Résumé du projet", "Le porteur du projet et l'équipe", "Le marché et la concurrence", "L'offre et la stratégie commerciale", "Les moyens et l'organisation", "Les prévisions financières", "Le plan de financement", "Les risques et les mesures prévues"],
  },
  table: {
    caption: "Synthèse financière, en millions de FCFA",
    head: ["Indicateur", "Année 1", "Année 2", "Année 3"],
    textColumns: 1,
    rows: [
      ["Chiffre d'affaires", "120", "156", "190"],
      ["Charges d'exploitation", "102", "126", "148"],
      ["Excédent brut d'exploitation", "18", "30", "42"],
      ["Résultat net", "6", "15", "24"],
      ["Trésorerie en fin d'année", "9", "22", "43"],
    ],
  },
});

const riskMatrix = (): DeliverablePreview => ({
  title: "Extrait d'une matrice des risques et des contrôles",
  table: {
    caption: "Entreprise et constats fictifs",
    head: ["Processus", "Risque", "Contrôle attendu", "Constat", "Priorité"],
    textColumns: 5,
    rows: [
      ["Achats", "Commande sans besoin réel ou à un prix non négocié", "Bon de commande validé par une personne différente du demandeur", "Validation absente sur une partie des commandes testées", "Élevée"],
      ["Caisse", "Écart de caisse non détecté", "Comptage quotidien signé, contrôlé par un responsable", "Comptage fait, contrôle non formalisé", "Moyenne"],
      ["Stocks", "Pertes ou sorties non enregistrées", "Inventaire tournant et analyse des écarts", "Un seul inventaire par an", "Élevée"],
      ["Paie", "Paiement d'une personne absente de l'effectif", "Rapprochement mensuel entre la paie et la liste du personnel", "Rapprochement réalisé et conservé", "Faible"],
    ],
  },
});

const PREVIEWS: Record<string, () => DeliverablePreview> = {
  "business-plan-bancable": businessPlan,
  "tableaux-de-bord-kpi": kpiDashboard,
  tresorerie: cashPlan,
  "maitrise-des-couts": budgetVariance,
  "audit-controle-interne": riskMatrix,
};

export const deliverablePreview = (slug: string): DeliverablePreview | null => PREVIEWS[slug]?.() ?? null;
