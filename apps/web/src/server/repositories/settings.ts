import { settingsSchema, type Settings } from "@manga/validation";
import type { PrismaClient } from "@manga/db";
import { contactInfo, DEFAULT_WHATSAPP_MESSAGE } from "@/lib/content/site";
import { DEFAULT_KEY_FIGURES, defaultIdentitySettings, defaultPublicPages, withDefaults } from "@/lib/content/public-profile";

const KEY = "cabinet";

/** Same defaults as the front mock, so switching `DATA_SOURCE` does not change the first load. */
/** Until the first save, the contact address is the one of the server environment: never one written in the code. */
const contactEmail = (): string => process.env.CONTACT_EMAIL ?? "";

export const DEFAULT_SETTINGS: Settings = {
  cabinetName: "MANGA PERFORMANCE",
  address: "Abidjan, Côte d'Ivoire",
  phone: contactInfo.phone,
  email: "",
  logoName: "",
  // TODO(client): follow-ups are internal reminders only. Does the client want automatic
  // emails to the prospect instead? (spec, section 14)
  followUps: { j7: true, j15: true, j30: false },
  vatPercent: 18,
  invoiceMentions: "",
  bankDetails: "[À fournir par le client]",
  whatsappNumber: contactInfo.whatsappNumber,
  whatsappMessage: DEFAULT_WHATSAPP_MESSAGE,
  keyFigures: DEFAULT_KEY_FIGURES,
  publicPages: defaultPublicPages(),
  publicIdentity: defaultIdentitySettings(),
  editorialVoice: "je",
  // The period is a legal choice of the firm: nothing is erased until it is made.
  lostProspectRetentionMonths: null,
};

/** Cabinet settings: one JSON value, validated by zod on the way in and out. */
export function createSettingsRepository(prisma: PrismaClient) {
  return {
    async get(): Promise<Settings> {
      const row = await prisma.setting.findUnique({ where: { key: KEY } });
      const defaults = { ...DEFAULT_SETTINGS, email: contactEmail() };
      const parsed = settingsSchema.safeParse(withDefaults(defaults, row?.value));
      return parsed.success ? parsed.data : defaults;
    },

    async save(settings: Settings): Promise<Settings> {
      const value = settingsSchema.parse(settings);
      await prisma.setting.upsert({
        where: { key: KEY },
        create: { key: KEY, value },
        update: { value },
      });
      return value;
    },
  };
}

export type SettingsRepository = ReturnType<typeof createSettingsRepository>;
