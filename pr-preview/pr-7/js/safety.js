// Protect saved trips from browser storage eviction (OQ-10, spec 004 Q9).

const BANNER_DISMISSED_KEY = "whale-watch-log:install-banner-dismissed";

/** True when launched from the Home Screen rather than a browser tab. */
export function isInstalled() {
  return window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
}

/** Ask the browser not to evict our data. Best effort; resolves to the outcome. */
export async function requestPersistentStorage() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      return await navigator.storage.persist();
    }
    return (await navigator.storage?.persisted?.()) ?? false;
  } catch {
    return false;
  }
}

export function shouldShowInstallBanner() {
  return !isInstalled() && localStorage.getItem(BANNER_DISMISSED_KEY) !== "1";
}

export function dismissInstallBanner() {
  localStorage.setItem(BANNER_DISMISSED_KEY, "1");
}
