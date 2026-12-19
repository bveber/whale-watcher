// App entry point.
//
// The service worker caches the app shell so it keeps working with no signal
// on the boat (NFR-1). Browsers only allow service workers on HTTPS or
// localhost, so on a plain-HTTP LAN address this is skipped and the app
// simply runs online-only.

if ("serviceWorker" in navigator && window.isSecureContext) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.error("Service worker registration failed:", err);
    });
  });
}
