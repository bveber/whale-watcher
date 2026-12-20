// The Firebase project that signed-in trips are saved to (spec 003). None of
// these is a secret: the database rules and the logbook's password protect the
// trips. Where to find them: DEV_SETUP §5.1.

export const FIREBASE = {
  apiKey: "AIzaSyAnM8gf4gJKDnA9C6127fiK4TxXk6C5CEM",
  projectId: "whale-watch-log",
  // The one shared logbook account (Q4, Q5): phones type only its password.
  // The project's own domain, so it can never be someone's real mailbox.
  account: "logbook@whale-watch-log.firebaseapp.com",
};

/** False until DEV_SETUP §5.1 is done; the Backup screen then says backup isn't set up. */
export function cloudConfigured(config = FIREBASE) {
  return Boolean(config.apiKey && config.projectId && config.account);
}

/**
 * Where this copy of the app saves, as a path prefix (spec 003 Q12). Only the
 * live app on GitHub Pages saves real trips. PR previews get one test area
 * each, and anything else (localhost, a Wi-Fi address) shares a "dev" area,
 * so testing never touches real trips. A custom domain would need adding here.
 */
export function cloudAreaFor({ hostname, pathname }) {
  const preview = /\/pr-preview\/([^/]+)\//.exec(pathname);
  if (preview) return `previews/${preview[1]}/`;
  return hostname.endsWith(".github.io") ? "" : "previews/dev/";
}
