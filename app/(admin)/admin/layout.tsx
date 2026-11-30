// GitHub #73 (Epic #77): shell of the admin console.
//
// Access is decided server-side by the `admin-api` Edge Function (admin
// role + MFA level); this layout only picks what to render:
//   unauthenticated -> login (proxy.ts normally redirects earlier)
//   forbidden       -> 404, the console stays invisible
//   mfa_required    -> set up / enter the second factor
//   admin           -> the console
import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getRepositories } from "@/lib/application/server";
import { getEffectiveLanguageCode } from "@/lib/application/language";
import { getAdminAccess, getAdminMfaState } from "@/lib/application/admin";
import { MfaGate } from "@/components/admin/MfaGate";
import { admin, t } from "@/lib/i18n";
import { ink, tint } from "@/lib/ui/colorful";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const repos = await getRepositories();
  const headerList = await headers();
  const [lang, access] = await Promise.all([
    getEffectiveLanguageCode(repos, headerList.get("accept-language")),
    getAdminAccess(repos),
  ]);

  if (access === "unauthenticated") redirect("/login?redirectTo=/admin");
  if (access === "forbidden") notFound();

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-line" style={{ background: tint("--danger", 8) }}>
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-6 py-3">
          <Link href="/admin" className="flex items-center gap-2 font-semibold">
            <ShieldCheck size={20} strokeWidth={1.8} aria-hidden="true" style={{ color: ink("--danger") }} />
            Tiqloo {t(lang, admin.pageTitle)}
            <span className="rounded-full px-2 py-0.5 text-xs" style={{ background: tint("--danger", 20), color: ink("--danger") }}>
              {t(lang, admin.badge)}
            </span>
          </Link>
          <Link href="/dashboard" className="text-sm text-text-secondary hover:text-foreground">
            {t(lang, admin.backToDashboard)}
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-8">
        {access === "mfa_required" ? (
          <MfaGate lang={lang} verifiedFactorId={(await getAdminMfaState(repos)).verifiedFactorId} />
        ) : (
          children
        )}
      </main>
    </div>
  );
}
