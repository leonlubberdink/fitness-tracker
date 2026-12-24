import { test, expect } from "@playwright/test";

import { getE2ECredentials, loginAsE2EUser } from "./support/auth";
import { resetE2EUserData } from "./support/data";

test.describe("home", () => {
  test("shows where to begin when the user has no active plan or open workout", async ({
    page,
  }) => {
    const credentials = getE2ECredentials();
    resetE2EUserData(credentials);

    await loginAsE2EUser(page, credentials);
    await page.goto("/");

    const main = page.getByRole("main");

    await expect(
      main.getByRole("heading", { name: "Welcome", exact: true }),
    ).toBeVisible();
    await expect(
      main.getByRole("link", { name: "Add exercises" }),
    ).toBeVisible();
    await expect(
      main.getByRole("link", { name: "Build a workout" }),
    ).toBeVisible();
    await expect(
      main.getByRole("link", { name: "Plan your weeks" }),
    ).toBeVisible();

    await expect(
      main.getByRole("button", { name: "Start workout" }),
    ).toHaveCount(0);
    await expect(main.getByRole("link", { name: "Continue" })).toHaveCount(0);
  });

  test("reaches every section from the main navigation", async ({ page }) => {
    await loginAsE2EUser(page, getE2ECredentials());
    await page.goto("/");

    const navigation = page.getByRole("navigation", { name: "Main" });
    const tabs = page.getByRole("navigation", { name: "Section" });

    await navigation.getByRole("link", { name: "Library" }).click();
    await expect(page).toHaveURL("/workouts");
    await tabs.getByRole("link", { name: "Exercises" }).click();
    await expect(page).toHaveURL("/exercises");
    await navigation.getByRole("link", { name: "Progress" }).click();
    await expect(page).toHaveURL("/history");
    await tabs.getByRole("link", { name: "Stats" }).click();
    await expect(page).toHaveURL("/statistics");
  });
});
