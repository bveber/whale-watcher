// Smoke tests for the web app shell. Run with `npm test` (Node 18+, no deps).

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const WEB = fileURLToPath(new URL("../web/", import.meta.url));
const read = (rel) => readFileSync(join(WEB, rel), "utf8");

test("home screen renders exactly the two FR-1 actions", () => {
  const html = read("index.html");
  const labels = [...html.matchAll(/<button\b[^>]*>([^<]*)<\/button>/g)].map((m) => m[1].trim());
  assert.deepEqual(labels, ["Log a trip", "Review"]);
});

test("index.html is set up for phones", () => {
  const html = read("index.html");
  assert.match(html, /<meta name="viewport" content="[^"]*width=device-width/);
  assert.match(html, /<link rel="manifest" href="manifest\.webmanifest">/);
  assert.match(html, /<link rel="apple-touch-icon" href="icons\/apple-touch-icon\.png">/);
});

test("manifest is valid, portrait, standalone, and its icons exist", () => {
  const manifest = JSON.parse(read("manifest.webmanifest"));
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.orientation, "portrait");
  assert.ok(manifest.icons.length > 0);
  for (const icon of manifest.icons) {
    assert.ok(existsSync(join(WEB, icon.src)), `missing manifest icon: ${icon.src}`);
  }
});

test("every service-worker precache entry exists on disk", () => {
  const sw = read("sw.js");
  const block = sw.match(/const PRECACHE_URLS = \[([\s\S]*?)\];/);
  assert.ok(block, "PRECACHE_URLS array not found in sw.js");
  const urls = [...block[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(urls.length > 0);
  for (const url of urls) {
    const rel = url === "./" ? "index.html" : url.replace(/^\.\//, "");
    assert.ok(existsSync(join(WEB, rel)), `precached file missing: ${url}`);
  }
});
