import { expect, test } from "@playwright/test";

import { getE2ECredentials, loginAsE2EUser } from "./support/auth";
import { resetE2EUserData, seedStatisticsDemo } from "./support/data";

test.describe("statistics", () => {
  test.beforeEach(async ({ page }) => {
    const credentials = getE2ECredentials();
    resetE2EUserData(credentials);
    seedStatisticsDemo(credentials);
    await loginAsE2EUser(page, credentials);
  });

  test("loads seeded statistics and drills into one exercise", async ({
    page,
  }) => {
    await page.goto("/statistics");
    await page
      .getByRole("button", { name: /choose another exercise$/ })
      .click();
    await page
      .getByRole("dialog", { name: "Choose an exercise" })
      .getByRole("button", { name: /^Barbell Bench Press/ })
      .click();

    const exercise = page.getByRole("region", { name: "Barbell Bench Press" });
    await expect(exercise.getByText(/^Heaviest set/)).toBeVisible();
    await exercise.getByRole("button", { name: "See every workout" }).click();
    const workouts = page.getByRole("dialog", { name: "Barbell Bench Press" });
    await expect(
      workouts.getByRole("cell", { name: /kg · \d+ reps/ }).first(),
    ).toBeVisible();
    await workouts.getByRole("button", { name: "Close" }).click();

    await page.getByRole("button", { name: /^Weekly volume/ }).click();
    await expect(
      page
        .getByRole("dialog", { name: "Weekly volume" })
        .getByRole("columnheader", { name: "Volume" }),
    ).toBeVisible();
  });
});
