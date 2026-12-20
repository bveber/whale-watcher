// Firebase Authentication over its REST API: password sign-in to the shared
// logbook account (spec 003 Q4, Q5, FR-30) and ID-token refresh. No Firebase
// library (Q13).

import { post } from "./http.js";

const SIGN_IN_URL = "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword";
const REFRESH_URL = "https://securetoken.googleapis.com/v1/token";

/** Refresh a minute early, so a token never expires mid-request. */
const EARLY_MS = 60_000;

const expiresAt = (seconds, now) => now + Number(seconds) * 1000 - EARLY_MS;

export async function signInWithPassword({ fetch, apiKey, email, password, now = Date.now() }) {
  const data = await post(fetch, `${SIGN_IN_URL}?key=${encodeURIComponent(apiKey)}`, {
    json: { email, password, returnSecureToken: true },
  });
  return {
    uid: data.localId,
    email: data.email,
    refreshToken: data.refreshToken,
    idToken: data.idToken,
    expiresAt: expiresAt(data.expiresIn, now),
  };
}

export async function refreshIdToken({ fetch, apiKey, refreshToken, now = Date.now() }) {
  const data = await post(fetch, `${REFRESH_URL}?key=${encodeURIComponent(apiKey)}`, {
    form: { grant_type: "refresh_token", refresh_token: refreshToken },
  });
  return {
    uid: data.user_id,
    refreshToken: data.refresh_token,
    idToken: data.id_token,
    expiresAt: expiresAt(data.expires_in, now),
  };
}

const WRONG_DETAILS = new Set([
  "INVALID_LOGIN_CREDENTIALS",
  "EMAIL_NOT_FOUND",
  "INVALID_PASSWORD",
  "INVALID_EMAIL",
  "MISSING_PASSWORD",
  "MISSING_EMAIL",
]);

/** Which plain message the Backup screen shows for a failed sign-in. */
export function signInProblem(err) {
  if (err?.noAnswer) return "noSignal";
  if (WRONG_DETAILS.has(err?.code)) return "wrongDetails";
  if (err?.code === "TOO_MANY_ATTEMPTS_TRY_LATER") return "tooManyTries";
  if (err?.code === "USER_DISABLED") return "accountOff";
  return "other";
}

/** The saved sign-in no longer works (password changed, account removed or turned off): sign in again. */
export function needsSignInAgain(err) {
  return ["TOKEN_EXPIRED", "INVALID_REFRESH_TOKEN", "USER_NOT_FOUND", "USER_DISABLED"].includes(err?.code);
}
