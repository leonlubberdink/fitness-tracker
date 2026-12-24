import { expect, test } from "@playwright/test";

import { getE2ECredentials, loginAsE2EUser } from "./support/auth";
import {
  addExerciseToTemplate,
  createExercise,
  createTemplate,
  resetE2EUserData,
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
    await page.getByRole("button", { name: "Start workout" }).click();
    const startWorkoutDialog = page.getByRole("dialog", {
      name: "Start workout",
    });
    await expect(startWorkoutDialog).toBeVisible();
    await startWorkoutDialog
      .getByRole("button", { name: "Start workout" })
      .click();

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
    await expect(
      page.getByRole("heading", { name: "History", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: /2 exercises 3 sets/i }).click();
    await expect(
      page.getByText(firstExercise, { exact: true }).first(),
    ).toBeVisible();
    await expect(
      page.getByText(secondExercise, { exact: true }).first(),
    ).toBeVisible();

    await page.getByLabel("Template name").fill(savedTemplateName);
    await page.getByRole("button", { name: "Save template" }).click();
    await expect(page.getByText("Workout saved as a template.")).toBeVisible();

    await page
      .getByRole("button", { name: "Delete workout from history", exact: true })
      .click();
    await expect(
      page.getByRole("heading", {
        name: "No finished workouts yet.",
        exact: true,
      }),
    ).toBeVisible();
  });
});
