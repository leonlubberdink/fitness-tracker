import { expect, test, type Page } from "@playwright/test";

import { getE2ECredentials, loginAsE2EUser } from "./support/auth";
import {
  addExerciseToTemplate,
  createExercise,
  createTemplate,
  resetE2EUserData,
  startOpenTemplate,
  uniqueName,
} from "./support/data";

async function saveNote(page: Page, note: string) {
  await page.getByRole("button", { name: "Edit or delete workout" }).click();
  await page.getByRole("button", { name: "Edit name and note" }).click();
  const dialog = page.getByRole("dialog", { name: "Edit workout" });
  await dialog.getByLabel("Note").fill(note);
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText(note, { exact: true })).toBeVisible();
}

test.describe("template management", () => {
  test.beforeEach(async ({ page }) => {
    const credentials = getE2ECredentials();
    resetE2EUserData(credentials);
    await loginAsE2EUser(page, credentials);
  });

  test("creates a template, adds exercises, renames it, and can start a workout", async ({
    page,
  }) => {
    const pushExercise = uniqueName("E2E Push");
    const pullExercise = uniqueName("E2E Pull");
    const templateName = uniqueName("E2E Template");
    const renamedTemplateName = uniqueName("E2E Template Updated");

    await createExercise(page, {
      name: pushExercise,
      categories: "Chest, Push",
    });
    await createExercise(page, {
      name: pullExercise,
      categories: "Back, Pull",
      defaultUnit: "bodyweight",
    });

    await createTemplate(page, templateName);
    await addExerciseToTemplate(page, pushExercise);
    await addExerciseToTemplate(page, pullExercise);

    await page.getByRole("button", { name: "Edit or delete workout" }).click();
    await page.getByRole("button", { name: "Edit name and note" }).click();
    const dialog = page.getByRole("dialog", { name: "Edit workout" });
    await dialog.getByLabel("Name").fill(renamedTemplateName);
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: renamedTemplateName }),
    ).toBeVisible();

    await startOpenTemplate(page);
    await expect(
      page.getByRole("button", { name: "Workout options" }),
    ).toBeVisible();
    await expect(
      page.getByText(pushExercise, { exact: true }).first(),
    ).toBeVisible();
  });

  test("shows live workout notes and prescription from the template on an active workout", async ({
    page,
  }) => {
    const pushExercise = uniqueName("E2E Push");
    const templateName = uniqueName("E2E Notes Template");
    const initialNotes = "Keep rest short and stay smooth.";
    const updatedNotes = "Use two minutes of rest and pause the last rep.";
    const prescription = {
      setsReps: "4 x 4-6",
      restTime: "2-3 min",
      notes: "Primary strength exercise",
    };

    await createExercise(page, {
      name: pushExercise,
      categories: "Chest, Push",
    });

    await createTemplate(page, templateName);
    const templateUrl = page.url();

    await saveNote(page, initialNotes);

    await addExerciseToTemplate(page, pushExercise, prescription);
    await startOpenTemplate(page);
    const workoutUrl = page.url();

    await expect(
      page.getByText(
        `${prescription.setsReps} · rest ${prescription.restTime}`,
        { exact: true },
      ),
    ).toBeVisible();
    await expect(
      page.getByText(prescription.notes, { exact: true }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Workout options" }).click();
    await expect(page.getByText(initialNotes)).toBeVisible();

    await page.goto(templateUrl);
    await saveNote(page, updatedNotes);

    await page.goto(workoutUrl);
    await expect(page).toHaveURL(workoutUrl);
    await page.getByRole("button", { name: "Workout options" }).click();
    await expect(page.getByText(updatedNotes, { exact: true })).toBeVisible();
    await expect(page.getByText(initialNotes)).toHaveCount(0);
  });
});
