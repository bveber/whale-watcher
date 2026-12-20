// Review flows at phone size (spec 005, FR-19 – FR-24). Playwright's clock
// control logs trips "in 2025" and "in 2026" (timezone: Pacific/Honolulu).

import { test, expect } from "@playwright/test";

const MAUI = { latitude: 20.79, longitude: -156.51 };
test.use({ geolocation: MAUI, permissions: ["geolocation"] });

const at = (localTime) => new Date(`${localTime}-10:00`);
const heading = (page) => page.getByRole("heading", { level: 1 });
const grid = (page) => page.getByRole("group", { name: "Log a behavior" });
const cards = (page) => page.locator(".trip-card");
const cardBoats = (page) => cards(page).locator(".trip-card__boat");
const sightings = (page) => page.getByRole("list", { name: "Sightings" }).getByRole("listitem");
const sightingLabels = (page) => sightings(page).locator(".sighting__behavior");
const yearSelect = (page) => page.getByRole("combobox", { name: "Year" });
const undoBar = (page) => page.locator(".undo-bar");
const homeActions = (page) => page.locator(".home__actions").getByRole("button");

/** From Home: start a trip, log behaviors (one per given time), and optionally end it. */
async function logTrip(page, { boat, slot, startAt, taps = [], end = true }) {
  await page.clock.setFixedTime(at(startAt));
  await page.getByRole("button", { name: "Log a trip" }).click(); // callers end any earlier trip first
  await page.getByRole("button", { name: boat, exact: true }).click();
  await page.getByRole("button", { name: slot, exact: true }).click();
  await page.getByRole("button", { name: "Start trip" }).click();
  await expect(page.getByText("0 logged")).toBeVisible();
  await expect(heading(page)).toHaveText(`${boat} · ${slot}`);
  for (const [label, time] of taps) {
    await page.clock.setFixedTime(at(time));
    await grid(page).getByRole("button", { name: label, exact: true }).click();
  }
  await expect(page.getByText(`${taps.length} logged`)).toBeVisible();
  if (end) {
    await page.getByRole("button", { name: "End trip" }).click();
    await page.getByRole("button", { name: "Tap again to end" }).click();
    await page.getByRole("button", { name: "Done" }).click(); // the Trip ended panel (spec 007)
  } else {
    await page.getByRole("button", { name: "‹ Home" }).click();
  }
  await expect(homeActions(page).first()).toBeVisible();
}

async function openReview(page) {
  await page.getByRole("button", { name: "Review", exact: true }).click();
  await expect(heading(page)).toHaveText("Trips");
}

test("Review lists the year's trips newest first, switches year, and Back keeps the year (FR-21, FR-22)", async ({ page }) => {
  await page.clock.setFixedTime(at("2025-06-01T08:00:00"));
  await page.goto("./");
  await logTrip(page, {
    boat: "Kai",
    slot: "9:50 AM",
    startAt: "2025-06-01T08:00:00",
    taps: [["Escort", "2025-06-01T09:40:00"]],
  });
  await logTrip(page, {
    boat: "Aloha",
    slot: "7:00 AM",
    startAt: "2026-12-19T06:00:00",
    taps: [["Breach", "2026-12-19T07:10:00"], ["Escort", "2026-12-19T07:20:00"]],
  });
  await logTrip(page, {
    boat: "Kai",
    slot: "9:50 AM",
    startAt: "2026-12-19T09:00:00",
    taps: [["Spyhop", "2026-12-19T09:35:00"]],
    end: false,
  });

  await openReview(page);
  await expect(yearSelect(page)).toHaveValue("2026");
  await expect(yearSelect(page).locator("option")).toHaveText(["2026", "2025"]);
  await expect(cardBoats(page)).toHaveText(["Kai", "Aloha"]);
  await expect(cards(page).first()).toContainText("Sat, Dec 19 · 9:50 AM");
  await expect(cards(page).first()).toContainText("1 sighting");
  await expect(cards(page).first().locator(".badge")).toHaveText("In progress");
  await expect(cards(page).nth(1)).toContainText("2 sightings");
  await expect(cards(page).nth(1).locator(".badge")).toHaveCount(0);

  await yearSelect(page).selectOption("2025");
  await expect(cardBoats(page)).toHaveText(["Kai"]);
  await expect(cards(page).first()).toContainText("Sun, Jun 1 · 9:50 AM");

  // Back from trip detail returns to the same year.
  await cards(page).first().click();
  await expect(heading(page)).toHaveText("Kai · 9:50 AM");
  await page.getByRole("button", { name: "‹ Back" }).click();
  await expect(heading(page)).toHaveText("Trips");
  await expect(yearSelect(page)).toHaveValue("2025");

  // Back from the list goes Home, not through each year viewed.
  await page.goBack();
  await expect(homeActions(page).first()).toContainText("Resume trip");
});

test("an empty year offers Log a trip; bad links land on this year's trips", async ({ page }) => {
  await page.clock.setFixedTime(at("2026-12-19T08:00:00"));
  await page.goto("./#/review");
  await expect(page.getByText("No trips in 2026")).toBeVisible();

  await page.goto("./#/review/2024");
  await expect(page.getByText("No trips in 2024")).toBeVisible();
  await expect(yearSelect(page)).toHaveValue("2024");

  await page.goto("./#/review/abc");
  await expect(yearSelect(page)).toHaveValue("2026");
  await page.goto("./#/trips/00000000-0000-4000-8000-000000000000");
  await expect(heading(page)).toHaveText("Trips");

  await page.getByRole("button", { name: "Log a trip" }).click();
  await expect(heading(page)).toHaveText("Which boat?");
});

test("trip detail lists sightings oldest first, and edits from it save automatically (FR-23, FR-24)", async ({ page }) => {
  await page.clock.setFixedTime(at("2026-12-19T09:00:00"));
  await page.goto("./");
  await logTrip(page, {
    boat: "Kai",
    slot: "9:50 AM",
    startAt: "2026-12-19T09:00:00",
    taps: [["Escort", "2026-12-19T09:40:00"], ["Breach", "2026-12-19T09:41:00"], ["Spyhop", "2026-12-19T09:42:00"]],
  });

  await openReview(page);
  await cards(page).first().click();
  // The trip ended right after its last tap.
  await expect(page.locator(".trip-detail__meta")).toHaveText("Sat, Dec 19 · Ended 9:42 AM");
  await expect(sightingLabels(page)).toHaveText(["Escort", "Breach", "Spyhop"]);
  await expect(sightings(page).first().locator(".sighting__time")).toHaveText("9:40:00 AM");
  await expect(page.getByRole("button", { name: "Continue trip" })).toBeVisible();

  // Same sheet as logging: auto-save, no Save button.
  await sightings(page).nth(1).click();
  const sheet = page.getByRole("dialog", { name: "Edit sighting" });
  await expect(sheet.getByRole("button", { name: "Save" })).toHaveCount(0);
  await sheet.getByLabel("Behavior", { exact: true }).selectOption({ label: "Tail slap" });
  await sheet.getByLabel("Note").pressSequentially("mother and calf");
  await expect(sheet.getByRole("status")).toHaveText("Saved ✓");
  await expect(sightings(page).nth(1).locator(".sighting__note")).toHaveText("mother and calf");

  await page.reload();
  await expect(sightingLabels(page)).toHaveText(["Escort", "Tail slap", "Spyhop"]);
  await expect(sightings(page).nth(1).locator(".sighting__note")).toHaveText("mother and calf");

  // Deleting a sighting from detail.
  await sightings(page).first().click();
  await page.getByRole("button", { name: "Delete sighting" }).click();
  await page.getByRole("button", { name: "Tap again to delete" }).click();
  await expect(sightingLabels(page)).toHaveText(["Tail slap", "Spyhop"]);
});

test("a sighting's location shows on trip detail, read-only, and not in the edit sheet (FR-38, spec 008 Q6)", async ({ page }) => {
  // Real clock here: the faked GPS fix carries real time, so under a fake
  // clock it would look stale and no location would be saved.
  await page.goto("./");
  await page.getByRole("button", { name: "Log a trip" }).click();
  await page.getByRole("button", { name: "Kai", exact: true }).click();
  await page.getByRole("button", { name: "9:50 AM" }).click();
  await page.getByRole("button", { name: "Start trip" }).click();
  await expect(page.getByText("📍 GPS on")).toBeVisible();
  await grid(page).getByRole("button", { name: "Escort", exact: true }).click();
  await expect(page.locator(".event").getByLabel("location saved")).toHaveCount(1);
  await page.getByRole("button", { name: "End trip" }).click();
  await page.getByRole("button", { name: "Tap again to end" }).click();
  await page.getByRole("button", { name: "Done" }).click(); // the Trip ended panel (spec 007)

  await openReview(page);
  await cards(page).first().click();
  await expect(sightings(page).locator(".sighting__where")).toHaveText(["Lat 20.79000, Long -156.51000"]);
  await sightings(page).first().click();
  const sheet = page.getByRole("dialog", { name: "Edit sighting" });
  await expect(sheet.getByLabel("Behavior", { exact: true })).toBeVisible();
  await expect(sheet).not.toContainText("20.79");
  await expect(sheet).not.toContainText("156.51");
  await expect(sheet.locator("input, select, textarea")).toHaveCount(2); // behavior + note only
});

test("Continue trip asks before ending another trip, then reopens it for logging (FR-19, FR-20, Q6)", async ({ page }) => {
  await page.clock.setFixedTime(at("2026-12-19T09:00:00"));
  await page.goto("./");
  await logTrip(page, {
    boat: "Kai",
    slot: "9:50 AM",
    startAt: "2026-12-19T09:00:00",
    taps: [["Escort", "2026-12-19T09:40:00"]],
  });
  await logTrip(page, {
    boat: "Aloha",
    slot: "11:50 AM",
    startAt: "2026-12-19T11:50:00",
    taps: [["Breach", "2026-12-19T12:10:00"]],
    end: false,
  });

  await openReview(page);
  await cards(page).filter({ hasText: "Kai" }).click();
  await page.getByRole("button", { name: "Continue trip" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("End the current Aloha · 11:50 AM trip and continue this one?");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(heading(page)).toHaveText("Kai · 9:50 AM");
  await expect(page.getByRole("button", { name: "Continue trip" })).toBeVisible();

  await page.getByRole("button", { name: "Continue trip" }).click();
  await page.getByRole("button", { name: "End & continue" }).click();
  await expect(heading(page)).toHaveText("Kai · 9:50 AM");
  await expect(page.getByText("1 logged")).toBeVisible(); // the logging screen, with its old sighting
  await page.clock.setFixedTime(at("2026-12-19T12:30:00"));
  await grid(page).getByRole("button", { name: "Spyhop", exact: true }).click();
  await expect(page.getByText("2 logged")).toBeVisible();

  await page.getByRole("button", { name: "‹ Home" }).click();
  await expect(homeActions(page).first()).toHaveText("Resume tripKai · 9:50 AM");
  await openReview(page);
  const kai = cards(page).filter({ hasText: "Kai" });
  await expect(kai).toContainText("2 sightings");
  await expect(kai.locator(".badge")).toHaveText("In progress");
  await expect(cards(page).filter({ hasText: "Aloha" }).locator(".badge")).toHaveCount(0);

  await kai.click();
  await expect(page.locator(".trip-detail__meta")).toContainText("In progress");
  await page.getByRole("button", { name: "Resume logging" }).click();
  await expect(page.getByText("2 logged")).toBeVisible();
});

test("Delete trip takes two taps, and Undo brings it back until another screen opens (Q5)", async ({ page }) => {
  await page.clock.setFixedTime(at("2026-12-19T09:00:00"));
  await page.goto("./");
  await logTrip(page, {
    boat: "Kai",
    slot: "9:50 AM",
    startAt: "2026-12-19T09:00:00",
    taps: [["Escort", "2026-12-19T09:40:00"], ["Breach", "2026-12-19T09:41:00"]],
  });
  await logTrip(page, {
    boat: "Aloha",
    slot: "11:50 AM",
    startAt: "2026-12-19T11:50:00",
    taps: [["Breach", "2026-12-19T12:10:00"]],
    end: false,
  });

  // Delete the in-progress trip, then undo.
  await openReview(page);
  await cards(page).filter({ hasText: "Aloha" }).click();
  await page.getByRole("button", { name: "Delete trip" }).click();
  await expect(heading(page)).toHaveText("Aloha · 11:50 AM"); // one tap only arms it
  await page.getByRole("button", { name: "Tap again to delete trip" }).click();
  await expect(heading(page)).toHaveText("Trips");
  await expect(cardBoats(page)).toHaveText(["Kai"]);
  await expect(undoBar(page)).toContainText("Deleted Aloha · 11:50 AM");

  await undoBar(page).getByRole("button", { name: "Undo" }).click();
  await expect(undoBar(page)).toHaveCount(0);
  await expect(cardBoats(page)).toHaveText(["Aloha", "Kai"]);
  await expect(cards(page).filter({ hasText: "Aloha" })).toContainText("1 sighting");
  await expect(cards(page).filter({ hasText: "Aloha" }).locator(".badge")).toHaveText("In progress");
  await page.getByRole("button", { name: "‹ Home" }).click();
  await expect(homeActions(page).first()).toHaveText("Resume tripAloha · 11:50 AM");

  // Delete the ended trip; leaving the list ends the chance to undo.
  await openReview(page);
  await cards(page).filter({ hasText: "Kai" }).click();
  await page.getByRole("button", { name: "Delete trip" }).click();
  await page.getByRole("button", { name: "Tap again to delete trip" }).click();
  await expect(undoBar(page)).toContainText("Deleted Kai · 9:50 AM");
  await expect(cardBoats(page)).toHaveText(["Aloha"]);
  await page.getByRole("button", { name: "‹ Home" }).click();
  await openReview(page);
  await expect(undoBar(page)).toHaveCount(0);
  await expect(cardBoats(page)).toHaveText(["Aloha"]);

  // Deleting the in-progress trip takes Resume off Home.
  await cards(page).first().click();
  await page.getByRole("button", { name: "Delete trip" }).click();
  await page.getByRole("button", { name: "Tap again to delete trip" }).click();
  await expect(page.getByText("No trips in 2026")).toBeVisible();
  await page.getByRole("button", { name: "‹ Home" }).click();
  await expect(homeActions(page)).toHaveText(["Log a trip", "Review"]);
});
