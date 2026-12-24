import { test } from "@playwright/test";

import { getE2ECredentials, loginAsE2EUser } from "./support/auth";
import { createTemplate, resetE2EUserData, uniqueName } from "./support/data";

test("creates a workout", async ({ page }) => {
  const credentials = getE2ECredentials();
  resetE2EUserData(credentials);
  await loginAsE2EUser(page, credentials);

  await createTemplate(page, uniqueName("E2E Workout"));
});
