// Boats offered on the trip setup screen (FR-3 – FR-6).
//
// `slots` are scheduled departure times in 24-hour "HH:MM", shown in the
// listed order. "Other" is not listed here: it always offers a free-text boat
// name plus a time picker.
//
// PLACEHOLDER SLOTS (OQ-2): replace with the owner's real Kai/Aloha times.

export const BOATS = [
  { id: "kai", name: "Kai", slots: ["07:00", "09:30", "12:00", "14:30"] },
  { id: "aloha", name: "Aloha", slots: ["07:00", "09:30", "12:00", "14:30"] },
];

export function findBoat(id) {
  return BOATS.find((boat) => boat.id === id);
}
