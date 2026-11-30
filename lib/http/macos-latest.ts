import { getMacosUpdateManifest } from "../domain/macos-release.ts";

// GitHub #83: response for GET /api/macos/latest. Public, no session —
// the Mac app asks without being signed in. CDN may cache for 5 minutes.
const CACHE_CONTROL = "public, max-age=300, s-maxage=300";

export function macosLatestResponse(env: Record<string, string | undefined> = process.env): Response {
  const manifest = getMacosUpdateManifest(env);
  if (!manifest) {
    return Response.json({ error: "no_release" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  return Response.json(manifest, { headers: { "Cache-Control": CACHE_CONTROL } });
}
