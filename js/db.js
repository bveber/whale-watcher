// On-device storage: IndexedDB, no library (FR-25, FR-26, NFR-4).
//
// Every write is its own transaction and resolves only once the browser
// reports it committed, so a crash right after a tap can't lose the event.
//
// Cloud backup (spec 003): every trip or event write also puts an entry in
// the `outbox` in the same transaction, so a change is never saved without
// being queued to go online (FR-31, NFR-4). Version 2 added `outbox` and
// `meta`. Trips gained an optional `phoneId` (spec 003 Q16), which needs no
// schema change.

import { crewName, extraInProgress, newId, onThisPhone, remoteWins, tripNotes } from "./trips.js";

export const DB_VERSION = 2;
const BASE_NAME = "whale-watch-log";

/**
 * Database name for the app served at `pathname`. PR previews live on the same
 * origin as the live app (…/pr-preview/pr-N/), so each gets its own database
 * and preview testing never touches real trips.
 */
export function dbNameFor(pathname) {
  const preview = /\/pr-preview\/([^/]+)\//.exec(pathname);
  return preview ? `${BASE_NAME}:preview:${preview[1]}` : BASE_NAME;
}

function promisify(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function committed(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("Transaction aborted"));
  });
}

export async function openDb(name, { indexedDB: idb = globalThis.indexedDB } = {}) {
  const request = idb.open(name, DB_VERSION);
  request.onupgradeneeded = () => {
    const db = request.result;
    if (!db.objectStoreNames.contains("trips")) {
      const trips = db.createObjectStore("trips", { keyPath: "id" });
      trips.createIndex("status", "status");
    }
    if (!db.objectStoreNames.contains("events")) {
      const events = db.createObjectStore("events", { keyPath: "id" });
      events.createIndex("tripId", "tripId");
    }
    if (!db.objectStoreNames.contains("outbox")) db.createObjectStore("outbox", { keyPath: "key" });
    if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta");
  };
  const db = await promisify(request);
  return new Store(db, await phoneIdOf(db));
}

/** This phone's ID, made on first open. One transaction, so two tabs opening at once agree. */
async function phoneIdOf(db) {
  const tx = db.transaction("meta", "readwrite");
  const meta = tx.objectStore("meta");
  let phoneId;
  const current = meta.get("phoneId");
  current.onsuccess = () => {
    phoneId = current.result ?? newId();
    if (!current.result) meta.put(phoneId, "phoneId");
  };
  await committed(tx);
  return phoneId;
}

/** Outbox key: repeated edits of one record collapse into one entry. */
const outboxKey = (storeName, id) => `${storeName}:${id}`;

/** Queue `record` to go online, in the transaction that saves it. `rev` tells a later edit apart. */
function queue(tx, storeName, record) {
  tx.objectStore("outbox").put({ key: outboxKey(storeName, record.id), storeName, id: record.id, rev: newId() });
}

export class Store {
  /** Called after each committed change a user made, so backup can start (spec 003). */
  onChange = null;

  constructor(db, phoneId) {
    this.db = db;
    /** Stamped on trips this phone starts or continues (spec 003 Q16). */
    this.phoneId = phoneId;
  }

  close() {
    this.db.close();
  }

  #write(storeNames, fn, { quiet = false } = {}) {
    const tx = this.db.transaction([...new Set([...storeNames, "outbox"])], "readwrite", { durability: "strict" });
    const done = committed(tx);
    const result = fn(tx);
    return done.then(() => {
      if (!quiet) this.onChange?.();
      return result;
    });
  }

  #read(storeName, fn) {
    const tx = this.db.transaction(storeName, "readonly");
    return promisify(fn(tx.objectStore(storeName)));
  }

  /**
   * Save a new trip as this phone's only in-progress trip: this phone's other
   * in-progress trip is ended in the same transaction (spec 004 Q5, spec 003 Q16).
   */
  async startTrip(newTrip, now = new Date()) {
    const trip = { ...newTrip, phoneId: this.phoneId };
    const ended = [];
    await this.#write(["trips"], (tx) => {
      const store = tx.objectStore("trips");
      const cursorRequest = store.index("status").openCursor("inProgress");
      cursorRequest.onsuccess = () => {
        const cursor = cursorRequest.result;
        if (cursor) {
          // A deleted trip is left as it was, so undoing its delete (restoreTrip) sees what was deleted.
          if (!cursor.value.deletedAt && onThisPhone(cursor.value, this.phoneId)) {
            const previous = { ...cursor.value, ...endedFields(now) };
            ended.push(previous.id);
            cursor.update(previous);
            queue(tx, "trips", previous);
          }
          cursor.continue();
        } else {
          store.add(trip);
          queue(tx, "trips", trip);
        }
      };
    });
    return { trip, endedTripIds: ended };
  }

  getTrip(id) {
    return this.#read("trips", (store) => store.get(id)).then((trip) => (trip && !trip.deletedAt ? trip : undefined));
  }

  /** This phone's in-progress trip, if any (FR-2, FR-26, spec 003 Q16). */
  async getActiveTrip() {
    const trips = await this.#read("trips", (store) => store.index("status").getAll("inProgress"));
    return trips
      .filter((t) => !t.deletedAt && onThisPhone(t, this.phoneId))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0];
  }

  async endTrip(id, now = new Date()) {
    return this.#updateRecord("trips", id, () => endedFields(now));
  }

  /** Set a trip's captain and mate (FR-29). Blank names are stored as null. */
  updateTripCrew(id, { captain, mate }, now = new Date()) {
    return this.#updateRecord("trips", id, () => ({
      captain: crewName(captain),
      mate: crewName(mate),
      updatedAt: now.toISOString(),
    }));
  }

  /** Star or unstar a trip and/or change its notes (FR-34, FR-35). A field left out is kept. */
  updateTripExtras(id, { starred, notes }, now = new Date()) {
    return this.#updateRecord("trips", id, (current) => ({
      starred: starred === undefined ? Boolean(current.starred) : Boolean(starred),
      notes: notes === undefined ? (current.notes ?? null) : tripNotes(notes),
      updatedAt: now.toISOString(),
    }));
  }

  /** All trips that aren't deleted (Review, FR-21). */
  async listTrips() {
    return (await this.#read("trips", (store) => store.getAll())).filter((t) => !t.deletedAt);
  }

  /** Every event of every trip, including deleted ones: one read for Review's counts. */
  listAllEvents() {
    return this.#read("events", (store) => store.getAll());
  }

  /**
   * Reopen a trip for logging on this phone (FR-19), ending this phone's other
   * in-progress trip in the same transaction (spec 004 Q5). Another phone's
   * trip in progress moves to this phone (spec 003 Q17).
   */
  async continueTrip(id, now = new Date()) {
    let continued;
    const ended = [];
    await this.#write(["trips"], (tx) => {
      const store = tx.objectStore("trips");
      const getRequest = store.get(id);
      getRequest.onsuccess = () => {
        const trip = getRequest.result;
        if (!trip || trip.deletedAt) {
          tx.abort();
          return;
        }
        const cursorRequest = store.index("status").openCursor("inProgress");
        cursorRequest.onsuccess = () => {
          const cursor = cursorRequest.result;
          if (cursor) {
            if (cursor.value.id !== id && !cursor.value.deletedAt && onThisPhone(cursor.value, this.phoneId)) {
              const previous = { ...cursor.value, ...endedFields(now) };
              ended.push(previous.id);
              cursor.update(previous);
              queue(tx, "trips", previous);
            }
            cursor.continue();
          } else {
            continued = { ...trip, status: "inProgress", endedAt: null, phoneId: this.phoneId, updatedAt: now.toISOString() };
            store.put(continued);
            queue(tx, "trips", continued);
          }
        };
      };
    }).catch(notFound("trips", id, () => continued));
    return { trip: continued, endedTripIds: ended };
  }

  /**
   * Soft-delete a trip and its sightings (spec 005 Q5). Everything deleted
   * here gets the same deletedAt, so restoreTrip can undo exactly this group.
   */
  async deleteTrip(id, now = new Date()) {
    const stamp = now.toISOString();
    let deleted;
    await this.#write(["trips", "events"], (tx) => {
      const trips = tx.objectStore("trips");
      const events = tx.objectStore("events");
      const getRequest = trips.get(id);
      getRequest.onsuccess = () => {
        const trip = getRequest.result;
        if (!trip) {
          tx.abort();
          return;
        }
        if (trip.deletedAt) {
          deleted = trip;
          return;
        }
        deleted = { ...trip, deletedAt: stamp, updatedAt: stamp };
        trips.put(deleted);
        queue(tx, "trips", deleted);
        const eventsRequest = events.index("tripId").getAll(id);
        eventsRequest.onsuccess = () => {
          for (const event of eventsRequest.result) {
            if (event.deletedAt) continue;
            const gone = { ...event, deletedAt: stamp, updatedAt: stamp };
            events.put(gone);
            queue(tx, "events", gone);
          }
        };
      };
    }).catch(notFound("trips", id, () => deleted));
    return deleted;
  }

  /**
   * Undo deleteTrip (spec 005 Q5): bring back the trip and the sightings
   * deleted with it. Sightings deleted one by one earlier stay deleted. If
   * this phone has another trip in progress by now, this one comes back ended.
   */
  async restoreTrip(id, now = new Date()) {
    const stamp = now.toISOString();
    let restored;
    await this.#write(["trips", "events"], (tx) => {
      const trips = tx.objectStore("trips");
      const events = tx.objectStore("events");
      const getRequest = trips.get(id);
      getRequest.onsuccess = () => {
        const trip = getRequest.result;
        if (!trip) {
          tx.abort();
          return;
        }
        if (!trip.deletedAt) {
          restored = trip;
          return;
        }
        const deletedAt = trip.deletedAt;
        const activeRequest = trips.index("status").getAll("inProgress");
        activeRequest.onsuccess = () => {
          restored = { ...trip, deletedAt: null, updatedAt: stamp };
          const mine = (t) => onThisPhone(t, this.phoneId);
          const otherActive = activeRequest.result.some((t) => t.id !== id && !t.deletedAt && mine(t));
          if (trip.status === "inProgress" && mine(trip) && otherActive) {
            Object.assign(restored, { status: "ended", endedAt: deletedAt });
          }
          trips.put(restored);
          queue(tx, "trips", restored);
          const eventsRequest = events.index("tripId").getAll(id);
          eventsRequest.onsuccess = () => {
            for (const event of eventsRequest.result) {
              if (event.deletedAt !== deletedAt) continue;
              const back = { ...event, deletedAt: null, updatedAt: stamp };
              events.put(back);
              queue(tx, "events", back);
            }
          };
        };
      };
    }).catch(notFound("trips", id, () => restored));
    return restored;
  }

  async addEvent(event) {
    await this.#write(["events"], (tx) => {
      tx.objectStore("events").add(event);
      queue(tx, "events", event);
    });
    return event;
  }

  /** All events of a trip, including deleted ones (callers filter for display). */
  listEvents(tripId) {
    return this.#read("events", (store) => store.index("tripId").getAll(tripId));
  }

  /** Change an event's behavior and/or note (FR-15, FR-16). */
  updateEvent(id, { behaviorType, note }, now = new Date()) {
    return this.#updateRecord("events", id, (current) => ({
      behaviorType: behaviorType ?? current.behaviorType,
      note: note === undefined ? current.note : note?.trim() ? note.trim() : null,
      updatedAt: now.toISOString(),
    }));
  }

  /** Soft delete: the record stays with deletedAt set, so sync can propagate it. */
  deleteEvent(id, now = new Date()) {
    const stamp = now.toISOString();
    return this.#updateRecord("events", id, () => ({ deletedAt: stamp, updatedAt: stamp }));
  }

  async #updateRecord(storeName, id, changes) {
    let updated;
    await this.#write([storeName], (tx) => {
      const store = tx.objectStore(storeName);
      const getRequest = store.get(id);
      getRequest.onsuccess = () => {
        if (!getRequest.result) {
          tx.abort();
          return;
        }
        updated = { ...getRequest.result, ...changes(getRequest.result) };
        store.put(updated);
        queue(tx, storeName, updated);
      };
    }).catch(notFound(storeName, id, () => updated));
    return updated;
  }

  // ---------- Cloud backup (spec 003) ----------

  /** Up to `limit` queued changes, each with its record as it is now. */
  pendingChanges(limit = 200) {
    const tx = this.db.transaction(["outbox", "trips", "events"], "readonly");
    return new Promise((resolve, reject) => {
      const changes = [];
      const entriesRequest = tx.objectStore("outbox").getAll(null, limit);
      entriesRequest.onsuccess = () => {
        for (const entry of entriesRequest.result) {
          const recordRequest = tx.objectStore(entry.storeName).get(entry.id);
          recordRequest.onsuccess = () => changes.push({ entry, record: recordRequest.result });
        }
      };
      tx.oncomplete = () => resolve(changes);
      tx.onerror = () => reject(tx.error);
    });
  }

  countPending() {
    return this.#read("outbox", (store) => store.count());
  }

  /** Remove sent entries, keeping any whose record changed again meanwhile (its `rev` moved on). */
  clearOutbox(entries) {
    return this.#write(
      ["outbox"],
      (tx) => {
        const outbox = tx.objectStore("outbox");
        for (const entry of entries) {
          const current = outbox.get(entry.key);
          current.onsuccess = () => {
            if (current.result?.rev === entry.rev) outbox.delete(entry.key);
          };
        }
      },
      { quiet: true },
    );
  }

  /** Queue every trip and event, deleted ones included: a sign-in adds them all to the account (FR-32). */
  queueAll() {
    return this.#write(
      ["trips", "events"],
      (tx) => {
        for (const storeName of ["trips", "events"]) {
          const all = tx.objectStore(storeName).getAll();
          all.onsuccess = () => all.result.forEach((record) => queue(tx, storeName, record));
        }
      },
      { quiet: true },
    );
  }

  /**
   * Merge records downloaded from the account (FR-32) in one transaction. The
   * newer `updatedAt` wins, and a record with a queued local change is left
   * alone. If that leaves this phone two trips in progress, the older is
   * ended and queued (D-004, D-008). Resolves to the number of records changed.
   */
  async applyRemote({ trips = [], events = [] }, now = new Date()) {
    let applied = 0;
    let endedAny = false;
    await this.#write(
      ["trips", "events"],
      (tx) => {
        const outbox = tx.objectStore("outbox");
        const tripStore = tx.objectStore("trips");
        let waiting = trips.length + events.length;

        const endExtraInProgress = () => {
          const active = tripStore.index("status").getAll("inProgress");
          active.onsuccess = () => {
            for (const trip of extraInProgress(active.result, this.phoneId)) {
              const ended = { ...trip, ...endedFields(now) };
              tripStore.put(ended);
              queue(tx, "trips", ended);
              endedAny = true;
            }
          };
        };
        const settle = () => {
          if (--waiting === 0) endExtraInProgress();
        };

        for (const [storeName, records] of [["trips", trips], ["events", events]]) {
          const store = tx.objectStore(storeName);
          for (const remote of records) {
            const pending = outbox.get(outboxKey(storeName, remote.id));
            pending.onsuccess = () => {
              if (pending.result) {
                settle();
                return;
              }
              const local = store.get(remote.id);
              local.onsuccess = () => {
                if (remoteWins(remote, local.result)) {
                  store.put(remote);
                  applied++;
                }
                settle();
              };
            };
          }
        }
        if (waiting === 0) endExtraInProgress();
      },
      { quiet: true },
    );
    if (endedAny) this.onChange?.();
    return applied;
  }

  getMeta(key) {
    return this.#read("meta", (store) => store.get(key));
  }

  setMeta(key, value) {
    return this.#write(["meta"], (tx) => tx.objectStore("meta").put(value, key), { quiet: true });
  }

  deleteMeta(...keys) {
    return this.#write(["meta"], (tx) => keys.forEach((key) => tx.objectStore("meta").delete(key)), { quiet: true });
  }
}

/** A write aborted because the record was missing: say so instead of a bare AbortError. */
function notFound(storeName, id, result) {
  return (err) => {
    if (!result()) throw new Error(`${storeName} record not found: ${id}`);
    throw err;
  };
}

function endedFields(now) {
  const stamp = now.toISOString();
  return { status: "ended", endedAt: stamp, updatedAt: stamp };
}
