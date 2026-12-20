// Cloud backup flows (spec 003), with Firebase faked by Playwright routes.

import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { FakeFirebase, TEST_CONFIG } from "../tests/helpers/fake-firebase.mjs";
import { buildTrip } from "../web/js/trips.js";

const MAUI = { latitude: 20.79, longitude: -156.51 };
test.use({ geolocation: MAUI, permissions: ["geolocation"] });

const AREA = "previews/dev/"; // localhost never saves real trips (Q12)
const homeActions = (page) => page.locator(".home__actions").getByRole("button");
const backupLine = (page) => page.locator(".home__backup");
const grid = (page) => page.getByRole("group", { name: "Log a behavior" });

/** Serve the app a cloud config pointing at `fake` (by default a set-up project). */
async function withCloud(page, { fake = new FakeFirebase(), config = TEST_CONFIG } = {}) {
  const source = readFileSync(new URL("../web/js/config/cloud.js", import.meta.url), "utf8")
    .replace(/apiKey: "[^"]*"/, `apiKey: "${config.apiKey}"`)
    .replace(/projectId: "[^"]*"/, `projectId: "${config.projectId}"`)
    .replace(/account: "[^"]*"/, `account: "${config.account}"`);
  await page.route("**/js/config/cloud.js", (route) => route.fulfill({ contentType: "text/javascript", body: source }));
  await page.route(/googleapis\.com/, fake.route);
  return fake;
}

async function signIn(page, password = "whales") {
  await page.goto("./");
  await backupLine(page).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Back up trips");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

async function logKaiTrip(page, behaviors) {
  await page.getByRole("button", { name: "Log a trip" }).click();
  await page.getByRole("button", { name: "Kai", exact: true }).click();
  await page.getByRole("button", { name: "9:50 AM" }).click();
  await page.getByRole("button", { name: "Start trip" }).click();
  for (const [i, behavior] of behaviors.entries()) {
    await grid(page).getByRole("button", { name: behavior, exact: true }).click();
    await expect(page.getByText(`${i + 1} logged`)).toBeVisible();
  }
  await page.getByRole("button", { name: "End trip" }).click();
  await page.getByRole("button", { name: "Tap again to end" }).click();
  await page.getByRole("button", { name: "Done" }).click(); // the Trip ended panel (spec 007)
  await expect(homeActions(page)).toHaveText(["Log a trip", "Review"]);
}

test("signed out, the whole app works and nothing is sent anywhere (Q6)", async ({ page }) => {
  const fake = await withCloud(page);
  await page.goto("./");
  await expect(homeActions(page)).toHaveText(["Log a trip", "Review"]);
  await expect(backupLine(page)).toHaveText("Back up trips");
  await logKaiTrip(page, ["Breach", "Spyhop"]);
  await page.getByRole("button", { name: "Review" }).click();
  await expect(page.getByText("2 sightings")).toBeVisible();
  expect(fake.requests).toEqual([]);
});

test("before Firebase is set up, Home has no backup line", async ({ page }) => {
  await withCloud(page, { config: { apiKey: "", projectId: "", account: "" } });
  await page.goto("./");
  await expect(homeActions(page)).toHaveText(["Log a trip", "Review"]);
  await expect(backupLine(page)).toHaveCount(0);
});

test("sign in, log a trip with no signal, and it saves once signal returns (FR-30, FR-31, FR-33)", async ({ page }) => {
  const fake = await withCloud(page);
  await signIn(page);
  await expect(backupLine(page)).toHaveText("✓ Trips saved online");

  fake.offline = true;
  await logKaiTrip(page, ["Breach", "Mother", "Calf"]);
  await expect(backupLine(page)).toHaveText("Trips will save online when there's signal");

  fake.offline = false;
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(backupLine(page)).toHaveText("✓ Trips saved online");
  const saved = fake.saved("uid-a", AREA);
  expect(saved.filter((x) => x.path.startsWith("trips/"))).toHaveLength(1);
  const events = saved.filter((x) => x.path.startsWith("events/")).map((x) => x.record);
  expect(events.map((e) => e.behaviorType).sort()).toEqual(["breach", "calf", "mother"]);
  expect(events[0].latitude).toBeCloseTo(MAUI.latitude); // Q9: GPS goes online too

  await backupLine(page).click();
  await expect(page.getByText("This phone is saving to the shared logbook.")).toBeVisible();
  await expect(page.getByRole("status")).toContainText("✓ All trips saved online · last saved");
});

test("after the phone's storage is wiped, signing in brings the trips back (FR-32)", async ({ page }) => {
  const fake = await withCloud(page);
  await signIn(page);
  await logKaiTrip(page, ["Breach", "Spyhop"]);
  await expect(backupLine(page)).toHaveText("✓ Trips saved online");

  // Wipe the app's storage from a page of the same site that doesn't open it.
  await page.goto("./manifest.webmanifest");
  await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.deleteDatabase("whale-watch-log");
        request.onsuccess = resolve;
        request.onerror = () => reject(request.error);
      }),
  );
  await page.goto("./");
  await expect(backupLine(page)).toHaveText("Back up trips");
  await page.getByRole("button", { name: "Review" }).click();
  await expect(page.getByText("No trips in")).toBeVisible();

  await signIn(page);
  await expect(backupLine(page)).toHaveText("✓ Trips saved online");
  await page.getByRole("button", { name: "Review" }).click();
  await expect(page.getByText("2 sightings")).toBeVisible();
  expect(fake.saved("uid-a", AREA)).toHaveLength(3);
});

test("a wrong password shows a plain message and stays signed out", async ({ page }) => {
  await withCloud(page);
  await signIn(page, "orca");
  await expect(page.getByRole("alert")).toHaveText("That password didn't work. Please check it and try again.");
  await expect(page.getByRole("button", { name: "Sign in" })).toBeEnabled();
  await page.getByRole("button", { name: "‹ Back" }).click();
  await expect(backupLine(page)).toHaveText("Back up trips");
});

test("signing out with changes still waiting says so on the second tap, and keeps the trips (Q11)", async ({ page }) => {
  const fake = await withCloud(page);
  await signIn(page);
  await expect(backupLine(page)).toHaveText("✓ Trips saved online");
  fake.offline = true;
  await logKaiTrip(page, ["Escort"]);

  await backupLine(page).click();
  await expect(page.getByRole("status")).toHaveText("2 changes waiting for signal");
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("button", { name: "2 changes aren't online yet. Tap again to sign out" }).click();
  await expect(backupLine(page)).toHaveText("Back up trips");
  await page.getByRole("button", { name: "Review" }).click();
  await expect(page.getByText("1 sighting")).toBeVisible();
});

test("a trip another phone is logging shows in Review with Continue trip, which moves it to this phone (Q16, Q17)", async ({ page }) => {
  const fake = await withCloud(page);
  const aloha = { ...buildTrip({ boatName: "Aloha", time: "09:30" }), phoneId: "other-phone" };
  fake.seed("trips", aloha, { uid: "uid-a", area: AREA });
  await signIn(page);
  await expect(backupLine(page)).toHaveText("✓ Trips saved online");
  await expect(homeActions(page)).toHaveText(["Log a trip", "Review"]); // not this phone's to resume

  await page.getByRole("button", { name: "Review" }).click();
  const card = page.locator(".trip-card").filter({ hasText: "Aloha" });
  await expect(card.locator(".badge")).toHaveText("In progress");
  await card.click();
  await expect(page.getByRole("button", { name: "Resume logging" })).toHaveCount(0);
  await page.getByRole("button", { name: "Continue trip" }).click();
  await grid(page).getByRole("button", { name: "Breach", exact: true }).click();
  await expect(page.getByText("1 logged")).toBeVisible();

  await page.getByRole("button", { name: "‹ Home" }).click();
  await expect(homeActions(page).first()).toContainText("Resume trip");
  await expect(backupLine(page)).toHaveText("✓ Trips saved online");
  const online = fake.saved("uid-a", AREA).find((x) => x.path === `trips/${aloha.id}`).record;
  expect(online.phoneId).not.toBe("other-phone");
});
