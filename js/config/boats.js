// Boats offered on the trip setup screen (FR-3 – FR-6).
//
// `slots` are scheduled departure times in 24-hour "HH:MM", shown in the
// listed order. "Other" is not listed here: it always offers a free-text boat
// name plus a time picker. Real departure times from the owner (spec 006, D-006).

export const BOATS = [
  { id: "kai", name: "Kai", slots: ["07:30", "09:50", "12:20", "14:40", "17:00"] },
  { id: "aloha", name: "Aloha", slots: ["07:00", "09:20", "11:50", "14:10", "16:00"] },
];

export function findBoat(id) {
  return BOATS.find((boat) => boat.id === id);
}
