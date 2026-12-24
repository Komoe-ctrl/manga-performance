"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, LogOut, ShieldCheck } from "lucide-react";
import { AUDIT_ROLE, isClientRole } from "@manga/core/roles";
import { fetchCurrentUser, needsTwoFactor, opensBackOffice } from "@/lib/auth/auth-client";
import { useSession } from "@/lib/auth/session";
import {
  confirmTwoFactorEnrolment,
  currentBackOfficeSession,
  disableTwoFactor,
  regenerateBackupCodes,
  signOutEverywhere,
  startTwoFactorEnrolment,
  type TwoFactorEnrolment,
} from "@/lib/services";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

const BackupCodes = ({ codes }: { codes: string[] }) => (
  <code className="mt-1 grid grid-cols-2 gap-1 rounded bg-muted p-2 font-mono text-xs">
    {codes.map((c) => <span key={c}>{c}</span>)}
  </code>
);

/** Asks the password again before a sensitive change. */
function PasswordForm({ id, submit, onSubmit, children }: { id: string; submit: string; onSubmit: (password: string) => Promise<string | null>; children: React.ReactNode }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        setPending(true);
        const failure = await onSubmit(password);
        setPending(false);
        setPassword("");
        if (failure) setError(failure);
      }}
    >
      {children}
      <Field label="Mot de passe" htmlFor={id}>
        <Input id={id} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={pending || !password}>{submit}</Button>
    </form>
  );
}

function Enrolment({ mandatory, onDone }: { mandatory: boolean; onDone: () => void | Promise<void> }) {
  const [code, setCode] = useState("");
  const [enrolment, setEnrolment] = useState<TwoFactorEnrolment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!enrolment) {
    return (
      <PasswordForm
        id="setup-password"
        submit="Continuer"
        onSubmit={async (password) => {
          const result = await startTwoFactorEnrolment(password);
          if (!result.ok) return result.message;
          setEnrolment(result.enrolment);
          return null;
        }}
      >
        <p className="text-sm text-muted-foreground">
          {mandatory ? "La double authentification est obligatoire pour accéder au back-office." : "La double authentification est facultative : elle protège votre compte même si votre mot de passe est découvert."}{" "}
          Confirmez votre mot de passe pour commencer.
        </p>
      </PasswordForm>
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        setPending(true);
        const result = await confirmTwoFactorEnrolment(code);
        setPending(false);
        if (!result.ok) return setError(result.message);
        onDone();
      }}
    >
      <ol className="list-decimal space-y-3 pl-5 text-sm">
        <li>
          Dans votre application d&apos;authentification (Google Authenticator, Microsoft Authenticator…), ajoutez un compte
          avec cette clé :
          <code className="mt-1 block break-all rounded bg-muted p-2 font-mono text-xs">{enrolment.secret}</code>
        </li>
        <li>
          Conservez ces codes de secours dans un endroit sûr, hors de votre téléphone. Chacun ne sert qu&apos;une fois et
          remplace le code de l&apos;application si vous perdez votre téléphone :
          <BackupCodes codes={enrolment.backupCodes} />
        </li>
        <li>Saisissez le code à 6 chiffres affiché par l&apos;application.</li>
      </ol>
      <Field label="Code à 6 chiffres" htmlFor="setup-code">
        <div className="relative">
          <ShieldCheck className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" aria-hidden />
          <Input id="setup-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="pl-9 tracking-widest" value={code} onChange={(e) => setCode(e.target.value)} />
        </div>
      </Field>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={pending || code.trim().length !== 6}>
        <KeyRound className="mr-2 h-4 w-4" aria-hidden /> Activer la double authentification
      </Button>
    </form>
  );
}

function Manage({ mandatory, onDisabled }: { mandatory: boolean; onDisabled: () => void }) {
  const [task, setTask] = useState<"codes" | "disable" | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);

  if (codes) {
    return (
      <div className="space-y-3 text-sm" role="status">
        <p>Voici vos nouveaux codes de secours. Les anciens ne fonctionnent plus. Ils ne seront plus affichés : notez-les maintenant.</p>
        <BackupCodes codes={codes} />
        <Button type="button" variant="outline" onClick={() => { setCodes(null); setTask(null); }}>C&apos;est noté</Button>
      </div>
    );
  }
  if (task === "codes") {
    return (
      <PasswordForm
        id="codes-password"
        submit="Créer de nouveaux codes"
        onSubmit={async (password) => {
          const result = await regenerateBackupCodes(password);
          if (!result.ok) return result.message;
          setCodes(result.codes);
          return null;
        }}
      >
        <p className="text-sm text-muted-foreground">Les codes de secours actuels cesseront de fonctionner.</p>
      </PasswordForm>
    );
  }
  if (task === "disable") {
    return (
      <PasswordForm
        id="disable-password"
        submit={mandatory ? "Changer de téléphone" : "Désactiver"}
        onSubmit={async (password) => {
          const result = await disableTwoFactor(password);
          if (!result.ok) return result.message;
          onDisabled();
          return null;
        }}
      >
        <p className="text-sm text-muted-foreground">
          {mandatory
            ? "L'ancien téléphone ne donnera plus de code valable. Vous devrez aussitôt enregistrer le nouveau : le back-office reste fermé d'ici là."
            : "Seul votre mot de passe protégera votre compte."}
        </p>
      </PasswordForm>
    );
  }
  return (
    <div className="space-y-3">
      <p className="flex items-center gap-2 rounded-lg bg-muted p-3 text-sm font-medium"><ShieldCheck className="h-4 w-4 text-success" aria-hidden /> La double authentification est activée.</p>
      <Button type="button" variant="outline" className="w-full" onClick={() => setTask("codes")}>Créer de nouveaux codes de secours</Button>
      <Button type="button" variant="outline" className="w-full" onClick={() => setTask("disable")}>{mandatory ? "Changer de téléphone" : "Désactiver la double authentification"}</Button>
    </div>
  );
}

function SignOutEverywhere({ loginHref }: { loginHref: string }) {
  const router = useRouter();
  const { signOut } = useSession();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  return (
    <div className="mt-6 border-t border-border pt-4">
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={pending}
        onClick={async () => {
          if (!window.confirm("Fermer votre session sur tous les appareils, y compris celui-ci ? Vous devrez vous reconnecter.")) return;
          setPending(true);
          const result = await signOutEverywhere().catch(() => ({ ok: false as const, error: "Une erreur est survenue. Réessayez." }));
          setPending(false);
          if (!result.ok) return setError(result.error);
          signOut();
          router.replace(loginHref);
        }}
      >
        <LogOut className="h-4 w-4" aria-hidden /> Se déconnecter de tous les appareils
      </Button>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}

/** Account security: two-factor authentication (mandatory for the consultant, optional for clients) and open sessions. */
export function AccountSecurity({ space }: { space: "admin" | "client" }) {
  const router = useRouter();
  const { signIn } = useSession();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [mandatory, setMandatory] = useState(space === "admin");
  const [auditor, setAuditor] = useState(false);
  const loginHref = space === "admin" ? "/admin/connexion" : "/espace-client/connexion";

  useEffect(() => {
    fetchCurrentUser()
      .catch(() => null)
      .then((user) => {
        if (!user || (space === "admin" ? !opensBackOffice(user) : !isClientRole(user.role))) return router.replace(loginHref);
        setMandatory(space === "admin" && needsTwoFactor(user));
        setAuditor(user.role === AUDIT_ROLE);
        setEnabled(user.twoFactorEnabled);
      });
  }, [router, space, loginHref]);

  if (enabled === null) return <p className="text-sm text-muted-foreground">Chargement…</p>;

  return (
    <>
      {enabled && auditor ? (
        <p className="rounded-lg bg-muted p-3 text-sm">La double authentification est activée. Ce compte d&apos;audit est temporaire et en lecture seule : ses réglages ne se modifient pas.</p>
      ) : enabled ? (
        <Manage mandatory={mandatory} onDisabled={() => setEnabled(false)} />
      ) : (
        <Enrolment
          mandatory={mandatory}
          onDone={async () => {
            if (space === "client") return setEnabled(true);
            signIn(await currentBackOfficeSession());
            router.push("/admin");
          }}
        />
      )}
      {/* A consultant who must still enrol cannot call the server: only sign-in screens are open to them. */}
      {(enabled || !mandatory) && !auditor && <SignOutEverywhere loginHref={loginHref} />}
    </>
  );
}
