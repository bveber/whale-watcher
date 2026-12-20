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

  // Tapping again takes the star off.
  await page.getByRole("button", { name: "★ Starred" }).click();
  await expect(info(page).getByRole("status")).toHaveText("Saved ✓");
  await page.reload();
  await expect(page.getByRole("button", { name: "☆ Star this trip" })).toBeVisible();
});
