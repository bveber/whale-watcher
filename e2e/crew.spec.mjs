// Captain and mate at trip setup (spec 006, FR-29).

import { test, expect } from "@playwright/test";

const heading = (page) => page.getByRole("heading", { level: 1 });

async function openKaiCrewStep(page) {
  await page.goto("./");
  await page.getByRole("button", { name: "Log a trip" }).click();
  await page.getByRole("button", { name: "Kai", exact: true }).click();
  await page.getByRole("button", { name: "9:50 AM" }).click();
  await expect(heading(page)).toHaveText("Kai · 9:50 AM");
}

test("picking a time asks for the crew; both are optional and Other takes a typed name", async ({ page }) => {
  await openKaiCrewStep(page);
  const captain = page.getByLabel("Captain (optional)");
  const mate = page.getByLabel("Mate (optional)");
  await expect(captain).toHaveValue("");
  await expect(mate).toHaveValue("");
  await expect(captain.locator("option")).toHaveText(["Not set", "Clint", "Darryl", "Jack", "Mark", "Zach", "Other…"]);
  await expect(mate.locator("option")).toHaveText(["Not set", "Bree", "Jess", "JJ", "Meredith", "Nicole", "Sy", "Val", "Other…"]);

  await expect(page.getByLabel("Mate's name")).toBeHidden();
  await captain.selectOption("Clint");
  await mate.selectOption({ label: "Other…" });
  await expect(page.getByLabel("Mate's name")).toBeVisible();
  await page.getByLabel("Mate's name").fill("Sam");

  await page.getByRole("button", { name: "Start trip" }).click();
  await expect(page.getByText("0 logged")).toBeVisible();
  await expect(heading(page)).toHaveText("Kai · 9:50 AM");
});

test("‹ Back from the crew step returns to the times, and a bad time link goes back there too", async ({ page }) => {
  await openKaiCrewStep(page);
  await page.getByRole("button", { name: "‹ Back" }).click();
  await expect(heading(page)).toHaveText("Kai: start time");

  await page.goto("./#/setup/kai/10:00");
  await expect(heading(page)).toHaveText("Kai: start time");
});

test("the Other boat form has the crew fields too", async ({ page }) => {
  await page.goto("./#/setup/other");
  await page.getByLabel("Boat name").fill("Ocean Spirit");
  await page.getByLabel("Start time").fill("10:15");
  await page.getByLabel("Captain (optional)").selectOption("Zach");
  await page.getByRole("button", { name: "Start trip" }).click();
  await expect(heading(page)).toHaveText("Ocean Spirit · 10:15 AM");
});

test("the crew shows on the trip card and can be changed on trip detail (FR-22, FR-23)", async ({ page }) => {
  // A trip with crew, then one without.
  await openKaiCrewStep(page);
  await page.getByLabel("Captain (optional)").selectOption("Clint");
  await page.getByLabel("Mate (optional)").selectOption({ label: "Other…" });
  await page.getByLabel("Mate's name").fill("Sam");
  await page.getByRole("button", { name: "Start trip" }).click();
  await page.getByRole("button", { name: "End trip" }).click();
  await page.getByRole("button", { name: "Tap again to end" }).click();
  await page.getByRole("button", { name: "Done" }).click(); // the Trip ended panel (spec 007)

  await page.getByRole("button", { name: "Log a trip" }).click();
  await page.getByRole("button", { name: "Aloha", exact: true }).click();
  await page.getByRole("button", { name: "7:00 AM" }).click();
  await page.getByRole("button", { name: "Start trip" }).click();
  await page.getByRole("button", { name: "‹ Home" }).click();

  await page.getByRole("button", { name: "Review", exact: true }).click();
  const kai = page.locator(".trip-card").filter({ hasText: "Kai" });
  const aloha = page.locator(".trip-card").filter({ hasText: "Aloha" });
  await expect(kai.locator(".trip-card__crew")).toHaveText("Capt. Clint · Mate Sam");
  await expect(aloha.locator(".trip-card__crew")).toHaveCount(0);

  // Detail starts from the saved crew; "Sam" isn't listed, so it shows as Other.
  await kai.click();
  await expect(page.getByLabel("Captain (optional)")).toHaveValue("Clint");
  await expect(page.getByLabel("Mate's name")).toHaveValue("Sam");
  await page.getByLabel("Captain (optional)").selectOption("Mark");
  await page.getByLabel("Mate (optional)").selectOption("Bree");
  await expect(page.getByLabel("Mate's name")).toBeHidden();
  await expect(page.getByRole("region", { name: "About this trip" }).getByRole("status")).toHaveText("Saved ✓");

  await page.reload();
  await expect(page.getByLabel("Captain (optional)")).toHaveValue("Mark");
  await expect(page.getByLabel("Mate (optional)")).toHaveValue("Bree");
  await page.getByRole("button", { name: "‹ Back" }).click();
  await expect(kai.locator(".trip-card__crew")).toHaveText("Capt. Mark · Mate Bree");
});
