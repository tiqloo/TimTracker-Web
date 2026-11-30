"use client";

// GitHub #73 (decision D9): the admin console requires a second factor.
// Shown by the admin layout while the session is only `aal1`:
// - no verified TOTP factor yet -> set one up (QR code + manual key)
// - verified factor exists      -> enter the current 6-digit code
// After a successful verification the session is `aal2`; router.refresh()
// re-runs the server layout, which then renders the console.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getRepositories } from "@/lib/application/client";
import { enrollAdminTotp, verifyAdminTotp } from "@/lib/application/admin";
import type { TotpEnrollment } from "@/lib/domain/admin";
import { admin, t, type Lang } from "@/lib/i18n";
import { primaryButtonClass } from "@/lib/ui/button-styles";
import { ink, tint } from "@/lib/ui/colorful";

// Supabase returns the QR code as an SVG data URL. The CSP does not allow
// data: images, so the SVG is inlined — only if it is plain SVG markup.
// Depending on the auth-js version it is a data URL or raw SVG, with an
// XML declaration and a generator comment in front.
function qrSvgMarkup(qrCode: string): string | null {
  let svg = qrCode;
  if (svg.startsWith("data:")) {
    const comma = svg.indexOf(",");
    if (!svg.startsWith("data:image/svg+xml") || comma < 0) return null;
    svg = svg.slice(comma + 1);
    try {
      svg = decodeURIComponent(svg);
    } catch {
      // Not URI-encoded — use as is.
    }
  }
  const start = svg.indexOf("<svg");
  if (start < 0) return null;
  svg = svg.slice(start);
  if (/<script|\son\w+\s*=|javascript:|<foreignObject/i.test(svg)) return null;
  return svg;
}

export function MfaGate({ lang, verifiedFactorId }: { lang: Lang; verifiedFactorId: string | null }) {
  const router = useRouter();
  const [enrollment, setEnrollment] = useState<TotpEnrollment | null>(null);
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const factorId = verifiedFactorId ?? enrollment?.factorId ?? null;

  async function startSetup() {
    setError(null);
    setPending(true);
    try {
      setEnrollment(await enrollAdminTotp(getRepositories()));
    } catch (err) {
      console.error(err);
      setError(t(lang, admin.mfaError));
    } finally {
      setPending(false);
    }
  }

  async function verify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!factorId) return;
    if (!/^\d{6}$/.test(code.replace(/\s+/g, ""))) {
      setError(t(lang, admin.mfaFormat));
      return;
    }
    setError(null);
    setPending(true);
    try {
      await verifyAdminTotp(getRepositories(), factorId, code);
      router.refresh();
    } catch (err) {
      console.error(err);
      setError(t(lang, admin.mfaWrongCode));
      setPending(false);
    }
  }

  const qr = enrollment ? qrSvgMarkup(enrollment.qrCodeSvg) : null;

  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-4 rounded-2xl p-6" style={{ background: tint("--brand", 10) }}>
      <h1 className="flex items-center gap-2 text-xl font-semibold" style={{ color: ink("--brand") }}>
        <ShieldCheck size={22} strokeWidth={1.8} aria-hidden="true" />
        {t(lang, admin.mfaTitle)}
      </h1>

      {!verifiedFactorId && !enrollment && (
        <>
          <p className="text-sm text-text-secondary">{t(lang, admin.mfaSetupIntro)}</p>
          <div>
            <button type="button" onClick={startSetup} disabled={pending} className={primaryButtonClass}>
              {t(lang, admin.mfaStartSetup)}
            </button>
          </div>
        </>
      )}

      {enrollment && (
        <>
          <p className="text-sm text-text-secondary">{t(lang, admin.mfaSetupIntro)}</p>
          {qr && (
            <div
              aria-label="QR code"
              role="img"
              className="mx-auto size-48 rounded-xl bg-white p-2 [&>svg]:size-full"
              dangerouslySetInnerHTML={{ __html: qr }}
            />
          )}
          <p className="text-xs text-text-secondary">
            {t(lang, admin.mfaSecretLabel)}{" "}
            <span className="break-all font-mono text-foreground">{enrollment.secret}</span>
          </p>
        </>
      )}

      {verifiedFactorId && <p className="text-sm text-text-secondary">{t(lang, admin.mfaVerifyIntro)}</p>}

      {factorId && (
        <form onSubmit={verify} noValidate className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm font-medium">
            {t(lang, admin.mfaCodeLabel)}
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setError(null);
              }}
              className="w-36 rounded-md border border-line bg-surface px-3 py-2 font-mono text-lg tracking-widest outline-none focus:border-foreground/40"
            />
          </label>
          <button type="submit" disabled={pending} className={primaryButtonClass}>
            {pending ? t(lang, admin.mfaWorking) : t(lang, admin.mfaSubmit)}
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="text-sm" style={{ color: ink("--danger") }}>
          {error}
        </p>
      )}
    </section>
  );
}
