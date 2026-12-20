// Firebase sign-in and Firestore requests (spec 003), against a pretend Firebase.

import { test } from "node:test";
import assert from "node:assert/strict";
import { cloudAreaFor, cloudConfigured } from "../web/js/config/cloud.js";
import { needsSignInAgain, refreshIdToken, signInProblem, signInWithPassword } from "../web/js/cloud/auth.js";
import { decodeDocument, encodeRecord, saveRecords, savedSince } from "../web/js/cloud/firestore.js";
import { CloudError } from "../web/js/cloud/http.js";
import { buildEvent, buildTrip } from "../web/js/trips.js";
import { FakeFirebase, TEST_CONFIG } from "./helpers/fake-firebase.mjs";

const now = new Date(Date.UTC(2026, 11, 19, 19, 30));
const trip = buildTrip({ boatName: "Kai", time: "09:50", captain: "Clint", now });
const sighting = buildEvent({ tripId: trip.id, behaviorType: "breach", coords: { latitude: 20.79, longitude: -156.51 }, now });
const noFix = buildEvent({ tripId: trip.id, behaviorType: "spyhop", coords: null, now });

test("only the live app saves real trips; previews and dev copies get their own areas (Q12)", () => {
  assert.equal(cloudAreaFor({ hostname: "someone.github.io", pathname: "/whale-watcher/" }), "");
  assert.equal(cloudAreaFor({ hostname: "someone.github.io", pathname: "/whale-watcher/pr-preview/pr-7/" }), "previews/pr-7/");
  assert.equal(cloudAreaFor({ hostname: "localhost", pathname: "/" }), "previews/dev/");
  assert.equal(cloudAreaFor({ hostname: "192.168.1.20", pathname: "/" }), "previews/dev/");
});

test("backup counts as set up only once the key, project and logbook account are filled in", () => {
  assert.equal(cloudConfigured({ apiKey: "", projectId: "" }), false);
  assert.equal(cloudConfigured({ apiKey: "k", projectId: "" }), false);
  assert.equal(cloudConfigured({ ...TEST_CONFIG, account: "" }), false);
  assert.equal(cloudConfigured(TEST_CONFIG), true);
});

test("every field of a trip and sighting, GPS included, survives the trip online and back (Q9)", () => {
  const starredTrip = { ...trip, starred: true, notes: "Calm sea.\nLots of breaches." }; // spec 007
  for (const record of [trip, starredTrip, sighting, noFix, { ...sighting, latitude: 21, note: "Mom & calf" }]) {
    const { record: back } = decodeDocument({ name: "x", fields: { ...encodeRecord(record), savedAt: { timestampValue: "t" } } });
    assert.deepEqual(back, record);
  }
  assert.equal(decodeDocument({ name: "x", fields: { savedAt: { timestampValue: "2026-12-19T20:00:01Z" } } }).savedAt, "2026-12-19T20:00:01Z");
});

test("sign in to the logbook account with its password, then refresh the token (FR-30)", async () => {
  const fake = new FakeFirebase();
  const account = await signInWithPassword({ fetch: fake.fetch, apiKey: TEST_CONFIG.apiKey, email: TEST_CONFIG.account, password: "whales", now: 0 });
  assert.equal(account.uid, "uid-a");
  assert.equal(account.email, TEST_CONFIG.account);
  assert.equal(account.expiresAt, 3_540_000, "refreshed a minute before it expires");

  const fresh = await refreshIdToken({ fetch: fake.fetch, apiKey: TEST_CONFIG.apiKey, refreshToken: account.refreshToken, now: 0 });
  assert.equal(fresh.uid, "uid-a");
  assert.notEqual(fresh.idToken, account.idToken);

  fake.revoked.add("uid-a");
  const revoked = await refreshIdToken({ fetch: fake.fetch, apiKey: TEST_CONFIG.apiKey, refreshToken: account.refreshToken }).catch((e) => e);
  assert.equal(needsSignInAgain(revoked), true);
});

test("failed sign-ins map to the plain messages the Backup screen shows", async () => {
  const fake = new FakeFirebase();
  const attempt = (password, apiKey = TEST_CONFIG.apiKey) =>
    signInWithPassword({ fetch: fake.fetch, apiKey, email: TEST_CONFIG.account, password }).catch((e) => e);

  assert.equal(signInProblem(await attempt("wrong")), "wrongDetails");
  assert.equal(signInProblem(await attempt("whales", "bad-key")), "other");
  fake.offline = true;
  const offline = await attempt("whales");
  assert.ok(offline instanceof CloudError && offline.noAnswer);
  assert.equal(signInProblem(offline), "noSignal");
  assert.equal(signInProblem(new CloudError(400, "TOO_MANY_ATTEMPTS_TRY_LATER")), "tooManyTries");
  assert.equal(signInProblem(new CloudError(400, "USER_DISABLED")), "accountOff");
});

test("records are saved under the account and read back in save order, a page at a time", async () => {
  const fake = new FakeFirebase();
  const { idToken } = await signInWithPassword({ fetch: fake.fetch, apiKey: TEST_CONFIG.apiKey, email: TEST_CONFIG.account, password: "whales" });
  const ctx = { fetch: fake.fetch, projectId: TEST_CONFIG.projectId, area: "", uid: "uid-a", idToken };

  await saveRecords({ ...ctx, changes: [{ storeName: "trips", record: trip }, { storeName: "events", record: sighting }, { storeName: "events", record: noFix }] });
  assert.deepEqual(fake.saved().map((x) => x.path).sort(), [`events/${noFix.id}`, `events/${sighting.id}`, `trips/${trip.id}`].sort());

  const first = await savedSince({ ...ctx, collectionId: "events", limit: 1 });
  assert.equal(first.length, 1);
  const second = await savedSince({ ...ctx, collectionId: "events", limit: 1, after: first[0] });
  assert.equal(second.length, 1, "the second record shares the first one's save time and isn't skipped");
  assert.notEqual(second[0].record.id, first[0].record.id);
  assert.deepEqual(await savedSince({ ...ctx, collectionId: "events", after: second[0] }), []);

  const later = await savedSince({ ...ctx, collectionId: "trips", since: "2099-01-01T00:00:00Z" });
  assert.deepEqual(later, []);
  const [online] = await savedSince({ ...ctx, collectionId: "trips" });
  assert.deepEqual(online.record, trip);
});

test("an account can't reach another account's trips, or any trips if it isn't listed (Q4)", async () => {
  const users = [
    { uid: "uid-a", email: "a@example.com", password: "whales" },
    { uid: "uid-b", email: "b@example.com", password: "humpback" },
    { uid: "uid-x", email: "x@example.com", password: "stranger" },
  ];
  const fake = new FakeFirebase({ users, allowed: ["uid-a", "uid-b"] });
  const login = (u) => signInWithPassword({ fetch: fake.fetch, apiKey: TEST_CONFIG.apiKey, email: u.email, password: u.password });
  const b = await login(users[1]);
  const x = await login(users[2]);
  const base = { fetch: fake.fetch, projectId: TEST_CONFIG.projectId, area: "" };

  const intoA = await saveRecords({ ...base, uid: "uid-a", idToken: b.idToken, changes: [{ storeName: "trips", record: trip }] }).catch((e) => e);
  assert.equal(intoA.status, 403);
  const readA = await savedSince({ ...base, uid: "uid-a", idToken: b.idToken, collectionId: "trips" }).catch((e) => e);
  assert.equal(readA.code, "PERMISSION_DENIED");
  const own = await saveRecords({ ...base, uid: "uid-x", idToken: x.idToken, changes: [{ storeName: "trips", record: trip }] }).catch((e) => e);
  assert.equal(own.code, "PERMISSION_DENIED", "an unlisted account can't save even its own trips");
});
