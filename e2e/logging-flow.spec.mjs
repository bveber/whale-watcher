// Core trip setup + live logging flows at phone size (spec 004).

import { test, expect } from "@playwright/test";

const MAUI = { latitude: 20.79, longitude: -156.51 };
test.use({ geolocation: MAUI, permissions: ["geolocation"] });

const grid = (page) => page.getByRole("group", { name: "Log a behavior" });
const tap = (page, label) => grid(page).getByRole("button", { name: label, exact: true }).click();
const rows = (page) => page.getByRole("list", { name: "Logged sightings" }).getByRole("listitem");
const rowLabels = (page) => rows(page).locator(".event__behavior");
const homeActions = (page) => page.locator(".home__actions").getByRole("button");

/**
 * A sheet closed by a button removes its own history entry with history.back(),
 * which lands a moment later. Wait for that before navigating, or the late
 * back step can cancel the navigation (page.reload: net::ERR_ABORTED).
 */
async function sheetHistorySettled(page) {
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => history.state?.sheet ?? null)).toBeNull();
}

async function startKaiTrip(page) {
  await page.goto("./");
  await page.getByRole("button", { name: "Log a trip" }).click();
  await page.getByRole("button", { name: "Kai", exact: true }).click();
  await page.getByRole("button", { name: "9:50 AM" }).click();
  await page.getByRole("button", { name: "Start trip" }).click(); // crew is optional (spec 006)
  await expect(page.getByText("0 logged")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kai · 9:50 AM");
}

test("home shows exactly the two FR-1 actions when no trip is in progress", async ({ page }) => {
  await page.goto("./");
  await expect(homeActions(page)).toHaveText(["Log a trip", "Review"]);
  await page.getByRole("button", { name: "Review" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Trips"); // spec 005
});

test("log, edit, delete, survive a reload, resume, and end a trip", async ({ page }) => {
  await startKaiTrip(page);
  await expect(page.getByText("📍 GPS on")).toBeVisible();
  await expect(grid(page).getByRole("button")).toHaveCount(12);
  await expect(grid(page).getByRole("button").nth(0)).toHaveText("Breach"); // spec 006
  await expect(grid(page).getByRole("button").nth(1)).toHaveText("Spyhop");

  // FR-12/FR-14: one tap per event, newest first, with location (FR-27).
  await tap(page, "Escort");
  await tap(page, "Breach");
  await tap(page, "Spyhop");
  await expect(rowLabels(page)).toHaveText(["Spyhop", "Breach", "Escort"]);
  await expect(rows(page).getByLabel("location saved")).toHaveCount(3);
  await expect(page.getByText("3 logged")).toBeVisible();

  // FR-15/FR-16: fix a mis-tap's behavior and add a note.
  await rows(page).first().click();
  const sheet = page.getByRole("dialog", { name: "Edit sighting" });
  await expect(sheet.getByRole("button", { name: "Save" })).toHaveCount(0); // auto-save, no Save button
  await sheet.getByLabel("Behavior", { exact: true }).selectOption({ label: "Tail slap" });
  await expect(rowLabels(page)).toHaveText(["Tail slap", "Breach", "Escort"]); // saved while still open
  await sheet.getByLabel("Note").fill("near the bow");
  await sheet.getByRole("button", { name: "‹ Back" }).click();
  await expect(sheet).toBeHidden();
  await expect(rows(page).first().getByLabel("has note")).toBeVisible();

  // Q6: delete needs a second tap.
  await rows(page).nth(1).click();
  await page.getByRole("button", { name: "Delete sighting" }).click();
  await page.getByRole("button", { name: "Tap again to delete" }).click();
  await expect(rowLabels(page)).toHaveText(["Tail slap", "Escort"]);
  await sheetHistorySettled(page);

  // FR-25/FR-26: a reload (or crash) loses nothing.
  await page.reload();
  await expect(rowLabels(page)).toHaveText(["Tail slap", "Escort"]);

  // FR-2: Resume from home.
  await page.getByRole("button", { name: "‹ Home" }).click();
  await expect(homeActions(page)).toHaveText(["Resume tripKai · 9:50 AM", "Log a trip", "Review"]);
  await page.getByRole("button", { name: /Resume trip/ }).click();
  await expect(rowLabels(page)).toHaveText(["Tail slap", "Escort"]);

  // FR-17/FR-18: End trip takes exactly one extra tap.
  await page.getByRole("button", { name: "End trip" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kai · 9:50 AM"); // still logging
  await page.getByRole("button", { name: "Tap again to end" }).click();
  await page.getByRole("button", { name: "Done" }).click(); // the Trip ended panel (spec 007)
  await expect(homeActions(page)).toHaveText(["Log a trip", "Review"]);
});

/** Each behavior button's height, its label's size, and whether the label fits inside its padding. */
function measureGrid(page) {
  return grid(page)
    .getByRole("button")
    .evaluateAll((buttons) =>
      buttons.map((button) => {
        const label = button.querySelector(".behavior__label").getBoundingClientRect();
        const style = getComputedStyle(button);
        const px = (...names) => names.reduce((sum, name) => sum + parseFloat(style[name]), 0);
        const { width, height } = button.getBoundingClientRect();
        return {
          text: button.textContent,
          height,
          minHeight: px("minHeight"),
          size: parseFloat(getComputedStyle(button.firstChild).fontSize),
          floor: px("fontSize"),
          fits:
            label.width <= width - px("paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth") &&
            label.height <= height - px("paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"),
        };
      }),
    );
}

test("each behavior label is as big as its button allows, and buttons keep their size (spec 009 Q2)", async ({ page }) => {
  await startKaiTrip(page);
  await expect(grid(page).getByRole("button", { name: "Tail throw", exact: true })).toBeVisible(); // spec 009 Q3
  await expect(grid(page).getByRole("button", { name: "Fluke", exact: true })).toBeVisible();

  const check = async () => {
    const buttons = await measureGrid(page);
    for (const b of buttons) {
      expect(b.fits, `${b.text} fits its button`).toBe(true);
      expect(b.size, `${b.text} is never smaller than before`).toBeGreaterThanOrEqual(b.floor);
      expect(b.height, `${b.text} keeps its CSS height`).toBeCloseTo(b.minHeight, 0);
    }
    const heights = new Set(buttons.map((b) => b.height));
    expect([...heights], "every button is the same height").toHaveLength(1);
    const size = (text) => buttons.find((b) => b.text === text).size;
    expect(size("Fluke")).toBeGreaterThan(size("Tail throw"));
    return { height: [...heights][0], fluke: size("Fluke") };
  };

  const tall = await check();
  // A shorter screen (Safari's toolbars showing) has shorter buttons: the labels are refitted.
  await page.setViewportSize({ width: 390, height: 560 });
  await expect.poll(async () => (await measureGrid(page)).find((b) => b.text === "Fluke").size).toBeLessThan(tall.fluke);
  const short = await check();
  expect(short.height).toBeLessThan(tall.height);
});

test("rapid repeat taps each log an event (FR-12)", async ({ page }) => {
  await startKaiTrip(page);
  const escort = grid(page).getByRole("button", { name: "Escort", exact: true });
  await escort.click();
  await escort.click();
  await escort.click();
  await expect(rowLabels(page)).toHaveText(["Escort", "Escort", "Escort"]);
});

test("Other boat needs a name and uses the chosen time (FR-6)", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Log a trip" }).click();
  await page.getByRole("button", { name: "Other" }).click();

  const start = page.getByRole("button", { name: "Start trip" });
  await expect(start).toBeDisabled();
  await page.getByLabel("Boat name").fill("Ocean Spirit");
  await page.getByLabel("Start time").fill("10:15");
  await expect(start).toBeEnabled();
  await start.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ocean Spirit · 10:15 AM");
});

test("starting a new trip while one is in progress offers resume or end (Q5)", async ({ page }) => {
  await startKaiTrip(page);
  await page.getByRole("button", { name: "‹ Home" }).click();

  await page.getByRole("button", { name: "Log a trip" }).click();
  await expect(page.getByRole("dialog")).toContainText("End the current Kai · 9:50 AM trip");
  await page.getByRole("button", { name: "Resume instead" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kai · 9:50 AM");

  await page.getByRole("button", { name: "‹ Home" }).click();
  await page.getByRole("button", { name: "Log a trip" }).click();
  await page.getByRole("button", { name: "End & start new" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Which boat?");
  await page.getByRole("button", { name: "‹ Back" }).click();
  await expect(homeActions(page)).toHaveText(["Log a trip", "Review"]);
});

test.describe("with location permission denied", () => {
  test.use({ permissions: [] });

  test("logging still works, without coordinates (FR-27)", async ({ page }) => {
    await startKaiTrip(page);
    await expect(page.getByText("Location is off")).toBeVisible();
    await tap(page, "Breach");
    await expect(rowLabels(page)).toHaveText(["Breach"]);
    await expect(rows(page).getByLabel("location saved")).toHaveCount(0);
  });
});

test.describe("on a plain-HTTP page, like the dev server's Wi-Fi URL", () => {
  // Regression: tapping a time slot did nothing, because crypto.randomUUID()
  // and GPS don't exist on insecure (non-HTTPS, non-localhost) pages.
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      delete Crypto.prototype.randomUUID;
      Object.defineProperty(window, "isSecureContext", { value: false });
    });
  });

  test("starting a trip and logging still work, without GPS", async ({ page }) => {
    await startKaiTrip(page);
    await expect(page.getByText("GPS needs a secure (https) page")).toBeVisible();
    await tap(page, "Breach");
    await expect(rowLabels(page)).toHaveText(["Breach"]);
    await expect(rows(page).getByLabel("location saved")).toHaveCount(0);
  });

  test("the Other boat form starts a trip too", async ({ page }) => {
    await page.goto("./#/setup/other");
    await page.getByLabel("Boat name").fill("Ocean Spirit");
    await page.getByRole("button", { name: "Start trip" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Ocean Spirit");
  });
});

test("sighting edits save automatically and survive a reload", async ({ page }) => {
  await startKaiTrip(page);
  await tap(page, "Escort");
  await rows(page).first().click();
  const sheet = page.getByRole("dialog", { name: "Edit sighting" });

  await sheet.getByLabel("Behavior", { exact: true }).selectOption({ label: "Spyhop" });
  await sheet.getByLabel("Note").pressSequentially("two whales, port side");
  await expect(sheet.getByRole("status")).toHaveText("Saved ✓");

  // No Back tap at all: the app is simply reloaded (or killed) with the sheet open.
  await page.reload();
  await expect(rowLabels(page)).toHaveText(["Spyhop"]);
  await rows(page).first().click();
  await expect(sheet.getByLabel("Behavior", { exact: true })).toHaveValue("spyhop");
  await expect(sheet.getByLabel("Note")).toHaveValue("two whales, port side");
});

test("the edit sheet closes with Back, the phone's back gesture, or a backdrop tap", async ({ page }) => {
  await startKaiTrip(page);
  await tap(page, "Escort");
  const sheet = page.getByRole("dialog", { name: "Edit sighting" });
  const heading = page.getByRole("heading", { level: 1 });

  await rows(page).first().click();
  await sheet.getByRole("button", { name: "‹ Back" }).click();
  await expect(sheet).toBeHidden();
  await expect(heading).toHaveText("Kai · 9:50 AM");

  // Browser/phone Back closes the sheet but stays on the trip.
  await rows(page).first().click();
  await expect(sheet).toBeVisible();
  await page.goBack();
  await expect(sheet).toBeHidden();
  await expect(heading).toHaveText("Kai · 9:50 AM");

  // Tapping the dimmed area above the sheet.
  await rows(page).first().click();
  await expect(sheet).toBeVisible();
  await page.mouse.click(20, 20);
  await expect(sheet).toBeHidden();
  await expect(heading).toHaveText("Kai · 9:50 AM");

  // After closing with a button, Back leaves the screen as normal (no dead entries).
  await page.goBack();
  await expect(heading).toHaveText("Kai: start time");
});

test.describe("the pop-up after Other (FR-39, spec 009)", () => {
  const popup = (page) => page.getByRole("dialog", { name: "Other" });

  test("GoPro in the water saves a note in one more tap", async ({ page }) => {
    await startKaiTrip(page);
    await tap(page, "Other");
    await expect(page.getByText("1 logged")).toBeVisible(); // saved before the pop-up (FR-12)
    await expect(popup(page)).toBeVisible();
    await expect(popup(page).getByLabel("What did you see? (optional)")).not.toBeFocused(); // no keyboard (Q6)
    await popup(page).getByRole("button", { name: "GoPro in the water" }).click();
    await expect(popup(page)).toHaveCount(0);
    await expect(rowLabels(page)).toHaveText(["Other · GoPro in the water"]);
    await expect(rows(page).getByLabel("has note")).toHaveCount(0); // the note shows instead of ✎ (Q7)
    await sheetHistorySettled(page);

    // Trip detail shows it like any other note.
    await page.getByRole("button", { name: "End trip" }).click();
    await page.getByRole("button", { name: "Tap again to end" }).click();
    await page.getByRole("button", { name: "Done" }).click();
    await page.getByRole("button", { name: "Review" }).click();
    await page.locator(".trip-card").first().click();
    await expect(page.locator(".sighting__note")).toHaveText("GoPro in the water");
  });

  test("a typed note saves by itself, and GoPro goes before it", async ({ page }) => {
    await startKaiTrip(page);
    await tap(page, "Other");
    await popup(page).getByLabel("What did you see? (optional)").fill("Two whales near the boat");
    await expect(popup(page).getByText("Saved ✓")).toBeVisible();
    await popup(page).getByRole("button", { name: "Done" }).click();
    await expect(rowLabels(page)).toHaveText(["Other · Two whales near the boat"]);
    await sheetHistorySettled(page);
    await page.reload();
    await expect(rowLabels(page)).toHaveText(["Other · Two whales near the boat"]);

    await tap(page, "Other");
    await popup(page).getByLabel("What did you see? (optional)").fill("Calf close by");
    await popup(page).getByRole("button", { name: "GoPro in the water" }).click();
    await expect(rowLabels(page)).toHaveText(["Other · GoPro in the water. Calf close by", "Other · Two whales near the boat"]);
  });

  test("Back, the phone's Back and the dimmed screen close it, keeping one plain Other", async ({ page }) => {
    await startKaiTrip(page);
    await tap(page, "Other");
    await popup(page).getByRole("button", { name: "‹ Back" }).click();
    await expect(popup(page)).toHaveCount(0);
    await sheetHistorySettled(page);

    await tap(page, "Other");
    await expect(popup(page)).toBeVisible();
    await page.goBack();
    await expect(popup(page)).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kai · 9:50 AM"); // still logging

    await tap(page, "Other");
    await expect(popup(page)).toBeVisible();
    await page.mouse.click(200, 150); // the dimmed screen, over Breach and Spyhop
    await expect(popup(page)).toHaveCount(0);
    await expect(page.getByText("3 logged")).toBeVisible(); // the tap logged nothing
    await expect(rowLabels(page)).toHaveText(["Other", "Other", "Other"]);
  });

  test("no other behavior opens it", async ({ page }) => {
    await startKaiTrip(page);
    for (const label of ["Breach", "Tail throw", "Fluke", "Escort"]) await tap(page, label);
    await expect(page.getByText("4 logged")).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});
