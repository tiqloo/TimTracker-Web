export interface MacosRelease {
  downloadUrl: string;
  version: string;
  minimumMacos: string;
  fileSize: string;
  sha256: string;
  // false = ad-hoc signed beta (macOS warns on first launch). Only an
  // explicit NEXT_PUBLIC_MACOS_NOTARIZED=true claims Apple notarization.
  notarized: boolean;
}

export function getPublicMacosRelease(
  env: Record<string, string | undefined> = process.env,
): MacosRelease | null {
  const downloadUrl = env.NEXT_PUBLIC_MACOS_DOWNLOAD_URL?.trim();
  const version = env.NEXT_PUBLIC_MACOS_APP_VERSION?.trim();
  const minimumMacos = env.NEXT_PUBLIC_MACOS_MIN_VERSION?.trim();
  const fileSize = env.NEXT_PUBLIC_MACOS_FILE_SIZE?.trim();
  const sha256 = env.NEXT_PUBLIC_MACOS_SHA256?.trim().toLowerCase();

  if (!downloadUrl || !version || !minimumMacos || !fileSize || !sha256) return null;
  if (!/^[a-f0-9]{64}$/.test(sha256)) return null;

  try {
    const parsed = new URL(downloadUrl);
    if (parsed.protocol !== "https:") return null;
  } catch {
    return null;
  }

  const notarized = env.NEXT_PUBLIC_MACOS_NOTARIZED?.trim().toLowerCase() === "true";

  return { downloadUrl, version, minimumMacos, fileSize, sha256, notarized };
}

// GitHub #83: machine-readable "latest version" answer for the Mac app's
// update hint (tiqloo/TimTracker#27). Built from the same variables as the
// download page, so a release never needs a second upload step.
// Contract with the Mac app: only add fields, never rename or remove.
export interface MacosUpdateManifest {
  version: string;
  downloadUrl: string;
  downloadPageUrl: string;
  sha256: string;
  minimumMacos: string;
  // Installed app versions below this get a non-dismissable "please
  // update" hint. null = no minimum enforced.
  minimumAppVersion: string | null;
  notarized: boolean;
}

const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;

const DEFAULT_SITE_URL = "https://tiqloo.com";

export function getMacosUpdateManifest(
  env: Record<string, string | undefined> = process.env,
): MacosUpdateManifest | null {
  const release = getPublicMacosRelease(env);
  if (!release) return null;

  const minimum = env.NEXT_PUBLIC_MACOS_MIN_APP_VERSION?.trim();
  const siteUrl = (env.NEXT_PUBLIC_SITE_URL?.trim() || DEFAULT_SITE_URL).replace(/\/+$/, "");

  return {
    version: release.version,
    downloadUrl: release.downloadUrl,
    downloadPageUrl: `${siteUrl}/download`,
    sha256: release.sha256,
    minimumMacos: release.minimumMacos,
    minimumAppVersion: minimum && SEMVER.test(minimum) ? minimum : null,
    notarized: release.notarized,
  };
}
