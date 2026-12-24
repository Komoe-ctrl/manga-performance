import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

/** Action principale du site, et prise de rendez-vous en second choix. */
export function DiagnosticCta({ secondary, className, primaryClassName, stacked = false }: { secondary: "outline" | "outlineLight"; className?: string; primaryClassName?: string; stacked?: boolean }) {
  const width = stacked ? "w-full" : "max-w-full";
  return (
    <div className={cn("flex flex-wrap gap-3", className)}>
      <Link href="/contact" data-analytics="diagnostic" className={buttonVariants({ variant: "accent", size: "lg", className: cn("h-auto min-h-12 py-2 text-center", width, primaryClassName) })}>
        Demander un diagnostic de gestion <ArrowRight className="h-5 w-5 shrink-0" aria-hidden />
      </Link>
      <Link href="/contact#rendez-vous" data-analytics="appointment" className={buttonVariants({ variant: secondary, size: "lg", className: width })}>
        Prendre rendez-vous
      </Link>
    </div>
  );
}
