/*
 * Textes en dur du site public qui parlent à la première personne. « je » : le texte d'origine. « nous » : la version
 * proposée, qui n'apparaît que si le cabinet la choisit dans l'admin (Paramètres → Profil du cabinet).
 */

export type EditorialVoice = "je" | "nous";

const TEXTS = {
  bio: {
    je: "Consultant indépendant en Audit, Data Analytique et Contrôle de Gestion, j'accompagne les dirigeants dans la maîtrise des coûts, le pilotage de la trésorerie et la prise de décision basée sur les données.",
    nous: "Cabinet indépendant en Audit, Data Analytique et Contrôle de Gestion, nous accompagnons les dirigeants dans la maîtrise des coûts, le pilotage de la trésorerie et la prise de décision basée sur les données.",
  },
  aboutTeaser: { je: "Qui suis-je ?", nous: "Qui sommes-nous ?" },
  problemsIntro: {
    je: "Les situations dans lesquelles les dirigeants me sollicitent le plus souvent.",
    nous: "Les situations dans lesquelles les dirigeants nous sollicitent le plus souvent.",
  },
  keyMissions: { je: "Mes missions clés", nous: "Nos missions clés" },
  chatSectors: {
    je: "J'interviens auprès des PME et startups, des hôtels, des restaurants et bars, ainsi que des cliniques et centres médicaux.",
    nous: "Nous intervenons auprès des PME et startups, des hôtels, des restaurants et bars, ainsi que des cliniques et centres médicaux.",
  },
  chatProblems: {
    je: "Ce sont exactement les situations pour lesquelles on me sollicite : coûts non maîtrisés, absence de budget prévisionnel, trésorerie tendue, aucun tableau de bord, décisions prises à l'intuition. Parlons de votre cas.",
    nous: "Ce sont exactement les situations pour lesquelles on nous sollicite : coûts non maîtrisés, absence de budget prévisionnel, trésorerie tendue, aucun tableau de bord, décisions prises à l'intuition. Parlons de votre cas.",
  },
  chatMissionsLink: { je: "Voir mes missions clés", nous: "Voir nos missions clés" },
} satisfies Record<string, Record<EditorialVoice, string>>;

export type VoiceText = keyof typeof TEXTS;

export const voiceText = (key: VoiceText, voice: EditorialVoice): string => TEXTS[key][voice];
