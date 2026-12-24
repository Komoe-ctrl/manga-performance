import { MessageCircle } from "lucide-react";
import { whatsAppUrl } from "@/lib/content/whatsapp";
import { buttonVariants } from "@/components/ui/button";
import { FromProfile } from "./from-profile";

export const WhatsAppFab = () => (
  <FromProfile>
    {({ whatsapp }) => {
      const href = whatsAppUrl(whatsapp);
      return href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Nous écrire sur WhatsApp"
          className="fixed bottom-3 right-3 z-50 flex h-11 w-11 items-center sm:bottom-4 sm:right-4 sm:h-12 sm:w-12 justify-center rounded-full bg-accent text-accent-foreground shadow-lg"
        >
          <MessageCircle aria-hidden />
        </a>
      ) : null;
    }}
  </FromProfile>
);

export const WhatsAppButton = ({ message, className }: { message?: string; className?: string }) => (
  <FromProfile>
    {({ whatsapp }) => {
      const href = whatsAppUrl(whatsapp, message);
      return href ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", className })}>
          Écrire sur WhatsApp
        </a>
      ) : null;
    }}
  </FromProfile>
);
