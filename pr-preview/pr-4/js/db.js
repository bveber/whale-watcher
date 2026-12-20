// On-device storage: IndexedDB, no library (FR-25, FR-26, NFR-4).
//
// Every write is its own transaction and resolves only once the browser
// reports it committed, so a crash right after a tap can't lose the event.
// Records carry sync-ready fields (UUID ids, updatedAt, deletedAt) so spec
// 003 can add cloud sync with a version-2 upgrade and no data migration.

import { crewName } from "./trips.js";

export const DB_VERSION = 1;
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
  };
  return new Store(await promisify(request));
}

export class Store {
  constructor(db) {
    this.db = db;
  }

  close() {
    this.db.close();
  }

  #write(storeNames, fn) {
    const tx = this.db.transaction(storeNames, "readwrite", { durability: "strict" });
    const done = committed(tx);
    const result = fn(tx);
    return done.then(() => result);
  }

  #read(storeName, fn) {
    const tx = this.db.transaction(storeName, "readonly");
    return promisify(fn(tx.objectStore(storeName)));
  }

  /**
   * Save a new trip as the only in-progress trip: any other in-progress trip
   * is ended in the same transaction (spec 004 Q5).
   */
  async startTrip(trip, now = new Date()) {
    const ended = [];
    await this.#write(["trips"], (tx) => {
      const store = tx.objectStore("trips");
      const cursorRequest = store.index("status").openCursor("inProgress");
      cursorRequest.onsuccess = () => {
        const cursor = cursorRequest.result;
        if (cursor) {
          // A deleted trip is left as it was, so undoing its delete (restoreTrip) sees what was deleted.
          if (!cursor.value.deletedAt) {
            const previous = { ...cursor.value, ...endedFields(now) };
            ended.push(previous.id);
            cursor.update(previous);
          }
          cursor.continue();
        } else {
          store.add(trip);
        }
      };
    });
    return { trip, endedTripIds: ended };
  }

  getTrip(id) {
    return this.#read("trips", (store) => store.get(id)).then((trip) => (trip && !trip.deletedAt ? trip : undefined));
  }

  /** The in-progress trip, if any (FR-2, FR-26). */
  async getActiveTrip() {
    const trips = await this.#read("trips", (store) => store.index("status").getAll("inProgress"));
    return trips.filter((t) => !t.deletedAt).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0];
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

  /** All trips that aren't deleted (Review, FR-21). */
  async listTrips() {
    return (await this.#read("trips", (store) => store.getAll())).filter((t) => !t.deletedAt);
  }

  /** Every event of every trip, including deleted ones: one read for Review's counts. */
  listAllEvents() {
    return this.#read("events", (store) => store.getAll());
  }

  /**
   * Reopen a trip for logging (FR-19), ending any other in-progress trip in the
   * same transaction so only one is ever in progress (spec 004 Q5).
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
            if (cursor.value.id !== id && !cursor.value.deletedAt) {
              ended.push(cursor.value.id);
              cursor.update({ ...cursor.value, ...endedFields(now) });
            }
            cursor.continue();
          } else {
            continued = { ...trip, status: "inProgress", endedAt: null, updatedAt: now.toISOString() };
            store.put(continued);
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
        const eventsRequest = events.index("tripId").getAll(id);
        eventsRequest.onsuccess = () => {
          for (const event of eventsRequest.result) {
            if (!event.deletedAt) events.put({ ...event, deletedAt: stamp, updatedAt: stamp });
          }
        };
      };
    }).catch(notFound("trips", id, () => deleted));
    return deleted;
  }

  /**
   * Undo deleteTrip (spec 005 Q5): bring back the trip and the sightings
   * deleted with it. Sightings deleted one by one earlier stay deleted. If
   * another trip is in progress by now, this one comes back ended.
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
          const otherActive = activeRequest.result.some((t) => t.id !== id && !t.deletedAt);
          if (trip.status === "inProgress" && otherActive) {
            Object.assign(restored, { status: "ended", endedAt: deletedAt });
          }
          trips.put(restored);
          const eventsRequest = events.index("tripId").getAll(id);
          eventsRequest.onsuccess = () => {
            for (const event of eventsRequest.result) {
              if (event.deletedAt === deletedAt) events.put({ ...event, deletedAt: null, updatedAt: stamp });
            }
          };
        };
      };
    }).catch(notFound("trips", id, () => restored));
    return restored;
  }

  async addEvent(event) {
    await this.#write(["events"], (tx) => tx.objectStore("events").add(event));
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
      };
    }).catch(notFound(storeName, id, () => updated));
    return updated;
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
