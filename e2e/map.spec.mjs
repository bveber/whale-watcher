// The map in Review and sighting locations (spec 008, FR-36 – FR-38). Map
// pictures are blocked, so tests never contact OpenStreetMap, and the "needs
// signal" line is what shows over the pins.

import { test, expect } from "@playwright/test";

const MAALAEA = { latitude: 20.79, longitude: -156.51 };
const LAHAINA = { latitude: 20.87, longitude: -156.68 };
test.use({ geolocation: MAALAEA, permissions: ["geolocation"] });

const heading = (page) => page.getByRole("heading", { level: 1 });
const grid = (page) => page.getByRole("group", { name: "Log a behavior" });
const pins = (page) => page.locator(".map-pin");
const showOnMap = (page) => page.getByRole("button", { name: "Show on map", exact: true });
const cardMapButtons = (page) => page.getByRole("button", { name: /^Show on map, / });

test.beforeEach(async ({ page }) => {
  await page.route("https://tile.openstreetmap.org/**", (route) => route.abort());
});

/**
 * From Home: start a trip, tap behaviors and end it, starring it if asked.
 * Real clock: the faked GPS fix carries real time, so under a fake clock no location is saved.
 */
async function logTrip(page, { boat, slot, taps, star = false }) {
  await page.getByRole("button", { name: "Log a trip" }).click();
  await page.getByRole("button", { name: boat, exact: true }).click();
  await page.getByRole("button", { name: slot, exact: true }).click();
  await page.getByRole("button", { name: "Start trip" }).click();
  await expect(page.getByText("📍 GPS on")).toBeVisible();
  for (const label of taps) await grid(page).getByRole("button", { name: label, exact: true }).click();
  await expect(page.getByText(`${taps.length} logged`)).toBeVisible();
  await page.getByRole("button", { name: "End trip" }).click();
  await page.getByRole("button", { name: "Tap again to end" }).click();
  if (star) await page.getByRole("button", { name: "☆ Star this trip" }).click();
  await page.getByRole("button", { name: "Done" }).click();
}

async function openReview(page) {
  await page.getByRole("button", { name: "Review", exact: true }).click();
  await expect(heading(page)).toHaveText("Trips");
}

test("Show on map: one pin per trip and place, a panel naming the trip, and Back to where it was opened (FR-36, FR-37)", async ({
  page,
  context,
}) => {
  await page.goto("./");
  await logTrip(page, { boat: "Kai", slot: "9:50 AM", taps: ["Breach", "Spyhop", "Breach"] });
  await context.setGeolocation(LAHAINA);
  await logTrip(page, { boat: "Aloha", slot: "7:00 AM", taps: ["Calf"], star: true });

  await openReview(page);
  await showOnMap(page).click();
  await expect(heading(page)).toHaveText(/^Map · \d{4}$/);
  await expect(pins(page)).toHaveCount(2);
  await expect(page.getByText("The map needs signal. Your pins are still here.")).toBeVisible();
  await expect(page.getByText("© OpenStreetMap")).toBeVisible();

  // The boat sat still for three sightings: one pin with 3 in it.
  await page.getByRole("button", { name: "Kai · 9:50 AM, 3 sightings" }).click();
  const panel = page.getByRole("dialog", { name: "Kai · 9:50 AM" });
  await expect(panel).toContainText("3 sightings");
  // Each sighting on its own line with its time, oldest first (spec 008 Q12).
  const rows = panel.getByRole("list", { name: "Sightings" }).getByRole("listitem");
  await expect(rows.locator(".sighting__behavior")).toHaveText(["Breach", "Spyhop", "Breach"]);
  await expect(rows.locator(".sighting__time")).toHaveText([/^\d{1,2}:\d{2}:\d{2} [AP]M$/, /:\d{2} [AP]M$/, /:\d{2} [AP]M$/]);
  await panel.getByRole("button", { name: "Open trip" }).click();
  await expect(heading(page)).toHaveText("Kai · 9:50 AM");

  await page.getByRole("button", { name: "‹ Back" }).click();
  await expect(heading(page)).toHaveText(/^Map · \d{4}$/);
  await expect(pins(page)).toHaveCount(2);
  await page.getByRole("button", { name: "‹ Back" }).click();
  await expect(heading(page)).toHaveText("Trips");
});

test("each trip card has its own Show on map; the rest of the card still opens the trip (spec 008 Q10, Q11)", async ({
  page,
  context,
}) => {
  await page.goto("./");
  await logTrip(page, { boat: "Kai", slot: "9:50 AM", taps: ["Breach", "Spyhop"] });
  await context.setGeolocation(LAHAINA);
  await logTrip(page, { boat: "Aloha", slot: "7:00 AM", taps: ["Calf"] });

  await openReview(page);
  await expect(cardMapButtons(page)).toHaveCount(2);
  await page.getByRole("button", { name: "Show on map, Kai · 9:50 AM" }).click();
  await expect(heading(page)).toHaveText("Kai · 9:50 AM");
  await expect(pins(page)).toHaveCount(1);
  await page.getByRole("button", { name: "‹ Back" }).click();
  await expect(heading(page)).toHaveText("Trips");

  await page.locator(".trip-card").filter({ hasText: "Kai" }).click();
  await expect(heading(page)).toHaveText("Kai · 9:50 AM");
  await expect(page.getByRole("button", { name: "Done" })).toBeVisible();
});

test("with Starred only on, the map shows only starred trips (spec 008 Q9)", async ({ page, context }) => {
  await page.goto("./");
  await logTrip(page, { boat: "Kai", slot: "9:50 AM", taps: ["Breach"] });
  await context.setGeolocation(LAHAINA);
  await logTrip(page, { boat: "Aloha", slot: "7:00 AM", taps: ["Calf"], star: true });

  await openReview(page);
  await page.getByRole("button", { name: "☆ Starred only" }).click();
  await showOnMap(page).click();
  await expect(pins(page)).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Aloha · 7:00 AM, 1 sighting" })).toBeVisible();
  await page.getByRole("button", { name: "‹ Back" }).click();
  await expect(page.getByRole("button", { name: "★ Starred only" })).toBeVisible();
});

test("trip detail: each sighting's location, and Show on map for that trip only (FR-38, spec 008 Q3)", async ({
  page,
  context,
}) => {
  await page.goto("./");
  await logTrip(page, { boat: "Kai", slot: "9:50 AM", taps: ["Breach", "Calf"] });
  await context.setGeolocation(LAHAINA);
  await logTrip(page, { boat: "Aloha", slot: "7:00 AM", taps: ["Spyhop"] });

  await openReview(page);
  await page.locator(".trip-card").filter({ hasText: "Kai" }).click();
  await expect(page.locator(".sighting__where")).toHaveText([
    "Lat 20.79000, Long -156.51000",
    "Lat 20.79000, Long -156.51000",
  ]);
  await showOnMap(page).click();
  await expect(heading(page)).toHaveText("Kai · 9:50 AM");
  await expect(pins(page)).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Kai · 9:50 AM, 2 sightings" })).toBeVisible();
  await page.getByRole("button", { name: "‹ Back" }).click();
  await expect(heading(page)).toHaveText("Kai · 9:50 AM");
  await expect(page.getByRole("button", { name: "Done" })).toBeVisible();
});

test.describe("with location permission denied", () => {
  test.use({ permissions: [] });

  test("no location saved: no location line and no Show on map (spec 008 Q3)", async ({ page }) => {
    await page.goto("./");
    await page.getByRole("button", { name: "Log a trip" }).click();
    await page.getByRole("button", { name: "Kai", exact: true }).click();
    await page.getByRole("button", { name: "9:50 AM", exact: true }).click();
    await page.getByRole("button", { name: "Start trip" }).click();
    await expect(page.getByText("Location is off")).toBeVisible();
    await grid(page).getByRole("button", { name: "Breach", exact: true }).click();
    await expect(page.getByText("1 logged")).toBeVisible();
    await page.getByRole("button", { name: "End trip" }).click();
    await page.getByRole("button", { name: "Tap again to end" }).click();
    await page.getByRole("button", { name: "Done" }).click();

    await openReview(page);
    await expect(page.locator(".trip-card")).toHaveCount(1);
    await expect(showOnMap(page)).toHaveCount(0);
    await expect(cardMapButtons(page)).toHaveCount(0);
    await page.locator(".trip-card").click();
    await expect(page.locator(".sighting__behavior")).toHaveText(["Breach"]);
    await expect(page.locator(".sighting__where")).toHaveCount(0);
    await expect(showOnMap(page)).toBeHidden();
  });
});
