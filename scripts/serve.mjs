// Zero-dependency static server for web/.
//
//   npm run dev           -> dev mode: live reload, no offline caching
//   npm start             -> production-like: service worker on (test offline)
//   PORT=3000 npm run dev
//
// Dev mode (--dev):
//   - watches web/ and pushes changes to open pages over Server-Sent Events:
//     CSS edits are swapped in place (screen state kept); anything else
//     reloads the page. Trips live in IndexedDB and the screen in the URL
//     hash, so a reload lands back where you were.
//   - injects that small client into HTML responses only (files on disk are
//     untouched), and serves /sw.js as a "kill switch" that removes any
//     service worker and caches left over from `npm start`.
//   - sends Cache-Control: no-store, so every reload gets fresh files.
//
// Listens on all interfaces so a phone on the same Wi-Fi can open the printed
// LAN URL (live reload works there too). Over plain HTTP on a LAN IP the
// browser disables the service worker and GPS (they need HTTPS or localhost).

import { createServer } from "node:http";
import { watch } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { networkInterfaces } from "node:os";
import { basename, extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("../web", import.meta.url)));
const PORT = Number(process.env.PORT) || 8080;
const DEV = process.argv.includes("--dev");
const QUIET = Boolean(process.env.QUIET);
const EVENTS_PATH = "/__dev/events";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

// ---------- Dev mode: live reload ----------

const DEV_CLIENT = `<script>
  // Injected by scripts/serve.mjs --dev (not in the deployed app).
  window.__WWL_DEV__ = true;
  (() => {
    navigator.serviceWorker?.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
    window.caches?.keys().then((keys) => keys.forEach((k) => caches.delete(k)));
    const events = new EventSource("${EVENTS_PATH}");
    let lost = false;
    events.addEventListener("css", () => {
      for (const link of document.querySelectorAll('link[rel="stylesheet"]')) {
        const url = new URL(link.href);
        url.searchParams.set("v", Date.now());
        link.href = url.href;
      }
    });
    events.addEventListener("reload", () => location.reload());
    events.onerror = () => { lost = true; };
    events.onopen = () => { if (lost) location.reload(); }; // server restarted
  })();
</script>
`;

// Replaces any previously installed service worker, wipes its caches, then
// unregisters itself and reloads open pages so they fetch fresh files.
const KILL_SWITCH_SW = `self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    await self.clients.claim(); // navigate() only works on pages this worker controls
    for (const key of await caches.keys()) await caches.delete(key);
    await self.registration.unregister();
    for (const client of await self.clients.matchAll({ type: "window" })) client.navigate(client.url);
  })());
});
`;

const devClients = new Set();

function broadcast(event) {
  for (const res of devClients) res.write(`event: ${event}\ndata: ${Date.now()}\n\n`);
}

function startWatching() {
  let timer = null;
  let pending = new Set();
  watch(ROOT, { recursive: true }, (_type, filename) => {
    if (!filename) return;
    const name = basename(filename);
    if (name.startsWith(".") || name.endsWith("~") || name.endsWith(".swp")) return; // editor/OS noise
    pending.add(filename);
    clearTimeout(timer);
    timer = setTimeout(() => {
      const changed = [...pending];
      pending = new Set();
      const cssOnly = changed.every((f) => f.endsWith(".css"));
      broadcast(cssOnly ? "css" : "reload");
      console.log(`↻ ${cssOnly ? "css" : "reload"}: ${changed.join(", ")}`);
    }, 80);
  });
}

function handleEvents(req, res) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-store",
    Connection: "keep-alive",
  });
  res.write("retry: 500\n\n");
  devClients.add(res);
  req.on("close", () => devClients.delete(res));
}

// Keep idle connections alive through proxies/sleepy Wi-Fi.
if (DEV) setInterval(() => devClients.forEach((res) => res.write(": ping\n\n")), 25_000).unref();

// ---------- Static files ----------

async function resolveFile(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  const filePath = normalize(join(ROOT, decoded));
  if (filePath !== ROOT && !filePath.startsWith(ROOT + sep)) {
    return null; // path traversal attempt
  }
  try {
    const info = await stat(filePath);
    return info.isDirectory() ? join(filePath, "index.html") : filePath;
  } catch {
    return null;
  }
}

const server = createServer(async (req, res) => {
  const path = (req.url ?? "/").split("?")[0];
  if (DEV && path === EVENTS_PATH) {
    handleEvents(req, res);
    return;
  }

  const headers = { "Cache-Control": DEV ? "no-store" : "no-cache" };
  try {
    if (DEV && path === "/sw.js") {
      res.writeHead(200, { ...headers, "Content-Type": MIME_TYPES[".js"] });
      res.end(KILL_SWITCH_SW);
    } else {
      const filePath = await resolveFile(req.url ?? "/");
      if (!filePath) throw new Error("not found");
      let body = await readFile(filePath);
      if (DEV && extname(filePath) === ".html") {
        body = body.toString("utf8").replace("</head>", `${DEV_CLIENT}</head>`);
      }
      res.writeHead(200, { ...headers, "Content-Type": MIME_TYPES[extname(filePath)] ?? "application/octet-stream" });
      res.end(body);
    }
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  }
  if (!QUIET) console.log(`${res.statusCode} ${req.method} ${req.url}`);
});

server.listen(PORT, "0.0.0.0", () => {
  if (DEV) startWatching();
  console.log(`Serving ${ROOT}${DEV ? "  [dev: live reload on, offline caching off]" : ""}`);
  console.log(`  Local:   http://localhost:${PORT}/`);
  for (const addrs of Object.values(networkInterfaces())) {
    for (const addr of addrs ?? []) {
      if (addr.family === "IPv4" && !addr.internal) {
        console.log(`  Network: http://${addr.address}:${PORT}/  (no GPS or offline mode over plain HTTP)`);
      }
    }
  }
});
