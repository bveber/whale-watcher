// On-device storage: IndexedDB, no library (FR-25, FR-26, NFR-4).
//
// Every write is its own transaction and resolves only once the browser
// reports it committed, so a crash right after a tap can't lose the event.
// Records carry sync-ready fields (UUID ids, updatedAt, deletedAt) so spec
// 003 can add cloud sync with a version-2 upgrade and no data migration.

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
          const previous = { ...cursor.value, ...endedFields(now) };
          ended.push(previous.id);
          cursor.update(previous);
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
    }).catch((err) => {
      if (!updated) throw new Error(`${storeName} record not found: ${id}`);
      throw err;
    });
    return updated;
  }
}

function endedFields(now) {
  const stamp = now.toISOString();
  return { status: "ended", endedAt: stamp, updatedAt: stamp };
}
