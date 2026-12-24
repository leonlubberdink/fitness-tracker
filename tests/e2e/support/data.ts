import { execFileSync } from "node:child_process";

import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

import type { E2ECredentials } from "./auth";

function runScript(scriptPath: string, args: string[]) {
  execFileSync(
    process.execPath,
    ["--env-file-if-exists=.env", "--import", "tsx", scriptPath, ...args],
    {
      cwd: process.cwd(),
      stdio: "inherit",
      env: process.env,
    },
  );
}

export function resetE2EUserData(credentials: E2ECredentials) {
  runScript("scripts/reset-e2e-user-data.ts", ["--email", credentials.email]);
}

export function seedStatisticsDemo(credentials: E2ECredentials) {
  runScript("scripts/seed-statistics-demo.ts", ["--email", credentials.email]);
}

export function uniqueName(prefix: string) {
  return `${prefix} ${Date.now()}`;
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function createExercise(
  page: Page,
  {
    name,
    categories,
    defaultUnit,
  }: {
    name: string;
    categories: string;
    defaultUnit?: "bodyweight" | "kg" | "time";
  },
) {
  await page.goto("/exercises");
  await page.getByRole("button", { name: "New exercise" }).click();
  const dialog = page.getByRole("dialog", { name: "New exercise" });
  await dialog.getByLabel("Name").fill(name);
  await dialog.getByLabel("Categories").fill(categories);

  if (defaultUnit) {
    await dialog.getByRole("combobox", { name: "Measured in" }).click();
    await page
      .getByRole("option", {
        name: { kg: /^Weight/, bodyweight: "Bodyweight", time: /^Time/ }[
          defaultUnit
        ],
      })
      .click();
  }

  await dialog.getByRole("button", { name: "Create exercise" }).click();
  await expect(page.getByText(`Created ${name}.`)).toBeVisible();
  await expect(
    page.getByRole("list", { name: "Exercises" }).getByText(name),
  ).toBeVisible();
}

export async function createTemplate(page: Page, templateName: string) {
  await page.goto("/workouts");
  await page.getByRole("button", { name: "New workout" }).click();
  const dialog = page.getByRole("dialog", { name: "New workout" });
  await dialog.getByLabel("Name").fill(templateName);
  await dialog.getByRole("button", { name: "Create workout" }).click();
  await expect(page).toHaveURL(/\/workouts\/templates\/.+/);
  await expect(page.getByRole("heading", { name: templateName })).toBeVisible();
}

/** Starts the workout that is open in the editor. */
export async function startOpenTemplate(page: Page) {
  await page.getByRole("button", { name: /^Start / }).click();
  await expect(page).toHaveURL(/\/workouts\/(?!templates\/)[^/?#]+$/);
}

export async function addExerciseToTemplate(
  page: Page,
  exerciseName: string,
  prescription?: {
    notes?: string;
    restTime?: string;
    setsReps?: string;
  },
) {
  const setsReps = prescription?.setsReps ?? "4 x 4-6";
  const restTime = prescription?.restTime ?? "2-3 min";
  const notes = prescription?.notes ?? "Primary strength exercise";

  await page.getByRole("button", { name: "Add exercise" }).click();
  const picker = page.getByRole("dialog", { name: "Add exercise" });
  await picker
    .getByRole("searchbox", { name: "Search exercises" })
    .fill(exerciseName);
  await picker
    .getByRole("button", { name: new RegExp(`^${escapeRegExp(exerciseName)}`) })
    .click();

  const dialog = page.getByRole("dialog", { name: exerciseName });
  await dialog.getByLabel("Sets × reps").fill(setsReps);
  await dialog.getByLabel("Rest").fill(restTime);
  await dialog.getByLabel("Note").fill(notes);
  await dialog.getByRole("button", { name: "Add to workout" }).click();
  await expect(
    page.getByRole("button", { name: `Edit ${exerciseName}` }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /^Start / })).toBeEnabled();
}
