import assert from "node:assert/strict";
import test from "node:test";
import { macosLatestResponse } from "./macos-latest.ts";

test("answers 503 no_release without a configured release", async () => {
  const res = macosLatestResponse({});
  assert.equal(res.status, 503);
  assert.equal(res.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(await res.json(), { error: "no_release" });
});

test("answers the manifest with a public cache header", async () => {
  const res = macosLatestResponse({
    NEXT_PUBLIC_MACOS_DOWNLOAD_URL: "https://downloads.tiqloo.com/Tiqloo.dmg",
    NEXT_PUBLIC_MACOS_APP_VERSION: "1.0.0-beta.5",
    NEXT_PUBLIC_MACOS_MIN_VERSION: "14.0",
    NEXT_PUBLIC_MACOS_FILE_SIZE: "6 MB",
    NEXT_PUBLIC_MACOS_SHA256: "c".repeat(64),
    NEXT_PUBLIC_MACOS_MIN_APP_VERSION: "1.0.0-beta.4",
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Cache-Control"), "public, max-age=300, s-maxage=300");
  const body = await res.json();
  assert.equal(body.version, "1.0.0-beta.5");
  assert.equal(body.minimumAppVersion, "1.0.0-beta.4");
  assert.equal(body.downloadPageUrl, "https://tiqloo.com/download");
});
