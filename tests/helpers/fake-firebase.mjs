// A pretend Firebase (sign-in + Firestore) for tests: no network, no Java
// emulator (spec 003 Q14). It answers the few REST calls the app makes, and
// applies the same access rule as firebase/firestore.rules: a listed account
// reaches only its own trips and events.
//
// Unit tests use `fake.fetch`; e2e tests pass Playwright routes to `fake.route`.

export const TEST_CONFIG = { apiKey: "test-key", projectId: "test-project", account: "logbook@example.com" };

const ROOT = `projects/${TEST_CONFIG.projectId}/databases/(default)/documents/`;

export class FakeFirebase {
  constructor({ users = [{ uid: "uid-a", email: TEST_CONFIG.account, password: "whales" }], allowed } = {}) {
    this.users = users;
    this.allowed = new Set(allowed ?? users.map((u) => u.uid));
    this.docs = new Map(); // full document name -> { fields, savedAt }
    this.requests = [];
    this.offline = false;
    this.revoked = new Set(); // uids whose refresh tokens stop working
    this.clock = Date.parse("2026-12-19T20:00:00.000Z");
    this.tokenCount = 0;
  }

  /** Records saved for one account, as plain objects: [{ path, record, savedAt }]. */
  saved(uid = this.users[0].uid, area = "") {
    const prefix = `${ROOT}${area}users/${uid}/`;
    return [...this.docs]
      .filter(([name]) => name.startsWith(prefix))
      .map(([name, doc]) => ({ path: name.slice(prefix.length), record: decodeFields(doc.fields), savedAt: doc.savedAt }));
  }

  /** Put a record straight into the database, as another phone would have. */
  seed(storeName, record, { uid = this.users[0].uid, area = "" } = {}) {
    this.docs.set(`${ROOT}${area}users/${uid}/${storeName}/${record.id}`, {
      fields: encodeFields(record),
      savedAt: this.#tick(),
    });
  }

  fetch = async (url, init = {}) => {
    if (this.offline) throw new TypeError("Failed to fetch");
    const { status, json } = this.handle({ url, method: init.method ?? "GET", headers: init.headers ?? {}, body: init.body });
    return new Response(JSON.stringify(json), { status, headers: { "Content-Type": "application/json" } });
  };

  /** Playwright: `page.route(/googleapis\.com/, fake.route)`. */
  route = async (route) => {
    const request = route.request();
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    };
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    if (this.offline) return route.abort("internetdisconnected");
    const { status, json } = this.handle({
      url: request.url(),
      method: request.method(),
      headers: request.headers(),
      body: request.postData(),
    });
    return route.fulfill({ status, headers: cors, contentType: "application/json", body: JSON.stringify(json) });
  };

  handle({ url, method, headers, body }) {
    const u = new URL(url);
    this.requests.push({ host: u.host, path: u.pathname, method });
    if (method !== "POST") return error(405, "METHOD_NOT_ALLOWED");

    if (u.host === "identitytoolkit.googleapis.com") {
      if (u.searchParams.get("key") !== TEST_CONFIG.apiKey) return error(400, "API key not valid. Please pass a valid API key.");
      const { email, password } = JSON.parse(body);
      const user = this.users.find((x) => x.email === email && x.password === password);
      if (!user) return error(400, "INVALID_LOGIN_CREDENTIALS");
      return { status: 200, json: { localId: user.uid, email: user.email, idToken: this.#token(user.uid), refreshToken: `refresh:${user.uid}`, expiresIn: "3600" } };
    }

    if (u.host === "securetoken.googleapis.com") {
      const refresh = new URLSearchParams(body).get("refresh_token") ?? "";
      const uid = refresh.replace(/^refresh:/, "");
      if (!this.users.some((x) => x.uid === uid) || this.revoked.has(uid)) return error(400, "TOKEN_EXPIRED", "INVALID_ARGUMENT");
      return { status: 200, json: { user_id: uid, id_token: this.#token(uid), refresh_token: refresh, expires_in: "3600" } };
    }

    if (u.host === "firestore.googleapis.com") {
      const auth = /^Bearer token:([^:]+):/.exec(headers.Authorization ?? headers.authorization ?? "");
      if (!auth) return firestoreError(401, "UNAUTHENTICATED");
      const uid = auth[1];
      const path = decodeURIComponent(u.pathname).replace(/^\/v1\//, "");
      if (path.endsWith(":commit")) return this.#commit(uid, JSON.parse(body));
      if (path.endsWith(":runQuery")) return this.#runQuery(uid, path.replace(/:runQuery$/, ""), JSON.parse(body));
    }
    return error(404, "NOT_FOUND");
  }

  #token(uid) {
    return `token:${uid}:${++this.tokenCount}`;
  }

  #tick() {
    this.clock += 1000;
    return new Date(this.clock).toISOString();
  }

  #mayUse(uid, name) {
    const match = /^(?:previews\/[^/]+\/)?users\/([^/]+)\/(trips|events)(?:\/[^/]+)?$/.exec(name.slice(ROOT.length));
    return name.startsWith(ROOT) && match && match[1] === uid && this.allowed.has(uid);
  }

  #commit(uid, { writes }) {
    if (writes.length > 500) return firestoreError(400, "INVALID_ARGUMENT");
    if (!writes.every((w) => this.#mayUse(uid, w.update.name))) return firestoreError(403, "PERMISSION_DENIED");
    const savedAt = this.#tick(); // one commit, one REQUEST_TIME
    for (const w of writes) this.docs.set(w.update.name, { fields: w.update.fields, savedAt });
    return { status: 200, json: { commitTime: savedAt, writeResults: writes.map(() => ({ updateTime: savedAt })) } };
  }

  #runQuery(uid, parent, { structuredQuery: q }) {
    const collection = `${parent}/${q.from[0].collectionId}`;
    if (!this.#mayUse(uid, collection)) return firestoreError(403, "PERMISSION_DENIED");
    const since = q.where?.fieldFilter?.value?.timestampValue;
    const after = q.startAt?.values;
    const rows = [...this.docs]
      .filter(([name]) => name.startsWith(`${collection}/`) && !name.slice(collection.length + 1).includes("/"))
      .map(([name, doc]) => ({ name, ...doc }))
      .filter((doc) => !since || doc.savedAt >= since)
      .sort((a, b) => (a.savedAt === b.savedAt ? (a.name < b.name ? -1 : 1) : a.savedAt < b.savedAt ? -1 : 1))
      .filter((doc) => !after || doc.savedAt > after[0].timestampValue || (doc.savedAt === after[0].timestampValue && doc.name > after[1].referenceValue))
      .slice(0, q.limit ?? Infinity);
    const readTime = new Date(this.clock).toISOString();
    if (rows.length === 0) return { status: 200, json: [{ readTime }] };
    return {
      status: 200,
      json: rows.map((doc) => ({
        document: { name: doc.name, fields: { ...doc.fields, savedAt: { timestampValue: doc.savedAt } } },
        readTime,
      })),
    };
  }
}

function error(status, message, statusText) {
  return { status, json: { error: { code: status, message, ...(statusText ? { status: statusText } : {}) } } };
}

function firestoreError(code, status) {
  return { status: code, json: { error: { code, message: "Request failed.", status } } };
}

function encodeFields(record) {
  return Object.fromEntries(
    Object.entries(record).map(([k, v]) => [
      k,
      v === null ? { nullValue: null } : typeof v === "number" ? { doubleValue: v } : { stringValue: v },
    ]),
  );
}

function decodeFields(fields) {
  return Object.fromEntries(
    Object.entries(fields).map(([k, v]) => [k, "nullValue" in v ? null : "stringValue" in v ? v.stringValue : Number(v.doubleValue ?? v.integerValue)]),
  );
}
