import assert from "node:assert/strict";
import test from "node:test";
import { getMacosUpdateManifest, getPublicMacosRelease } from "./macos-release.ts";

test("release stays hidden until all public metadata is complete", () => {
  assert.equal(getPublicMacosRelease({}), null);
  assert.equal(getPublicMacosRelease({ NEXT_PUBLIC_MACOS_DOWNLOAD_URL: "https://example.com/app.dmg" }), null);
});

test("release rejects non-HTTPS download URLs", () => {
  assert.equal(getPublicMacosRelease({
    NEXT_PUBLIC_MACOS_DOWNLOAD_URL: "http://example.com/app.dmg",
    NEXT_PUBLIC_MACOS_APP_VERSION: "1.0.0-beta.1",
    NEXT_PUBLIC_MACOS_MIN_VERSION: "14.0",
    NEXT_PUBLIC_MACOS_FILE_SIZE: "24 MB",
    NEXT_PUBLIC_MACOS_SHA256: "a".repeat(64),
  }), null);
});

test("release exposes a complete signed-download configuration", () => {
  assert.deepEqual(getPublicMacosRelease({
    NEXT_PUBLIC_MACOS_DOWNLOAD_URL: "https://downloads.tiqloo.com/Tiqloo.dmg",
    NEXT_PUBLIC_MACOS_APP_VERSION: "1.0.0-beta.1",
    NEXT_PUBLIC_MACOS_MIN_VERSION: "14.0",
    NEXT_PUBLIC_MACOS_FILE_SIZE: "24 MB",
    NEXT_PUBLIC_MACOS_SHA256: "A".repeat(64),
  }), {
    downloadUrl: "https://downloads.tiqloo.com/Tiqloo.dmg",
    version: "1.0.0-beta.1",
    minimumMacos: "14.0",
    fileSize: "24 MB",
    sha256: "a".repeat(64),
    notarized: false,
  });
});

test("release only claims notarization when explicitly configured", () => {
  const base = {
    NEXT_PUBLIC_MACOS_DOWNLOAD_URL: "https://downloads.tiqloo.com/Tiqloo.dmg",
    NEXT_PUBLIC_MACOS_APP_VERSION: "1.0.0",
    NEXT_PUBLIC_MACOS_MIN_VERSION: "14.0",
    NEXT_PUBLIC_MACOS_FILE_SIZE: "24 MB",
    NEXT_PUBLIC_MACOS_SHA256: "a".repeat(64),
  };
  assert.equal(getPublicMacosRelease(base)?.notarized, false);
  assert.equal(getPublicMacosRelease({ ...base, NEXT_PUBLIC_MACOS_NOTARIZED: "yes" })?.notarized, false);
  assert.equal(getPublicMacosRelease({ ...base, NEXT_PUBLIC_MACOS_NOTARIZED: "true" })?.notarized, true);
});

test("release rejects an invalid checksum", () => {
  assert.equal(getPublicMacosRelease({
    NEXT_PUBLIC_MACOS_DOWNLOAD_URL: "https://downloads.tiqloo.com/Tiqloo.dmg",
    NEXT_PUBLIC_MACOS_APP_VERSION: "1.0.0-beta.1",
    NEXT_PUBLIC_MACOS_MIN_VERSION: "14.0",
    NEXT_PUBLIC_MACOS_FILE_SIZE: "24 MB",
    NEXT_PUBLIC_MACOS_SHA256: "not-a-checksum",
  }), null);
});

// GitHub #83: update manifest for the Mac app
const complete = {
  NEXT_PUBLIC_MACOS_DOWNLOAD_URL: "https://downloads.tiqloo.com/Tiqloo-1.0.0-beta.5.dmg",
  NEXT_PUBLIC_MACOS_APP_VERSION: "1.0.0-beta.5",
  NEXT_PUBLIC_MACOS_MIN_VERSION: "14.0",
  NEXT_PUBLIC_MACOS_FILE_SIZE: "6 MB",
  NEXT_PUBLIC_MACOS_SHA256: "b".repeat(64),
};

test("update manifest is null without a complete release", () => {
  assert.equal(getMacosUpdateManifest({}), null);
});

test("update manifest mirrors the release and links the download page", () => {
  assert.deepEqual(getMacosUpdateManifest({ ...complete, NEXT_PUBLIC_SITE_URL: "https://tiqloo.com/" }), {
    version: "1.0.0-beta.5",
    downloadUrl: "https://downloads.tiqloo.com/Tiqloo-1.0.0-beta.5.dmg",
    downloadPageUrl: "https://tiqloo.com/download",
    sha256: "b".repeat(64),
    minimumMacos: "14.0",
    minimumAppVersion: null,
    notarized: false,
  });
  assert.equal(getMacosUpdateManifest(complete)?.downloadPageUrl, "https://tiqloo.com/download");
});

test("update manifest accepts only semver minimum app versions", () => {
  const min = (value: string) => getMacosUpdateManifest({ ...complete, NEXT_PUBLIC_MACOS_MIN_APP_VERSION: value })?.minimumAppVersion;
  assert.equal(min("1.0.0-beta.4"), "1.0.0-beta.4");
  assert.equal(min(" 1.2.3 "), "1.2.3");
  assert.equal(min(""), null);
  assert.equal(min("beta.4"), null);
  assert.equal(min("1.0"), null);
  assert.equal(min("1.0.0-"), null);
});
