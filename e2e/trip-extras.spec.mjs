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
