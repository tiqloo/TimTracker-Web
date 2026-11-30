const DEFAULT_REDIRECT_TARGET = "/dashboard";

// Ticket 079 (TimTracker-Starter, überarbeitet 2026-09-03): die native
// Mac-App öffnet diese Login-Seite mit `?redirectTo=/auth/desktop-complete`,
// damit ein erfolgreicher Web-Login (E-Mail/Passwort ODER Google) dort statt
// im Dashboard landet und die Session-Tokens zurück an die App reicht.
// Exaktes Match (kein Präfix wie bei /dashboard) — diese Seite hat keine
// Unterrouten.
//
// Ticket 102: ein bereits registrierter, aber noch nicht eingeloggter
// Nutzer, der auf einen Einladungslink klickt, wird zuerst zu
// `/login?redirectTo=/invite/accept?token=...` geschickt — nach
// erfolgreichem Login muss er exakt dorthin zurückkehren, sonst müsste er
// den Link ein zweites Mal anklicken.
//
// Ticket 138: der Unternehmensflow der Registrierung braucht denselben
// Mechanismus. RegisterForm.tsx setzt für diesen Flow
// defaultRedirectTo="/register/company" — dieser Wert muss den gesamten
// Kontobestätigungs-Umweg überleben (E-Mail-Bestätigungslink ->
// /login?redirectTo=/register/company -> LoginForm.tsx erkennt SIGNED_IN
// und navigiert dorthin; Google OAuth -> /auth/callback?next=/register/company
// -> Redirect dorthin) — exakt derselbe Rundlauf wie /invite/accept oben,
// nur für einen frisch registrierten statt einen bereits bestehenden
// Nutzer.
const EXACT_ALLOWED_TARGETS = new Set(["/auth/desktop-complete", "/invite/accept", "/register/company"]);

export function normalizeDashboardRedirect(rawTarget: string | null | undefined): string {
  if (!rawTarget) return DEFAULT_REDIRECT_TARGET;
  let target = rawTarget.trim();
  if (!target || /[\\\u0000-\u001f\u007f]/u.test(target)) return DEFAULT_REDIRECT_TARGET;

  try {
    for (let pass = 0; pass < 3; pass += 1) {
      const decoded = decodeURIComponent(target);
      if (decoded === target) break;
      target = decoded;
    }
  } catch {
    return DEFAULT_REDIRECT_TARGET;
  }

  if (!target.startsWith("/") || target.startsWith("//") || target.includes("\\")) {
    return DEFAULT_REDIRECT_TARGET;
  }

  try {
    const base = new URL("https://timtracker.invalid");
    const resolved = new URL(target, base);
    if (resolved.origin !== base.origin) return DEFAULT_REDIRECT_TARGET;
    if (
      resolved.pathname === "/dashboard" ||
      resolved.pathname.startsWith("/dashboard/") ||
      // GitHub #73: back to the admin console after login.
      resolved.pathname === "/admin" ||
      resolved.pathname.startsWith("/admin/") ||
      EXACT_ALLOWED_TARGETS.has(resolved.pathname)
    ) {
      return `${resolved.pathname}${resolved.search}${resolved.hash}`;
    }
    return DEFAULT_REDIRECT_TARGET;
  } catch {
    return DEFAULT_REDIRECT_TARGET;
  }
}
