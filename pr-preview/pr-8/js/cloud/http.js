// One POST to a Google API, with failures turned into a CloudError the
// backup code can reason about (spec 003).

const TIMEOUT_MS = 20_000; // a boat's weak signal can leave a request hanging

export class CloudError extends Error {
  /** `status` is the HTTP status, or 0 when the request never got an answer (no signal). */
  constructor(status, code) {
    super(`Cloud request failed: ${status} ${code}`);
    this.status = status;
    this.code = code;
  }

  get noAnswer() {
    return this.status === 0;
  }
}

export async function post(fetchImpl, url, { json, form, token } = {}) {
  const headers = { "Content-Type": form ? "application/x-www-form-urlencoded" : "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  let response;
  try {
    response = await fetchImpl(url, {
      method: "POST",
      headers,
      body: form ? new URLSearchParams(form).toString() : JSON.stringify(json ?? {}),
      signal: AbortSignal.timeout?.(TIMEOUT_MS),
    });
  } catch {
    throw new CloudError(0, "NO_ANSWER");
  }
  const data = await response.json().catch(() => null);
  if (response.ok) return data;
  throw new CloudError(response.status, errorCode(data));
}

/**
 * Sign-in errors name the problem in `message` ("INVALID_LOGIN_CREDENTIALS",
 * "TOO_MANY_ATTEMPTS_TRY_LATER : …"); Firestore errors in `status` ("PERMISSION_DENIED").
 */
function errorCode(data) {
  const message = /^([A-Z][A-Z_]+)(?=$|[\s:])/.exec(data?.error?.message ?? "")?.[1];
  return message || data?.error?.status || "UNKNOWN";
}
