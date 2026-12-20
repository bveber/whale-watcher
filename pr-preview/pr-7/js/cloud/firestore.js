// Cloud Firestore over its REST API (spec 003, Q13): our records to and from
// Firestore's typed values, batched writes, and "what changed since" queries.
//
// Online, a record lives at {area}users/{uid}/{trips|events}/{id}, plus a
// `savedAt` field set by Firestore's own clock. That is the download
// checkpoint, because a phone's clock can be wrong.

import { post } from "./http.js";

const API = "https://firestore.googleapis.com/v1";

export const documentsPath = (projectId) => `projects/${projectId}/databases/(default)/documents`;

/** The account's folder, which holds its `trips` and `events`. */
export const accountPath = (projectId, area, uid) => `${documentsPath(projectId)}/${area}users/${uid}`;

export function encodeValue(value) {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  throw new TypeError(`Can't save a ${typeof value} online`);
}

export function decodeValue(value) {
  if ("stringValue" in value) return value.stringValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return Number(value.doubleValue);
  if ("booleanValue" in value) return value.booleanValue;
  if ("timestampValue" in value) return value.timestampValue;
  return null;
}

export function encodeRecord(record) {
  return Object.fromEntries(Object.entries(record).map(([name, value]) => [name, encodeValue(value)]));
}

/** A Firestore document as { record, savedAt, name }; `savedAt` stays online, out of the record. */
export function decodeDocument(document) {
  const { savedAt, ...fields } = document.fields ?? {};
  const record = Object.fromEntries(Object.entries(fields).map(([name, value]) => [name, decodeValue(value)]));
  return { record, savedAt: savedAt?.timestampValue ?? null, name: document.name };
}

/**
 * Save records (each replaces its online copy whole) in one request: up to
 * 500 per Firestore commit. `changes` is [{ storeName, record }].
 */
export function saveRecords({ fetch, projectId, area, uid, idToken, changes }) {
  const base = accountPath(projectId, area, uid);
  return post(fetch, `${API}/${documentsPath(projectId)}:commit`, {
    token: idToken,
    json: {
      writes: changes.map(({ storeName, record }) => ({
        update: { name: `${base}/${storeName}/${record.id}`, fields: encodeRecord(record) },
        updateTransforms: [{ fieldPath: "savedAt", setToServerValue: "REQUEST_TIME" }],
      })),
    },
  });
}

/**
 * Up to `limit` of one collection's records saved at or after `since`, in
 * save order. `after` ({ savedAt, name } of the last one already read) pages
 * through records that share a save time, as one commit's records do.
 */
export async function savedSince({ fetch, projectId, area, uid, idToken, collectionId, since, after, limit = 300 }) {
  const query = {
    from: [{ collectionId }],
    orderBy: [
      { field: { fieldPath: "savedAt" }, direction: "ASCENDING" },
      { field: { fieldPath: "__name__" }, direction: "ASCENDING" },
    ],
    limit,
  };
  if (since) {
    query.where = {
      fieldFilter: { field: { fieldPath: "savedAt" }, op: "GREATER_THAN_OR_EQUAL", value: { timestampValue: since } },
    };
  }
  if (after) {
    query.startAt = { values: [{ timestampValue: after.savedAt }, { referenceValue: after.name }], before: false };
  }
  const rows = await post(fetch, `${API}/${accountPath(projectId, area, uid)}:runQuery`, {
    token: idToken,
    json: { structuredQuery: query },
  });
  return (rows ?? []).filter((row) => row.document).map((row) => decodeDocument(row.document));
}
