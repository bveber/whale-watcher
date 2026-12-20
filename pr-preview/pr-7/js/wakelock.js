// Keep the screen on while logging (spec 004 Q8). No-op where unsupported.
// The browser drops the lock whenever the page is hidden, so re-acquire it
// when the page becomes visible again.

let sentinel = null;
let wanted = false;

async function acquire() {
  if (!wanted || sentinel || !("wakeLock" in navigator) || document.visibilityState !== "visible") return;
  try {
    sentinel = await navigator.wakeLock.request("screen");
    sentinel.addEventListener("release", () => {
      sentinel = null;
    });
  } catch {
    // Denied (e.g. low battery mode): logging works without it.
  }
}

function onVisibilityChange() {
  if (document.visibilityState === "visible") acquire();
}

export function keepScreenOn() {
  wanted = true;
  document.addEventListener("visibilitychange", onVisibilityChange);
  acquire();
}

export function allowScreenOff() {
  wanted = false;
  document.removeEventListener("visibilitychange", onVisibilityChange);
  sentinel?.release().catch(() => {});
  sentinel = null;
}
