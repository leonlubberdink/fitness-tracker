import { test, expect } from "@playwright/test";

import { getE2ECredentials, loginAsE2EUser } from "./support/auth";
import {
  addExerciseToTemplate,
  createExercise,
  createTemplate,
  resetE2EUserData,
  uniqueName,
} from "./support/data";

function getTodayDateKey() {
  return new Date().toISOString().slice(0, 10);
}

function getTodayName() {
  return new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    timeZone: "UTC",
  });
}

test("creates, starts, and launches a scheduled plan workout", async ({
  page,
}) => {
  const credentials = getE2ECredentials();
  resetE2EUserData(credentials);
  await loginAsE2EUser(page, credentials);
  const templateName = uniqueName("E2E Plan Template");
  const exerciseName = uniqueName("E2E Plan Exercise");
  const planName = uniqueName("E2E Plan");

  await createExercise(page, {
    name: exerciseName,
    categories: "Full Body",
  });
  await createTemplate(page, templateName);
  await addExerciseToTemplate(page, exerciseName);

  await page.goto("/plans");
  await expect(page.getByRole("heading", { name: "New plan" })).toBeVisible();

  await page.getByLabel("Name").fill(planName);
  await page.getByLabel("Goal").fill("Verify the first Playwright plan flow.");
  await page.getByLabel("Weeks").fill("6");
  await page.getByRole("button", { name: "Create plan" }).click();

  await expect(page).toHaveURL(/\/plans\/.+/);
  await expect(page.getByRole("heading", { name: planName })).toBeVisible();

  const firstWeek = page.getByRole("list", { name: "Week 1" });
  const dialog = page.getByRole("dialog");

  await firstWeek
    .getByRole("button", { name: `Add a workout, ${getTodayName()}` })
    .click();
  await dialog.getByRole("button", { name: templateName }).click();
  await expect(
    firstWeek.getByRole("button", { name: `Change ${templateName}` }),
  ).toBeVisible();

  // The same week can be repeated into the next, empty one.
  await page.getByRole("button", { name: "Week 2", exact: true }).click();
  await page.getByRole("button", { name: "Plan options" }).click();
  await dialog.getByRole("button", { name: "Copy week 1 to week 2" }).click();
  await expect(
    page
      .getByRole("list", { name: "Week 2" })
      .getByRole("button", { name: `Change ${templateName}` }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Week 1", exact: true }).click();

  await page.getByRole("button", { name: "Start plan" }).click();
  await dialog.getByLabel("First day").fill(getTodayDateKey());
  await dialog.getByRole("button", { name: "Start plan" }).click();
  await expect(page.getByText("Plan started.")).toBeVisible();

  await firstWeek.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page).toHaveURL(/\/workouts\/.+/);
  await expect(
    page.getByRole("button", { name: "Workout options" }),
  ).toBeVisible();
  await expect(
    page.getByText(exerciseName, { exact: true }).first(),
  ).toBeVisible();
});
