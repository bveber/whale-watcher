// Trip notes and the star (spec 007, FR-34, FR-35): the Trip ended panel,
// trip detail, the trip cards and Starred only.

import { test, expect } from "@playwright/test";

const heading = (page) => page.getByRole("heading", { level: 1 });
const cards = (page) => page.locator(".trip-card");
const info = (page) => page.getByRole("region", { name: "About this trip" });

/** From Home: start a Kai or Aloha trip at `slot`, with no crew, and go back Home. */
async function startTrip(page, boat, slot) {
  await page.getByRole("button", { name: "Log a trip" }).click();
  await page.getByRole("button", { name: boat, exact: true }).click();
  await page.getByRole("button", { name: slot, exact: true }).click();
  await page.getByRole("button", { name: "Start trip" }).click();
  await expect(page.getByText("0 logged")).toBeVisible();
}

async function openReview(page) {
  await page.getByRole("button", { name: "Review", exact: true }).click();
  await expect(heading(page)).toHaveText("Trips");
}

test.beforeEach(async ({ page }) => {
  await page.goto("./");
});

test("the star and trip notes on trip detail save automatically and survive a reload (FR-34, FR-35)", async ({ page }) => {
  await startTrip(page, "Kai", "9:50 AM");
  await page.getByRole("button", { name: "‹ Home" }).click();
  await openReview(page);
  await cards(page).first().click();

  const star = page.getByRole("button", { name: "☆ Star this trip" });
  await expect(star).toHaveAttribute("aria-pressed", "false");
  await star.click();
  await expect(page.getByRole("button", { name: "★ Starred" })).toHaveAttribute("aria-pressed", "true");
  await expect(info(page).getByRole("status")).toHaveText("Saved ✓");

  await page.getByLabel("Trip notes (optional)").fill("Calm sea.\nA mother and calf stayed close.");
  await expect(info(page).getByRole("status")).toHaveText("Saved ✓");

  await page.reload();
  await expect(page.getByRole("button", { name: "★ Starred" })).toBeVisible();
  await expect(page.getByLabel("Trip notes (optional)")).toHaveValue("Calm sea.\nA mother and calf stayed close.");
  await page.getByRole("button", { name: "‹ Back" }).click();
  await expect(cards(page).first().locator(".trip-card__notes")).toHaveText("Calm sea."); // first line only
  await cards(page).first().click();

  // Tapping again takes the star off.
  await page.getByRole("button", { name: "★ Starred" }).click();
  await expect(info(page).getByRole("status")).toHaveText("Saved ✓");
  await page.reload();
  await expect(page.getByRole("button", { name: "☆ Star this trip" })).toBeVisible();
});

/** On the logging screen: End trip, then Tap again to end. */
async function endTrip(page) {
  await page.getByRole("button", { name: "End trip" }).click();
  await page.getByRole("button", { name: "Tap again to end" }).click();
}

const panel = (page) => page.getByRole("dialog", { name: "Trip ended" });

test("after End trip, the Trip ended panel takes a star and notes, then Done goes Home (FR-17, Q2)", async ({ page }) => {
  await startTrip(page, "Kai", "9:50 AM");
  await page.getByRole("group", { name: "Log a behavior" }).getByRole("button", { name: "Breach" }).click();
  await expect(page.getByText("1 logged")).toBeVisible();
  await endTrip(page);

  await expect(panel(page)).toBeVisible();
  await expect(panel(page)).toContainText("Kai · 9:50 AM · 1 sighting");
  await panel(page).getByRole("button", { name: "☆ Star this trip" }).click();
  await panel(page).getByLabel("Trip notes (optional)").fill("Calm sea, lots of breaches");
  await expect(panel(page).getByRole("status")).toHaveText("Saved ✓");
  await panel(page).getByRole("button", { name: "Done" }).click();
  await expect(panel(page)).toBeHidden();
  await expect(page.locator(".home__actions").getByRole("button")).toHaveText(["Log a trip", "Review"]);

  // Reloading Home doesn't show the panel again.
  await page.reload();
  await expect(page.getByRole("button", { name: "Review", exact: true })).toBeVisible();
  await expect(panel(page)).toHaveCount(0);

  // The card shows the star and the notes, with the time, crew and sightings as before (Q3).
  await openReview(page);
  await expect(cards(page).first().getByRole("img", { name: "Starred" })).toHaveText("★");
  await expect(cards(page).first().locator(".trip-card__notes")).toHaveText("Calm sea, lots of breaches");
  await expect(cards(page).first().locator(".trip-card__count")).toHaveText("1 sighting");
  await cards(page).first().click();
  await expect(page.getByRole("button", { name: "★ Starred" })).toBeVisible();
  await expect(page.getByLabel("Trip notes (optional)")).toHaveValue("Calm sea, lots of breaches");
});

test("Done straight away, or the phone's Back, leaves the trip as it was (Q2)", async ({ page }) => {
  await startTrip(page, "Kai", "9:50 AM");
  await endTrip(page);
  await panel(page).getByRole("button", { name: "Done" }).click();

  await startTrip(page, "Aloha", "7:00 AM");
  await endTrip(page);
  await expect(panel(page)).toBeVisible();
  // Notes typed just before Back are still saved.
  await panel(page).getByLabel("Trip notes (optional)").fill("Windy");
  await page.goBack();
  await expect(panel(page)).toHaveCount(0);
  await expect(heading(page)).toHaveText("Whale Watch Log");

  await openReview(page);
  const kai = cards(page).filter({ hasText: "Kai" });
  await expect(kai.getByRole("img", { name: "Starred" })).toHaveCount(0);
  await expect(kai.locator(".trip-card__notes")).toHaveCount(0);
  await kai.click();
  await expect(page.getByRole("button", { name: "☆ Star this trip" })).toBeVisible();
  await expect(page.getByLabel("Trip notes (optional)")).toHaveValue("");
  await page.getByRole("button", { name: "‹ Back" }).click();
  await cards(page).filter({ hasText: "Aloha" }).click();
  await expect(page.getByLabel("Trip notes (optional)")).toHaveValue("Windy");
});

test("ending a trip with End & start new shows no panel (Q5)", async ({ page }) => {
  await startTrip(page, "Kai", "9:50 AM");
  await page.getByRole("button", { name: "‹ Home" }).click();
  await page.getByRole("button", { name: "Log a trip" }).click();
  await page.getByRole("button", { name: "End & start new" }).click();
  await expect(heading(page)).toHaveText("Which boat?");
  await expect(panel(page)).toHaveCount(0);
});

test("Starred only shows the year's starred trips, keeps the filter on Back and across years (FR-21, Q8)", async ({ page }) => {
  const at = (localTime) => new Date(`${localTime}-10:00`); // Pacific/Honolulu
  await page.clock.setFixedTime(at("2025-07-01T09:00"));
  await startTrip(page, "Kai", "9:50 AM");
  await endTrip(page);
  await panel(page).getByRole("button", { name: "Done" }).click();

  await page.clock.setFixedTime(at("2026-12-19T09:00"));
  await startTrip(page, "Kai", "9:50 AM");
  await endTrip(page);
  await panel(page).getByRole("button", { name: "☆ Star this trip" }).click();
  await expect(panel(page).getByRole("status")).toHaveText("Saved ✓");
  await panel(page).getByRole("button", { name: "Done" }).click();
  await startTrip(page, "Aloha", "7:00 AM");
  await endTrip(page);
  await panel(page).getByRole("button", { name: "Done" }).click();

  await openReview(page);
  await expect(cards(page)).toHaveCount(2);
  await page.getByRole("button", { name: "☆ Starred only" }).click();
  const filter = page.getByRole("button", { name: "★ Starred only" });
  await expect(filter).toHaveAttribute("aria-pressed", "true");
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page).locator(".trip-card__boat")).toHaveText("Kai ★");

  // Back from the trip returns to the filtered list.
  await cards(page).first().click();
  await expect(heading(page)).toHaveText("Kai · 9:50 AM");
  await page.getByRole("button", { name: "‹ Back" }).click();
  await expect(filter).toBeVisible();
  await expect(cards(page)).toHaveCount(1);

  // Another year keeps the filter; a year with no starred trips offers Show all trips.
  await page.getByRole("combobox", { name: "Year" }).selectOption("2025");
  await expect(page.getByText("No starred trips in 2025")).toBeVisible();
  await page.getByRole("button", { name: "Show all trips" }).click();
  await expect(cards(page)).toHaveCount(1);
  await expect(page.getByRole("button", { name: "☆ Starred only" })).toHaveAttribute("aria-pressed", "false");

  // Back from the list still goes Home, and Review from Home starts with the filter off.
  await page.getByRole("button", { name: "☆ Starred only" }).click();
  await page.goBack();
  await expect(heading(page)).toHaveText("Whale Watch Log");
  await openReview(page);
  await expect(page.getByRole("button", { name: "☆ Starred only" })).toBeVisible();
  await expect(cards(page)).toHaveCount(2);
});

test("an empty year shows no Starred only button, just Log a trip", async ({ page }) => {
  await openReview(page);
  await expect(page.getByText(/^No trips in \d{4}$/)).toBeVisible();
  await expect(page.getByRole("button", { name: /Starred only/ })).toHaveCount(0);
});

test("trip detail's Done saves and goes Home; Continue trip is no longer the main button (revision 2, Q9 – Q12)", async ({ page }) => {
  await startTrip(page, "Kai", "9:50 AM");
  await endTrip(page);
  await panel(page).getByRole("button", { name: "Done" }).click();
  await openReview(page);
  await cards(page).first().click();

  const actions = page.locator(".trip-detail__actions").getByRole("button");
  await expect(actions).toHaveText(["DoneBack to Home", "Continue trip", "Delete trip"]);
  await expect(actions.first()).toHaveClass(/btn--primary/);
  await expect(page.getByRole("button", { name: "Continue trip" })).toHaveClass(/btn--secondary/);

  // Notes typed just before Done are saved; the phone's Back from Home returns to the trip list.
  await page.getByLabel("Trip notes (optional)").fill("Whale song on the hydrophone");
  await page.getByRole("button", { name: /^Done/ }).click();
  await expect(heading(page)).toHaveText("Whale Watch Log");
  await page.goBack();
  await expect(heading(page)).toHaveText("Trips");
  await expect(cards(page).first().locator(".trip-card__notes")).toHaveText("Whale song on the hydrophone");
});
