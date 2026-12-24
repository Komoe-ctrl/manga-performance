"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail, ShieldCheck } from "lucide-react";
import { useSession } from "@/lib/auth/session";
import { currentBackOfficeSession, signInAdmin, verifyTwoFactorCode } from "@/lib/services";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { Field, Input } from "@/components/ui/field";

/** Compared here, not imported: the build can then drop every trace of the demonstration from the production files. */
const DEMO = process.env.NEXT_PUBLIC_DATA_SOURCE !== "db";
const DEMO_EMAIL = "consultant@manga-performance.example";

/**
 * Connexion du consultant.
 * - `DATA_SOURCE=mock` : simulée, tout mot de passe non vide est accepté.
 * - `DATA_SOURCE=db` : Better Auth, puis code de l'application d'authentification (2FA obligatoire).
 */
export function AdminLogin() {
  const { signIn } = useSession();
  const router = useRouter();
  const [email, setEmail] = useState(DEMO ? DEMO_EMAIL : "");
  const [password, setPassword] = useState(DEMO ? "demo1234" : "");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"password" | "code">("password");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const finish = async () => {
    signIn(await currentBackOfficeSession());
    router.push("/admin");
  };

  async function submitPassword() {
    if (!email.trim() || !password) return setError("Renseignez votre email et votre mot de passe.");
    setPending(true);
    const result = await signInAdmin(email, password);
    setPending(false);
    switch (result.status) {
      case "ok":
        return finish();
      case "two_factor":
        setStep("code");
        return;
      case "enroll":
        return router.push("/admin/securite");
      case "error":
        return setError(result.message);
    }
  }

  async function submitCode() {
    if (!code.trim()) return setError("Saisissez le code de l'application, ou un code de secours.");
    setPending(true);
    const result = await verifyTwoFactorCode(code);
    setPending(false);
    if (!result.ok) return setError(result.message);
    await finish();
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        void (step === "password" ? submitPassword() : submitCode());
      }}
    >
      {step === "password" ? (
        <>
          <Field label="Email" htmlFor="admin-email">
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" aria-hidden />
              <Input id="admin-email" type="email" autoComplete="username" className="pl-9" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </Field>
          <Field label="Mot de passe" htmlFor="admin-password">
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" aria-hidden />
              <PasswordInput id="admin-password" autoComplete="current-password" className="pl-9" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
          </Field>
        </>
      ) : (
        <Field label="Code de l'application d'authentification" htmlFor="admin-code">
          <div className="relative">
            <ShieldCheck className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" aria-hidden />
            <Input
              id="admin-code"
              autoComplete="one-time-code"
              maxLength={11}
              autoFocus
              className="pl-9 tracking-widest"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Téléphone perdu ? Saisissez un de vos codes de secours.</p>
        </Field>
      )}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {step === "password" ? "Se connecter" : "Valider le code"}
      </Button>
      {step === "password" && (
        <p className="text-center text-sm">
          <Link href="/admin/mot-de-passe-oublie" className="text-muted-foreground underline hover:text-primary">Mot de passe oublié ?</Link>
        </p>
      )}
      {DEMO && (
        <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
          Maquette : identifiants de démonstration pré-remplis, cliquez simplement sur « Se connecter ».
        </p>
      )}
    </form>
  );
}
