# Open Questions

Decisions not yet made. Agents: do not invent answers. If a spec touches one of these, list it under "Open questions / assumptions" and either ask the owner or state a clearly-labeled provisional assumption. When resolved, record the answer in `DECISIONS.md` and remove the item here.

- **OQ-1 — Behavior list & button order.** The 12 behaviors are not yet enumerated. The owner will supply labels AND their grid order/positions (most frequent behaviors in the most convenient spots). Also confirm grid orientation: "6×2" — is that 6 rows × 2 columns (assumed, better for portrait one-handed use) or 2 rows × 6 columns? *Placeholders currently ship in `web/js/config/behaviors.js` (spec 004); replace when the owner supplies the list. Grid orientation 6 rows × 2 columns confirmed (D-003).*
- **OQ-2 — Pre-populated time slots.** The actual time slots for Kai and for Aloha (e.g., 08:00, 10:30, 13:00…). Are the slot lists identical or different per boat? Should slots be hardcoded config or owner-editable in-app? *Placeholder slots (07:00, 09:30, 12:00, 14:30 for both boats) currently ship in `web/js/config/boats.js` (spec 004); hard-coded config confirmed for v1 (D-003).*
- **OQ-4 — Trip card contents.** What summary belongs on a Review card? Assumed: boat, date, start time, event count, and an in-progress badge if not ended.
- **OQ-7 — Deleting/archiving trips.** Event deletion is decided (D-003: soft delete from the edit sheet). Still open: can the user delete a whole trip, and from where (Review)? Assumed: yes, with confirmation, from trip detail.
- **OQ-9 — Year filter behavior.** Review defaults to the current year. Should there be an "All years" option? What is shown for a year with zero trips?
