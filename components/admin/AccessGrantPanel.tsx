"use client";

// GitHub #75 (Epic #77, decision D10): courtesy access in the customer
// detail — grant access until a day (also covers "extend trial") and end
// an active grant. Both need a reason; admin-api writes the audit log.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { getRepositories } from "@/lib/application/client";
import { grantAdminAccess, revokeAdminAccessGrant } from "@/lib/application/admin";
import { isGrantActive, type AdminAccessGrant } from "@/lib/domain/admin";
import { ApplicationError } from "@/lib/domain/application-error";
import { fromDayAndTimeInput } from "@/lib/format";
import { admin, t, type Lang } from "@/lib/i18n";
import { primaryButtonClass } from "@/lib/ui/button-styles";
import { ink, tint } from "@/lib/ui/colorful";

const inputClass =
  "rounded-md border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-foreground/40";

// Validation messages are expected input feedback; only unexpected
// failures go to the console.
function errorText(lang: Lang, err: unknown): string {
  if (err instanceof ApplicationError) {
    if (err.message === "grant_until") return t(lang, admin.grantUntilError);
    if (err.message === "grant_reason") return t(lang, admin.grantReasonError);
  }
  console.error(err);
  return t(lang, admin.grantError);
}

export function AccessGrantPanel({
  lang,
  locale,
  userId,
  grants,
  defaultUntilDay,
  nowIso,
}: {
  lang: Lang;
  locale: string;
  userId: string;
  grants: AdminAccessGrant[];
  defaultUntilDay: string;
  nowIso: string;
}) {
  const router = useRouter();
  const now = new Date(nowIso);
  const [untilDay, setUntilDay] = useState(defaultUntilDay);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [revokeReason, setRevokeReason] = useState("");

  const date = (iso: string) => new Date(iso).toLocaleDateString(locale, { day: "2-digit", month: "long", year: "numeric" });

  async function grant(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      await grantAdminAccess(getRepositories(), userId, fromDayAndTimeInput(untilDay, "23:59"), reason);
      setReason("");
      router.refresh();
    } catch (err) {
      setError(errorText(lang, err));
    } finally {
      setPending(false);
    }
  }

  async function revoke(grantId: string) {
    setError(null);
    setPending(true);
    try {
      await revokeAdminAccessGrant(getRepositories(), grantId, revokeReason);
      setRevoking(null);
      setRevokeReason("");
      router.refresh();
    } catch (err) {
      setError(errorText(lang, err));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">{t(lang, admin.grantsTitle)}</h2>
        <p className="text-sm text-text-secondary">{t(lang, admin.grantsIntro)}</p>
      </div>

      <form onSubmit={grant} noValidate className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t(lang, admin.grantUntilLabel)}
          <input type="date" value={untilDay} onChange={(e) => setUntilDay(e.target.value)} className={inputClass} />
        </label>
        <label className="flex min-w-64 flex-1 flex-col gap-1 text-sm font-medium">
          {t(lang, admin.grantReasonLabel)}
          <input
            value={reason}
            maxLength={500}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t(lang, admin.grantReasonPlaceholder)}
            className={inputClass}
          />
        </label>
        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending ? t(lang, admin.grantWorking) : t(lang, admin.grantSubmit)}
        </button>
      </form>

      {error && (
        <p role="alert" className="text-sm" style={{ color: ink("--danger") }}>
          {error}
        </p>
      )}

      {grants.length === 0 ? (
        <p className="text-sm text-text-secondary">{t(lang, admin.grantNone)}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {grants.map((grant) => {
            const active = isGrantActive(grant, now);
            const state = grant.revokedAt ? admin.grantStateRevoked : active ? admin.grantStateActive : admin.grantStateExpired;
            const token = active ? "--success" : "--chart-standard";
            return (
              <li key={grant.id} className="flex flex-col gap-2 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium">{t(lang, admin.grantActiveUntil).replace("{d}", date(grant.grantedUntil))}</span>
                  <span className="rounded-full px-2 py-0.5 text-xs" style={{ background: tint(token, 18), color: ink(token) }}>
                    {t(lang, state)}
                  </span>
                  {active && revoking !== grant.id && (
                    <button
                      type="button"
                      onClick={() => {
                        setRevoking(grant.id);
                        setRevokeReason("");
                      }}
                      className="ml-auto text-sm text-danger hover:underline"
                    >
                      {t(lang, admin.grantRevoke)}
                    </button>
                  )}
                </div>
                <p className="text-sm text-text-secondary">{grant.reason}</p>
                <p className="text-xs text-text-secondary">
                  {t(lang, admin.grantBy).replace("{d}", date(grant.createdAt)).replace("{who}", grant.grantedByEmail ?? "–")}
                  {grant.revokeReason && <> · {t(lang, admin.grantRevokedReason).replace("{r}", grant.revokeReason)}</>}
                </p>
                {revoking === grant.id && (
                  <div className="flex flex-wrap items-end gap-2">
                    <label className="flex min-w-64 flex-1 flex-col gap-1 text-sm font-medium">
                      {t(lang, admin.grantRevokeReasonLabel)}
                      <input value={revokeReason} maxLength={500} onChange={(e) => setRevokeReason(e.target.value)} className={inputClass} />
                    </label>
                    <button type="button" disabled={pending} onClick={() => revoke(grant.id)} className={primaryButtonClass}>
                      {t(lang, admin.grantRevokeConfirm)}
                    </button>
                    <button type="button" onClick={() => setRevoking(null)} className="text-sm text-text-secondary hover:underline">
                      {t(lang, admin.cancel)}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
