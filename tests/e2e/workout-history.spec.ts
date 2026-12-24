import { expect, test } from "@playwright/test";

import { getE2ECredentials, loginAsE2EUser } from "./support/auth";
import {
  addExerciseToTemplate,
  createExercise,
  createTemplate,
  resetE2EUserData,
  startOpenTemplate,
  uniqueName,
} from "./support/data";

test.describe("workout and history flow", () => {
  test.beforeEach(async ({ page }) => {
    const credentials = getE2ECredentials();
    resetE2EUserData(credentials);
    await loginAsE2EUser(page, credentials);
  });

  test("logs a workout, finishes it, saves it as a template, and can delete it from history", async ({
    page,
  }) => {
    const firstExercise = uniqueName("E2E Squat");
    const secondExercise = uniqueName("E2E Plank");
    const templateName = uniqueName("E2E Workout Flow");
    const savedTemplateName = uniqueName("E2E Saved History Template");

    await createExercise(page, {
      name: firstExercise,
      categories: "Legs",
    });
    await createExercise(page, {
      name: secondExercise,
      categories: "Core",
      defaultUnit: "time",
    });

    await createTemplate(page, templateName);
    await addExerciseToTemplate(page, firstExercise);
    await addExerciseToTemplate(page, secondExercise);
    await startOpenTemplate(page);

    const sets = page.getByRole("list", { name: "Sets" });
    const nextTime = page.getByRole("group", { name: "Next time" });

    await expect(
      page.getByRole("heading", { name: firstExercise }),
    ).toBeVisible();
    await page.getByRole("textbox", { name: "Reps" }).fill("5");
    await page.getByRole("textbox", { name: "Weight, kg" }).fill("100");
    await page.getByRole("button", { name: "Log set 1" }).click();
    await expect(
      sets.getByRole("button", { name: /^Edit set 1/ }),
    ).toBeEnabled();

    // Logging keeps the entered values and never moves the page.
    await expect(page.getByRole("textbox", { name: "Reps" })).toHaveValue("5");
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    await page.getByRole("button", { name: "Log set 2" }).click();
    await expect(
      sets.getByRole("button", { name: /^Edit set 2/ }),
    ).toBeEnabled();

    await page.getByRole("button", { name: "Next", exact: true }).click();
    await nextTime.getByRole("button", { name: "Same" }).click();
    await expect(
      page.getByRole("heading", { name: secondExercise }),
    ).toBeVisible();

    await page.getByRole("textbox", { name: "Reps" }).fill("1");
    await page.getByRole("textbox", { name: "Seconds" }).fill("90");
    await page.getByRole("button", { name: "Log set 1" }).click();
    await expect(
      sets.getByRole("button", { name: /^Edit set 1/ }),
    ).toBeEnabled();

    await page.getByRole("button", { name: "Finish", exact: true }).click();
    await nextTime.getByRole("button", { name: "Same" }).click();
    await page.getByRole("button", { name: "Finish workout" }).click();
    await expect(page).toHaveURL("/history");

    // The list shows the workout by name, its page shows every set.
    await page.getByRole("link", { name: new RegExp(templateName) }).click();
    await expect(
      page.getByRole("heading", { name: templateName }),
    ).toBeVisible();
    await expect(
      page.getByRole("list", { name: `Sets of ${firstExercise}` }),
    ).toHaveText(/100 × 5.*100 × 5/);
    await expect(
      page.getByRole("list", { name: `Sets of ${secondExercise}` }),
    ).toHaveText(/90 sec/);

    const options = page.getByRole("button", {
      name: "Save as workout or delete",
    });
    await options.click();
    await page.getByRole("button", { name: "Save as a new workout" }).click();
    await page.getByLabel("Name").fill(savedTemplateName);
    await page.getByRole("button", { name: "Save workout" }).click();
    await expect(page.getByText("Saved as a new workout.")).toBeVisible();

    await options.click();
    await page.getByRole("button", { name: "Delete from history" }).click();
    await page
      .getByRole("dialog", { name: "Delete this workout?" })
      .getByRole("button", { name: "Delete" })
      .click();
    await expect(page).toHaveURL(/\/history(\?|$)/);
    await expect(
      page.getByText("Your finished workouts appear here."),
    ).toBeVisible();
  });
});
