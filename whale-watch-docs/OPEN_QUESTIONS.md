# Open Questions

Decisions not yet made. Agents: do not invent answers. If a spec touches one of these, list it under "Open questions / assumptions" and either ask the owner or state a clearly-labeled provisional assumption. When resolved, record the answer in `DECISIONS.md` and remove the item here.

- **OQ-1 — Behavior list & button order.** The 12 behaviors are not yet enumerated. The owner will supply labels AND their grid order/positions (most frequent behaviors in the most convenient spots). Also confirm grid orientation: "6×2" — is that 6 rows × 2 columns (assumed, better for portrait one-handed use) or 2 rows × 6 columns?
- **OQ-2 — Pre-populated time slots.** The actual time slots for Kai and for Aloha (e.g., 08:00, 10:30, 13:00…). Are the slot lists identical or different per boat? Should slots be hardcoded config or owner-editable in-app?
- **OQ-3 — Event data elements.** FR-14 says events show "simple data elements." Beyond behavior + timestamp, is anything else captured (e.g., count of whales, side of boat)? Assumed v1: behavior + timestamp + optional note only.
- **OQ-4 — Trip card contents.** What summary belongs on a Review card? Assumed: boat, date, start time, event count, and an in-progress badge if not ended.
- **OQ-6 — Duplicate-trip cue.** Duplicates are allowed (FR-8). Should the app show a non-blocking hint ("A trip for Kai 10:30 today already exists — continue it instead?") that offers Continue as a shortcut, or say nothing at all?
- **OQ-7 — Deleting/archiving trips and events.** Can the user delete an event or a whole trip? Not mentioned in the original brief. Assumed v1: event deletion yes, trip deletion yes with confirmation — needs owner confirmation.
- **OQ-8 — Timestamp editing.** If a user logs a behavior late, can they adjust the event's timestamp? Assumed v1: no; note field covers it.
- **OQ-9 — Year filter behavior.** Review defaults to the current year. Should there be an "All years" option? What is shown for a year with zero trips?
