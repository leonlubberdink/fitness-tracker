import { expect, test } from "@playwright/test";

import { getE2ECredentials, loginAsE2EUser } from "./support/auth";
import { createExercise, resetE2EUserData, uniqueName } from "./support/data";

test.describe("exercise library", () => {
  test.beforeEach(async ({ page }) => {
    const credentials = getE2ECredentials();
    resetE2EUserData(credentials);
    await loginAsE2EUser(page, credentials);
  });

  test("creates, filters, edits, and deletes an exercise", async ({ page }) => {
    const exerciseName = uniqueName("E2E Bench");
    const updatedExerciseName = uniqueName("E2E Incline Bench");

    await createExercise(page, {
      name: exerciseName,
      categories: "Chest, Push",
    });

    await createExercise(page, {
      name: uniqueName("E2E Row"),
      categories: "Back, Pull",
    });

    const list = page.getByRole("list", { name: "Exercises" });
    await page
      .getByRole("searchbox", { name: "Search exercises" })
      .fill("bench");
    await expect(list.getByRole("listitem")).toHaveCount(1);

    await list.getByRole("button", { name: exerciseName }).click();
    const editDialog = page.getByRole("dialog", { name: "Edit exercise" });
    await editDialog.getByLabel("Name").fill(updatedExerciseName);
    await editDialog.getByLabel("Categories").fill("Chest, Upper");
    await editDialog.getByRole("combobox", { name: "Measured in" }).click();
    await page.getByRole("option", { name: "Bodyweight" }).click();
    await editDialog.getByRole("button", { name: "Save" }).click();

    await expect(editDialog).toHaveCount(0);
    await expect(list.getByText("Chest, Upper · bodyweight")).toBeVisible();
    await expect(list.getByText(exerciseName, { exact: true })).toHaveCount(0);

    await list.getByRole("button", { name: updatedExerciseName }).click();
    await editDialog.getByRole("button", { name: "Delete" }).click();
    await page
      .getByRole("dialog", { name: `Delete ${updatedExerciseName}?` })
      .getByRole("button", { name: "Delete" })
      .click();
    await expect(
      page.getByText(`Deleted ${updatedExerciseName}.`),
    ).toBeVisible();
    await expect(list.getByText(updatedExerciseName)).toHaveCount(0);
  });
});
