// Minimal hash router: "#/setup/kai" -> matching route's render().
//
// Hash routes need no server rewrites, so they work on GitHub Pages, inside
// PR preview subfolders, and offline from the service-worker cache.
// A render() may return a cleanup function, called before the next screen.

export function createRouter(root, routes, notFound) {
  let cleanup = null;
  let renderId = 0;

  async function render() {
    const path = location.hash.replace(/^#/, "") || "/";
    const id = ++renderId;

    if (typeof cleanup === "function") cleanup();
    cleanup = null;

    for (const route of routes) {
      const match = route.pattern.exec(path);
      if (match) {
        const result = await route.render(root, ...match.slice(1));
        // Ignore a slow render that a newer navigation has already replaced.
        if (id === renderId) cleanup = result;
        else if (typeof result === "function") result();
        return;
      }
    }
    notFound();
  }

  window.addEventListener("hashchange", render);
  return { start: render };
}

/**
 * Go to `path`. `state` is stored on the new history entry (history.state),
 * e.g. so a screen can tell it was opened from a list and Back should return there.
 */
export function navigate(path, { replace = false, state } = {}) {
  const hash = `#${path}`;
  if (location.hash === hash) {
    // Same route: hashchange won't fire, so re-render explicitly.
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else if (replace || state) {
    history[replace ? "replaceState" : "pushState"](state ?? null, "", hash);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    location.hash = hash;
  }
}
